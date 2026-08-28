import Replicate from 'replicate';
import { GenerationRequest, GenerationResult, ClothingItem } from '../types';
import { CacheEntry } from '../types';
import { ImageProcessor } from './ImageProcessor';
import { RateLimiter } from './RateLimiter';
import { AuthService } from './AuthService';
import { CacheService } from './CacheService';
import { MemoryManager } from './MemoryManager';
import { CompositingEngine, CompositionRequest } from './CompositingEngine';
import { SmartModelService, ModelSelectionCriteria } from './SmartModelService';

export interface SecureGenerationRequest extends Omit<GenerationRequest, 'userPhoto' | 'clothingPhoto' | 'clothingItems'> {
  userPhotoBase64: string;
  clothingItemsBase64: string[];
  userId: string;
  sessionToken: string;
}

export interface SecureGenerationResult extends GenerationResult {
  processingTime: number;
  qualityScore: number;
  securityValidated: boolean;
  cached?: boolean; // Indicates if result came from cache
}

export class SecureGenerationService {
  private replicate: Replicate;
  private imageProcessor: ImageProcessor;
  private rateLimiter: RateLimiter;
  private authService: AuthService;
  private cacheService: CacheService;
  private memoryManager: MemoryManager;
  private compositingEngine: CompositingEngine;
  private smartModelService: SmartModelService;

  constructor() {
    // Initialize with server-side token (from environment variables)
    this.replicate = new Replicate({
      auth: process.env.REPLICATE_API_TOKEN || '',
    });

    this.imageProcessor = new ImageProcessor();
    this.rateLimiter = new RateLimiter();
    this.authService = new AuthService();

    // Initialize cache with 1GB limit and 48-hour TTL for generated images
    this.cacheService = new CacheService({
      defaultTTL: 48 * 60 * 60, // 48 hours
      maxSize: 1024 * 1024 * 1024, // 1GB
      enableCompression: true,
      enableMetrics: true
    });

    // Initialize memory manager for performance optimization
    this.memoryManager = new MemoryManager();

    // Initialize compositing engine for advanced image processing
    this.compositingEngine = new CompositingEngine();

    // Initialize smart model service for intelligent model selection
    this.smartModelService = new SmartModelService();

    if (!process.env.REPLICATE_API_TOKEN || process.env.REPLICATE_API_TOKEN === 'your_replicate_api_token_here') {
      console.warn('⚠️ Using placeholder API token - image generation will not work');
    }
  }

  async generateImage(request: SecureGenerationRequest): Promise<SecureGenerationResult> {
    const startTime = Date.now();

    try {
      // 1. Authentication & Authorization
      await this.authService.validateSession(request.sessionToken, request.userId);

      // 2. Rate Limiting Check
      await this.rateLimiter.checkLimit(request.userId);

      // 3. Security Validation
      const securityResult = await this.validateSecurity(request);
      if (!securityResult.valid) {
        throw new Error(`Security validation failed: ${securityResult.reason}`);
      }

      // 4. Check Memory Usage Before Processing
      const memoryCheck = this.memoryManager.getMemoryStats();
      if (memoryCheck.current.percentage > 80) {
        console.log(`⚠️ High memory usage before generation: ${memoryCheck.current.percentage.toFixed(1)}%`);
        await this.memoryManager.triggerManualCleanup();
      }

      // 5. Image Processing & Optimization
      const processedImages = await this.processImages(request);

      // 6. Check Cache First
      const cacheKey = this.generateCacheKey(request, processedImages);
      let result = await this.cacheService.get(cacheKey);

      if (result) {
        console.log(`🎯 Cache HIT for user ${request.userId}: ${cacheKey}`);
        result.cached = true; // Mark as cached result
        return {
          ...result,
          processingTime: Date.now() - startTime,
          qualityScore: result.qualityScore || 0.95,
          securityValidated: true
        };
      }

      // 7. Smart Model Selection
      const userPlan = await this.authService.getUserPlan(request.userId);
      const modelCriteria: ModelSelectionCriteria = {
        clothingCount: processedImages.clothingImagesData.length,
        clothingTypes: ['apparel'], // Would be analyzed from clothing items
        desiredQuality: request.preservationLevel === 'strict' ? 'premium' : 'high',
        speedRequirement: 'medium', // Default, could be configurable
        preservationLevel: request.preservationLevel || 'strict',
        hasBackground: !!request.styleTemplate.prompt.includes('background'),
        userPlan,
        availableCredits: 100 // Would be fetched from user account
      };

      const modelRecommendation = await this.smartModelService.selectOptimalModel(modelCriteria);
      console.log(`🎯 Smart model selection: ${modelRecommendation.primaryModel} (${modelRecommendation.reasoning})`);

      // 8. AI Generation with Selected Model (only if not cached)
      result = await this.generateWithSecureModels(processedImages, request, modelRecommendation.primaryModel);

      // 8.5 Quality Validation (moved up for model performance tracking)
      const qualityScore = await this.validateQuality(result);

      // 8.6 Update model performance metrics
      await this.smartModelService.updateModelPerformance(modelRecommendation.primaryModel, {
        success: true,
        processingTime: result.processingTime || 30000,
        qualityScore: qualityScore
      });

      // 8. Advanced Compositing Enhancement
      try {
        const compositionRequest: CompositionRequest = {
          personImageBase64: processedImages.userImageData,
          clothingItemsBase64: processedImages.clothingImagesData,
          styleTemplate: request.styleTemplate,
          options: {
            preserveLighting: true,
            enhanceQuality: true,
            adjustColors: request.preservationLevel === 'strict',
            maintainProportions: true
          }
        };

        const compositionResult = await this.compositingEngine.compositeImages(compositionRequest);

        if (compositionResult.success && compositionResult.compositedImage) {
          result.imageUrl = compositionResult.compositedImage.imageUrl;
          console.log(`✨ Image enhanced with advanced compositing (quality: ${compositionResult.compositedImage.composition.quality.score})`);
        }
      } catch (compositionError) {
        console.warn('Compositing enhancement failed, using original result:', compositionError);
        // Continue with original result if compositing fails
      }

      // 9. Cache the Result
      await this.cacheService.set(cacheKey, result, {
        ttl: 48 * 60 * 60, // 48 hours
        tags: [
          'generated-image',
          `user-${request.userId}`,
          `model-${result.model}`,
          `style-${request.styleTemplate.id}`,
          'composited',
          'smart-selection'
        ],
        metadata: {
          userId: request.userId,
          model: result.model,
          styleTemplate: request.styleTemplate.name,
          preservationLevel: request.preservationLevel,
          imageSize: result.imageUrl.length,
          composited: true,
          modelRecommendation: modelRecommendation
        }
      });

      // 10. Security Logging
      await this.logGeneration(request.userId, result, startTime);

      return {
        ...result,
        processingTime: Date.now() - startTime,
        qualityScore,
        securityValidated: true
      };

    } catch (error) {
      await this.logError(request.userId, error, startTime);
      throw error;
    }
  }

  private async validateSecurity(request: SecureGenerationRequest): Promise<{ valid: boolean; reason?: string }> {
    try {
      // Validate image data integrity
      if (!request.userPhotoBase64 || !request.clothingItemsBase64.length) {
        return { valid: false, reason: 'Missing image data' };
      }

      // Check for malicious content patterns
      const suspiciousPatterns = [
        /<script/i,
        /javascript:/i,
        /data:text\/html/i,
        /vbscript:/i
      ];

      const allImageData = [request.userPhotoBase64, ...request.clothingItemsBase64].join('');

      for (const pattern of suspiciousPatterns) {
        if (pattern.test(allImageData)) {
          return { valid: false, reason: 'Suspicious content detected' };
        }
      }

      // Validate image format and size
      for (const base64Data of [request.userPhotoBase64, ...request.clothingItemsBase64]) {
        const imageValidation = await this.validateBase64Image(base64Data);
        if (!imageValidation.valid) {
          return { valid: false, reason: `Invalid image: ${imageValidation.reason}` };
        }
      }

      return { valid: true };
    } catch (error) {
      return { valid: false, reason: error instanceof Error ? error.message : 'Security validation error' };
    }
  }

  private async validateBase64Image(base64Data: string): Promise<{ valid: boolean; reason?: string }> {
    try {
      // Check if it's a valid base64 string
      if (!/^[A-Za-z0-9+/]*={0,2}$/.test(base64Data.split(',')[1] || base64Data)) {
        return { valid: false, reason: 'Invalid base64 format' };
      }

      // Extract MIME type
      const mimeMatch = base64Data.match(/^data:image\/([a-zA-Z]+);base64,/);
      if (!mimeMatch) {
        return { valid: false, reason: 'Invalid image MIME type' };
      }

      const mimeType = mimeMatch[1].toLowerCase();
      const allowedTypes = ['jpeg', 'jpg', 'png', 'webp'];

      if (!allowedTypes.includes(mimeType)) {
        return { valid: false, reason: `Unsupported image type: ${mimeType}` };
      }

      // Estimate file size (base64 is ~4/3 larger than original)
      const sizeInBytes = (base64Data.length * 3) / 4;
      const maxSize = 10 * 1024 * 1024; // 10MB

      if (sizeInBytes > maxSize) {
        return { valid: false, reason: `Image too large: ${(sizeInBytes / 1024 / 1024).toFixed(1)}MB` };
      }

      return { valid: true };
    } catch (error) {
      return { valid: false, reason: error instanceof Error ? error.message : 'Image validation error' };
    }
  }

  private async processImages(request: SecureGenerationRequest): Promise<{
    userImageData: string;
    clothingImagesData: string[];
  }> {
    // Process and optimize user photo
    const userImageData = await this.imageProcessor.optimizeForAI(request.userPhotoBase64);

    // Process and optimize clothing images
    const clothingImagesData = await Promise.all(
      request.clothingItemsBase64.map(data => this.imageProcessor.optimizeForAI(data))
    );

    return {
      userImageData,
      clothingImagesData
    };
  }

  private async generateWithSecureModels(
    processedImages: { userImageData: string; clothingImagesData: string[] },
    request: SecureGenerationRequest,
    selectedModel?: string
  ): Promise<GenerationResult> {
    const { userImageData, clothingImagesData } = processedImages;

    // Enhanced prompting with security considerations
    const enhancedPrompt = await this.generateSecurePrompt(request);

    // Use selected model or fallback to original logic
    const model = selectedModel || await this.selectOptimalModel(request);

    let input: any = {
      image: userImageData,
      prompt: enhancedPrompt,
    };

    // Add model-specific parameters
    switch (model) {
      case 'nano-banana':
        input = {
          ...input,
          // Nano-Banana specific optimizations
          strength: 0.75,
          guidance_scale: 7.5,
        };
        break;

      case 'seedream-4':
        input = {
          ...input,
          // Seedream-4 specific optimizations
          strength: 0.8,
          num_inference_steps: 20,
          guidance_scale: 7.5,
        };
        break;

      default:
        input = {
          ...input,
          strength: 0.7,
          num_inference_steps: 4,
          guidance_scale: 3.5,
        };
    }

    // Execute generation with retry logic and monitoring
    const output = await this.executeGeneration(model, input);

    return {
      id: this.generateSecureId(),
      imageUrl: output,
      status: 'completed',
      model: model,
      styleUsed: request.styleTemplate.name,
      createdAt: new Date(),
    };
  }

  private async generateSecurePrompt(request: SecureGenerationRequest): Promise<string> {
    // This would integrate with the existing prompting logic from replicate.ts
    // but with additional security and quality enhancements
    return `Professional fashion photography: ${request.styleTemplate.prompt}. High quality, realistic, secure generation.`;
  }

  private async selectOptimalModel(request: SecureGenerationRequest): Promise<string> {
    // Smart model selection based on:
    // - Number of clothing items
    // - Desired quality vs speed
    // - User's plan/history
    // For now, default to nano-banana for best person preservation
    return 'nano-banana';
  }

  private async executeGeneration(model: string, input: any): Promise<string> {
    const modelName = this.getModelName(model);

    let output: any;
    let retryCount = 0;
    const maxRetries = 3;

    while (retryCount <= maxRetries) {
      try {
        console.log(`🔄 Generation attempt ${retryCount + 1}/${maxRetries + 1} with model: ${modelName}`);

        output = await this.replicate.run(modelName as any, { input });

        if (Array.isArray(output)) {
          return output[0];
        } else if (typeof output === 'string') {
          return output;
        } else if (output && typeof output === 'object' && output.url) {
          return output.url;
        }

        throw new Error('Invalid output format from model');
      } catch (error) {
        retryCount++;
        console.error(`❌ Generation attempt ${retryCount} failed:`, error);

        if (retryCount <= maxRetries) {
          // Exponential backoff
          await new Promise(resolve => setTimeout(resolve, Math.pow(2, retryCount) * 1000));
          continue;
        }

        throw new Error(`Generation failed after ${maxRetries + 1} attempts: ${error}`);
      }
    }

    throw new Error('Generation failed - max retries exceeded');
  }

  private getModelName(model: string): string {
    const modelMap: Record<string, string> = {
      'nano-banana': 'google/nano-banana',
      'seedream-4': 'bytedance/seedream-4',
      'flux-dev': 'black-forest-labs/flux-schnell',
    };

    return modelMap[model] || 'google/nano-banana';
  }

  private async validateQuality(result: GenerationResult): Promise<number> {
    // Basic quality validation - this would be enhanced with
    // actual image analysis for person preservation, clothing visibility, etc.
    return 0.85; // Placeholder quality score
  }

  private generateSecureId(): string {
    return `gen_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private async logGeneration(userId: string, result: GenerationResult, startTime: number): Promise<void> {
    console.log(`✅ Generation completed for user ${userId}:`, {
      id: result.id,
      model: result.model,
      processingTime: Date.now() - startTime,
      imageUrl: result.imageUrl.substring(0, 50) + '...'
    });
  }

  private async logError(userId: string, error: any, startTime: number): Promise<void> {
    console.error(`❌ Generation failed for user ${userId}:`, {
      error: error instanceof Error ? error.message : String(error),
      processingTime: Date.now() - startTime,
      userId
    });
  }

  // Cache key generation for consistent lookup
  private generateCacheKey(
    request: SecureGenerationRequest,
    processedImages: { userImageData: string; clothingImagesData: string[] }
  ): string {
    // Create a deterministic cache key based on all generation parameters
    const keyData = {
      userId: request.userId,
      userImageHash: this.simpleHash(processedImages.userImageData.substring(0, 1000)), // First 1KB for hash
      clothingImagesCount: processedImages.clothingImagesData.length,
      clothingImagesHash: processedImages.clothingImagesData.map(img =>
        this.simpleHash(img.substring(0, 500)) // First 500B of each clothing image
      ).join('-'),
      styleTemplateId: request.styleTemplate.id,
      model: request.model,
      preservationLevel: request.preservationLevel
    };

    // Create a stable hash of the key data
    const keyString = JSON.stringify(keyData);
    return `gen_${this.simpleHash(keyString)}`;
  }

  // Simple hash function for cache keys (not cryptographically secure, just for consistency)
  private simpleHash(str: string): string {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash).toString(36);
  }

  // Cache management methods
  async getCacheStats() {
    return this.cacheService.getDetailedStats();
  }

  async clearUserCache(userId: string): Promise<number> {
    return await this.cacheService.deleteByTag(`user-${userId}`);
  }

  async clearStyleCache(styleTemplateId: string): Promise<number> {
    return await this.cacheService.deleteByTag(`style-${styleTemplateId}`);
  }

  async getCachedImages(userId?: string): Promise<Array<{ key: string; entry: CacheEntry }>> {
    if (userId) {
      return await this.cacheService.getByTag(`user-${userId}`);
    } else {
      return await this.cacheService.getByTag('generated-image');
    }
  }

  // Memory management methods
  getMemoryStats() {
    return this.memoryManager.getMemoryStats();
  }

  getMemoryHealthStatus() {
    return this.memoryManager.getHealthStatus();
  }

  async triggerMemoryCleanup(): Promise<{
    before: any;
    after: any;
    freed: number;
    freedPercentage: number;
  }> {
    return await this.memoryManager.triggerManualCleanup();
  }

  getMemoryRecommendations(): string[] {
    return this.memoryManager.getRecommendations();
  }

  // Cleanup on service destruction
  destroy(): void {
    this.cacheService.clear();
    this.memoryManager.destroy();
    // Note: CompositingEngine cleanup would go here if needed
    console.log('🧹 SecureGenerationService cleanup completed');
  }
}
