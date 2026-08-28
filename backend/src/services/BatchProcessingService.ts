import { SecureGenerationService, SecureGenerationRequest, SecureGenerationResult } from './SecureGenerationService';
import { CacheService } from './CacheService';
import { MemoryManager } from './MemoryManager';

export interface BatchJob {
  id: string;
  type: 'image-generation' | 'background-generation' | 'compositing';
  requests: SecureGenerationRequest[];
  options: BatchOptions;
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled';
  progress: {
    completed: number;
    total: number;
    percentage: number;
  };
  results: SecureGenerationResult[];
  errors: Array<{ index: number; error: string }>;
  createdAt: Date;
  startedAt?: Date;
  completedAt?: Date;
  metadata: Record<string, any>;
}

export interface BatchOptions {
  concurrency: number; // How many parallel operations
  priority: 'low' | 'normal' | 'high';
  continueOnError: boolean;
  timeout: number; // Timeout per individual operation in seconds
  retryFailed: boolean;
  maxRetries: number;
}

export interface BatchProgress {
  jobId: string;
  status: BatchJob['status'];
  progress: BatchJob['progress'];
  currentOperation?: number;
  estimatedTimeRemaining?: number;
  results: SecureGenerationResult[];
  errors: BatchJob['errors'];
}

export interface BatchResult {
  success: boolean;
  jobId: string;
  totalProcessed: number;
  successful: number;
  failed: number;
  results: SecureGenerationResult[];
  errors: BatchJob['errors'];
  totalTime: number;
  averageTimePerOperation: number;
  metadata: Record<string, any>;
}

export class BatchProcessingService {
  private generationService: SecureGenerationService;
  private cacheService: CacheService;
  private memoryManager: MemoryManager;
  private activeJobs: Map<string, BatchJob> = new Map();
  private processingQueue: string[] = []; // Queue of job IDs
  private isProcessing: boolean = false;

  // Default batch options
  private readonly defaultOptions: BatchOptions = {
    concurrency: 3, // Process 3 operations simultaneously
    priority: 'normal',
    continueOnError: true,
    timeout: 120, // 2 minutes per operation
    retryFailed: true,
    maxRetries: 2
  };

  constructor() {
    this.generationService = new SecureGenerationService();
    this.cacheService = new CacheService({
      defaultTTL: 60 * 60, // 1 hour for batch jobs
      maxSize: 50 * 1024 * 1024, // 50MB for batch job cache
      enableCompression: true,
      enableMetrics: true
    });
    this.memoryManager = new MemoryManager();

    // Start batch processing loop
    this.startBatchProcessor();
  }

  // Create a new batch job
  async createBatchJob(
    requests: SecureGenerationRequest[],
    options: Partial<BatchOptions> = {}
  ): Promise<string> {
    const jobId = `batch_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const batchOptions = { ...this.defaultOptions, ...options };

    const job: BatchJob = {
      id: jobId,
      type: 'image-generation', // Default type
      requests,
      options: batchOptions,
      status: 'pending',
      progress: {
        completed: 0,
        total: requests.length,
        percentage: 0
      },
      results: [],
      errors: [],
      createdAt: new Date(),
      metadata: {
        estimatedTotalTime: requests.length * 30 * 1000, // Rough estimate
        memoryUsage: this.memoryManager.getMemoryStats().current.percentage
      }
    };

    this.activeJobs.set(jobId, job);
    this.processingQueue.push(jobId);

    // Cache the job
    await this.cacheService.set(`batch_job_${jobId}`, job, {
      ttl: 24 * 60 * 60, // 24 hours
      tags: ['batch-job', `priority-${batchOptions.priority}`],
      metadata: { jobId, createdAt: job.createdAt }
    });

    console.log(`📦 Created batch job: ${jobId} (${requests.length} operations)`);
    return jobId;
  }

  // Get batch job status
  async getBatchStatus(jobId: string): Promise<BatchProgress | null> {
    const job = this.activeJobs.get(jobId) || await this.getCachedJob(jobId);

    if (!job) {
      return null;
    }

    return {
      jobId,
      status: job.status,
      progress: job.progress,
      currentOperation: job.results.length,
      estimatedTimeRemaining: this.calculateEstimatedTime(job),
      results: job.results,
      errors: job.errors
    };
  }

  // Get batch result
  async getBatchResult(jobId: string): Promise<BatchResult | null> {
    const job = this.activeJobs.get(jobId) || await this.getCachedJob(jobId);

    if (!job || job.status !== 'completed') {
      return null;
    }

    return {
      success: job.errors.length === 0,
      jobId,
      totalProcessed: job.results.length + job.errors.length,
      successful: job.results.length,
      failed: job.errors.length,
      results: job.results,
      errors: job.errors,
      totalTime: job.completedAt && job.startedAt
        ? job.completedAt.getTime() - job.startedAt.getTime()
        : 0,
      averageTimePerOperation: job.results.length > 0
        ? job.results.reduce((sum, result) => sum + (result.processingTime || 0), 0) / job.results.length
        : 0,
      metadata: job.metadata
    };
  }

  // Cancel batch job
  async cancelBatchJob(jobId: string): Promise<boolean> {
    const job = this.activeJobs.get(jobId);

    if (!job || job.status === 'completed' || job.status === 'cancelled') {
      return false;
    }

    job.status = 'cancelled';
    await this.updateCachedJob(job);

    console.log(`🛑 Cancelled batch job: ${jobId}`);
    return true;
  }

  // Start batch processing loop
  private async startBatchProcessor(): Promise<void> {
    setInterval(async () => {
      if (this.isProcessing || this.processingQueue.length === 0) {
        return;
      }

      this.isProcessing = true;

      try {
        const jobId = this.processingQueue.shift();
        if (jobId) {
          await this.processBatchJob(jobId);
        }
      } catch (error) {
        console.error('Batch processing error:', error);
      } finally {
        this.isProcessing = false;
      }
    }, 1000); // Check every second
  }

  // Process individual batch job
  private async processBatchJob(jobId: string): Promise<void> {
    let job = this.activeJobs.get(jobId) || await this.getCachedJob(jobId);

    if (!job || job.status !== 'pending') {
      return;
    }

    job.status = 'processing';
    job.startedAt = new Date();
    await this.updateCachedJob(job);

    console.log(`⚙️ Processing batch job: ${jobId} (${job.requests.length} operations, concurrency: ${job.options.concurrency})`);

    // Process requests in batches based on concurrency
    const results: SecureGenerationResult[] = [];
    const errors: Array<{ index: number; error: string }> = [];

    for (let i = 0; i < job.requests.length; i += job.options.concurrency) {
      if (job.status === 'cancelled') {
        break;
      }

      const batch = job.requests.slice(i, i + job.options.concurrency);
      const batchPromises = batch.map(async (request, batchIndex) => {
        const globalIndex = i + batchIndex;

        try {
          // Check timeout
          const timeoutPromise = new Promise((_, reject) => {
            setTimeout(() => reject(new Error('Operation timeout')), job.options.timeout * 1000);
          });

          const generationPromise = this.generationService.generateImage(request);
          const result = await Promise.race([generationPromise, timeoutPromise]) as SecureGenerationResult;

          return { success: true, index: globalIndex, result };
        } catch (error) {
          return {
            success: false,
            index: globalIndex,
            error: error instanceof Error ? error.message : String(error)
          };
        }
      });

      // Wait for current batch to complete
      const batchResults = await Promise.allSettled(batchPromises);

      // Process batch results
      for (const batchResult of batchResults) {
        if (batchResult.status === 'fulfilled') {
          const { success, index, result, error } = batchResult.value;

          if (success && result) {
            results.push(result);
          } else {
            errors.push({ index, error: error || 'Unknown error' });
          }
        } else {
          // Promise was rejected
          const index = batchResults.indexOf(batchResult);
          errors.push({ index: i + index, error: 'Promise rejected' });
        }
      }

      // Update progress
      job.progress.completed = results.length + errors.length;
      job.progress.percentage = (job.progress.completed / job.progress.total) * 100;
      job.results = results;
      job.errors = errors;

      await this.updateCachedJob(job);

      // Check if we should continue or stop
      if (!job.options.continueOnError && errors.length > 0) {
        console.log(`🛑 Stopping batch due to error: ${jobId}`);
        job.status = 'failed';
        await this.updateCachedJob(job);
        break;
      }

      // Brief pause between batches to prevent overwhelming the system
      if (i + job.options.concurrency < job.requests.length) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }

    // Complete the job
    job.status = errors.length === 0 ? 'completed' : 'completed';
    job.completedAt = new Date();
    job.results = results;
    job.errors = errors;

    await this.updateCachedJob(job);

    console.log(`✅ Batch job completed: ${jobId} (${results.length} success, ${errors.length} failed)`);
  }

  // Helper methods
  private async getCachedJob(jobId: string): Promise<BatchJob | null> {
    const cached = await this.cacheService.get(`batch_job_${jobId}`);
    return cached as BatchJob | null;
  }

  private async updateCachedJob(job: BatchJob): Promise<void> {
    await this.cacheService.set(`batch_job_${job.id}`, job, {
      ttl: 24 * 60 * 60,
      tags: ['batch-job', `status-${job.status}`, `priority-${job.options.priority}`],
      metadata: {
        updatedAt: new Date(),
        progress: job.progress.percentage
      }
    });
  }

  private calculateEstimatedTime(job: BatchJob): number {
    if (!job.startedAt) return job.metadata.estimatedTotalTime || 0;

    const elapsed = Date.now() - job.startedAt.getTime();
    const progress = job.progress.percentage / 100;

    if (progress === 0) return job.metadata.estimatedTotalTime || 0;

    return Math.max(0, elapsed * (1 - progress) / progress);
  }

  // Get batch processing statistics
  async getBatchStats(): Promise<{
    activeJobs: number;
    queuedJobs: number;
    completedJobs: number;
    failedJobs: number;
    averageProcessingTime: number;
    successRate: number;
  }> {
    const jobs = Array.from(this.activeJobs.values());

    const activeJobs = jobs.filter(job => job.status === 'processing').length;
    const queuedJobs = jobs.filter(job => job.status === 'pending').length;
    const completedJobs = jobs.filter(job => job.status === 'completed').length;
    const failedJobs = jobs.filter(job => job.status === 'failed').length;

    const totalJobs = jobs.length;
    const successRate = totalJobs > 0 ? (completedJobs / totalJobs) * 100 : 0;

    // Calculate average processing time
    const completedWithTime = jobs.filter(job =>
      job.status === 'completed' && job.completedAt && job.startedAt
    );

    const averageProcessingTime = completedWithTime.length > 0
      ? completedWithTime.reduce((sum, job) =>
          sum + (job.completedAt!.getTime() - job.startedAt!.getTime()), 0
        ) / completedWithTime.length
      : 0;

    return {
      activeJobs,
      queuedJobs,
      completedJobs,
      failedJobs,
      averageProcessingTime,
      successRate: Math.round(successRate * 100) / 100
    };
  }

  // Get all batch jobs
  async getAllBatchJobs(): Promise<BatchJob[]> {
    return Array.from(this.activeJobs.values());
  }

  // Clean up old jobs
  async cleanupOldJobs(olderThanHours: number = 24): Promise<number> {
    const cutoffTime = Date.now() - (olderThanHours * 60 * 60 * 1000);
    let cleanedCount = 0;

    for (const [jobId, job] of this.activeJobs.entries()) {
      if (job.createdAt.getTime() < cutoffTime) {
        this.activeJobs.delete(jobId);
        await this.cacheService.delete(`batch_job_${jobId}`);
        cleanedCount++;
      }
    }

    console.log(`🧹 Cleaned up ${cleanedCount} old batch jobs`);
    return cleanedCount;
  }

  // Health check
  isHealthy(): boolean {
    try {
      return this.generationService.isHealthy();
    } catch (error) {
      console.error('Batch processing service health check failed:', error);
      return false;
    }
  }

  // Cleanup on destruction
  destroy(): void {
    this.isProcessing = false;
    this.activeJobs.clear();
    this.processingQueue = [];
    this.cacheService.clear();
    this.memoryManager.destroy();
    console.log('🧹 BatchProcessingService cleanup completed');
  }
}
