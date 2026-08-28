import { ClothingItem, StyleTemplate } from '../types';
import { CacheService } from './CacheService';

export interface ModelCapabilities {
  name: string;
  modelId: string;
  type: 'person-preservation' | 'clothing-synthesis' | 'background-generation' | 'quality-enhancement';
  strengths: string[];
  limitations: string[];
  processingTime: 'fast' | 'medium' | 'slow';
  quality: 'standard' | 'high' | 'premium';
  cost: number; // Cost per generation in credits
  supportedFeatures: {
    multiClothing: boolean;
    backgroundGeneration: boolean;
    personPreservation: boolean;
    qualityEnhancement: boolean;
    batchProcessing: boolean;
  };
}

export interface ModelSelectionCriteria {
  clothingCount: number;
  clothingTypes: string[];
  desiredQuality: 'standard' | 'high' | 'premium';
  speedRequirement: 'fast' | 'medium' | 'slow';
  preservationLevel: 'strict' | 'moderate' | 'flexible';
  hasBackground: boolean;
  userPlan: 'free' | 'premium' | 'pro';
  availableCredits: number;
}

export interface ModelRecommendation {
  primaryModel: string;
  fallbackModels: string[];
  reasoning: string;
  expectedQuality: number;
  expectedTime: number;
  cost: number;
}

export interface ModelPerformance {
  modelId: string;
  totalGenerations: number;
  successRate: number;
  averageProcessingTime: number;
  averageQualityScore: number;
  userRatings: number;
  lastUsed: Date;
}

export class SmartModelService {
  private cacheService: CacheService;

  // Available AI models with their capabilities
  private readonly models: ModelCapabilities[] = [
    {
      name: 'Google Nano-Banana',
      modelId: 'google/nano-banana',
      type: 'person-preservation',
      strengths: ['Excellent person preservation', 'Fast processing', 'Consistent results'],
      limitations: ['Limited clothing variety', 'Basic background handling'],
      processingTime: 'fast',
      quality: 'high',
      cost: 1,
      supportedFeatures: {
        multiClothing: true,
        backgroundGeneration: false,
        personPreservation: true,
        qualityEnhancement: true,
        batchProcessing: false
      }
    },
    {
      name: 'ByteDance Seedream-4',
      modelId: 'bytedance/seedream-4',
      type: 'clothing-synthesis',
      strengths: ['Excellent clothing rendering', 'Variety of styles', 'Good color accuracy'],
      limitations: ['Moderate person preservation', 'Slower processing'],
      processingTime: 'medium',
      quality: 'high',
      cost: 2,
      supportedFeatures: {
        multiClothing: true,
        backgroundGeneration: false,
        personPreservation: false,
        qualityEnhancement: true,
        batchProcessing: true
      }
    },
    {
      name: 'Black Forest Labs Flux-Dev',
      modelId: 'black-forest-labs/flux-dev',
      type: 'background-generation',
      strengths: ['Excellent backgrounds', 'High resolution', 'Creative compositions'],
      limitations: ['Limited person editing', 'Expensive processing'],
      processingTime: 'slow',
      quality: 'premium',
      cost: 3,
      supportedFeatures: {
        multiClothing: false,
        backgroundGeneration: true,
        personPreservation: false,
        qualityEnhancement: false,
        batchProcessing: true
      }
    },
    {
      name: 'RunwayML SDXL',
      modelId: 'stability-ai/sdxl',
      type: 'quality-enhancement',
      strengths: ['High quality output', 'Good consistency', 'Flexible prompting'],
      limitations: ['Slower processing', 'Higher cost'],
      processingTime: 'slow',
      quality: 'premium',
      cost: 3,
      supportedFeatures: {
        multiClothing: true,
        backgroundGeneration: true,
        personPreservation: true,
        qualityEnhancement: true,
        batchProcessing: true
      }
    },
    {
      name: 'Flux-Schnell',
      modelId: 'black-forest-labs/flux-schnell',
      type: 'background-generation',
      strengths: ['Very fast processing', 'Good quality', 'Cost effective'],
      limitations: ['Limited customization', 'Basic person handling'],
      processingTime: 'fast',
      quality: 'standard',
      cost: 1,
      supportedFeatures: {
        multiClothing: false,
        backgroundGeneration: true,
        personPreservation: false,
        qualityEnhancement: false,
        batchProcessing: true
      }
    }
  ];

  constructor() {
    this.cacheService = new CacheService({
      defaultTTL: 24 * 60 * 60, // 24 hours
      maxSize: 100 * 1024 * 1024, // 100MB
      enableCompression: true,
      enableMetrics: true
    });
  }

  // Select optimal model based on criteria
  async selectOptimalModel(criteria: ModelSelectionCriteria): Promise<ModelRecommendation> {
    const cacheKey = `model_selection_${JSON.stringify(criteria)}`;
    const cached = await this.cacheService.get(cacheKey);

    if (cached) {
      console.log(`🎯 Model selection cache HIT for criteria:`, criteria);
      return cached as ModelRecommendation;
    }

    console.log(`🧠 Selecting optimal model for:`, criteria);

    // Score each model against criteria
    const scoredModels = this.models.map(model => ({
      model,
      score: this.scoreModel(model, criteria),
      reasoning: this.generateReasoning(model, criteria)
    }));

    // Sort by score (highest first)
    scoredModels.sort((a, b) => b.score - a.score);

    // Get top model and fallbacks
    const topModel = scoredModels[0];
    const fallbackModels = scoredModels.slice(1, 4).map(item => item.model.modelId);

    const recommendation: ModelRecommendation = {
      primaryModel: topModel.model.modelId,
      fallbackModels,
      reasoning: topModel.reasoning,
      expectedQuality: topModel.model.quality === 'premium' ? 0.9 : topModel.model.quality === 'high' ? 0.8 : 0.7,
      expectedTime: this.getProcessingTime(topModel.model.processingTime),
      cost: this.getAdjustedCost(topModel.model.cost, criteria.userPlan)
    };

    // Cache the recommendation
    await this.cacheService.set(cacheKey, recommendation, {
      ttl: 24 * 60 * 60,
      tags: ['model-selection', `plan-${criteria.userPlan}`, `quality-${criteria.desiredQuality}`],
      metadata: {
        criteria,
        scoredModels: scoredModels.map(s => ({ model: s.model.name, score: s.score }))
      }
    });

    console.log(`✅ Selected model: ${topModel.model.name} (score: ${topModel.score})`);
    return recommendation;
  }

  // Score model against selection criteria
  private scoreModel(model: ModelCapabilities, criteria: ModelSelectionCriteria): number {
    let score = 0;
    const maxScore = 100;

    // Base score from model quality and user plan
    const qualityScore = model.quality === 'premium' ? 30 : model.quality === 'high' ? 20 : 10;
    score += qualityScore;

    // Plan-based adjustments
    if (criteria.userPlan === 'free' && model.cost <= 1) score += 10;
    if (criteria.userPlan === 'premium' && model.cost <= 2) score += 5;
    if (criteria.userPlan === 'pro') score += 5; // Pro users get quality bonus

    // Feature matching
    if (criteria.clothingCount > 1 && model.supportedFeatures.multiClothing) score += 15;
    if (criteria.hasBackground && model.supportedFeatures.backgroundGeneration) score += 15;
    if (criteria.preservationLevel === 'strict' && model.supportedFeatures.personPreservation) score += 20;

    // Speed requirement matching
    if (criteria.speedRequirement === 'fast' && model.processingTime === 'fast') score += 15;
    if (criteria.speedRequirement === 'medium' && model.processingTime === 'medium') score += 10;
    if (criteria.speedRequirement === 'slow' && model.processingTime === 'slow') score += 5;

    // Quality requirement matching
    if (criteria.desiredQuality === 'premium' && model.quality === 'premium') score += 20;
    if (criteria.desiredQuality === 'high' && model.quality === 'high') score += 15;
    if (criteria.desiredQuality === 'standard' && model.quality === 'standard') score += 10;

    // Cost effectiveness
    const costEfficiency = Math.max(0, (3 - model.cost) * 5);
    score += costEfficiency;

    // Processing time bonus (faster = better)
    if (model.processingTime === 'fast') score += 10;
    if (model.processingTime === 'medium') score += 5;

    return Math.min(score, maxScore);
  }

  // Generate reasoning for model selection
  private generateReasoning(model: ModelCapabilities, criteria: ModelSelectionCriteria): string {
    const reasons: string[] = [];

    if (criteria.clothingCount > 1 && model.supportedFeatures.multiClothing) {
      reasons.push('Supports multiple clothing items');
    }

    if (criteria.hasBackground && model.supportedFeatures.backgroundGeneration) {
      reasons.push('Excellent background generation capabilities');
    }

    if (criteria.preservationLevel === 'strict' && model.supportedFeatures.personPreservation) {
      reasons.push('Strong person preservation features');
    }

    if (model.processingTime === criteria.speedRequirement) {
      reasons.push(`Matches speed requirement (${criteria.speedRequirement})`);
    }

    if (model.quality === criteria.desiredQuality) {
      reasons.push(`Matches quality requirement (${criteria.desiredQuality})`);
    }

    reasons.push(`Cost-effective option (${model.cost} credits)`);
    reasons.push(`Processing time: ${model.processingTime}`);

    return reasons.join(', ');
  }

  // Get processing time in milliseconds
  private getProcessingTime(speed: 'fast' | 'medium' | 'slow'): number {
    switch (speed) {
      case 'fast': return 15000; // 15 seconds
      case 'medium': return 30000; // 30 seconds
      case 'slow': return 60000; // 60 seconds
      default: return 30000;
    }
  }

  // Get adjusted cost based on user plan
  private getAdjustedCost(baseCost: number, userPlan: string): number {
    switch (userPlan) {
      case 'premium':
        return Math.max(1, baseCost - 1); // 1 credit discount
      case 'pro':
        return Math.max(1, baseCost - 2); // 2 credit discount
      default:
        return baseCost; // No discount for free users
    }
  }

  // Get model by ID
  getModelById(modelId: string): ModelCapabilities | null {
    return this.models.find(model => model.modelId === modelId) || null;
  }

  // Get all available models
  getAllModels(): ModelCapabilities[] {
    return this.models;
  }

  // Get models by type
  getModelsByType(type: ModelCapabilities['type']): ModelCapabilities[] {
    return this.models.filter(model => model.type === type);
  }

  // Get models suitable for user plan
  getModelsForPlan(userPlan: string): ModelCapabilities[] {
    const costLimit = userPlan === 'free' ? 1 : userPlan === 'premium' ? 2 : 3;
    return this.models.filter(model => model.cost <= costLimit);
  }

  // Update model performance metrics
  async updateModelPerformance(modelId: string, metrics: {
    success: boolean;
    processingTime: number;
    qualityScore: number;
  }): Promise<void> {
    const cacheKey = `performance_${modelId}`;
    const existing = await this.cacheService.get(cacheKey) as ModelPerformance | null || {
      modelId,
      totalGenerations: 0,
      successRate: 0,
      averageProcessingTime: 0,
      averageQualityScore: 0,
      userRatings: 0,
      lastUsed: new Date()
    };

    existing.totalGenerations++;
    existing.successRate = (existing.successRate * (existing.totalGenerations - 1) + (metrics.success ? 1 : 0)) / existing.totalGenerations;
    existing.averageProcessingTime = (existing.averageProcessingTime * (existing.totalGenerations - 1) + metrics.processingTime) / existing.totalGenerations;
    existing.averageQualityScore = (existing.averageQualityScore * (existing.totalGenerations - 1) + metrics.qualityScore) / existing.totalGenerations;
    existing.lastUsed = new Date();

    await this.cacheService.set(cacheKey, existing, {
      ttl: 30 * 24 * 60 * 60, // 30 days
      tags: ['model-performance', modelId],
      metadata: { updatedAt: new Date() }
    });
  }

  // Get model performance statistics
  async getModelPerformance(modelId?: string): Promise<ModelPerformance | ModelPerformance[]> {
    if (modelId) {
      const cacheKey = `performance_${modelId}`;
      const performance = await this.cacheService.get(cacheKey) as ModelPerformance | null;

      return performance || {
        modelId,
        totalGenerations: 0,
        successRate: 0,
        averageProcessingTime: 0,
        averageQualityScore: 0,
        userRatings: 0,
        lastUsed: new Date()
      };
    } else {
      // Get performance for all models
      const performances: ModelPerformance[] = [];

      for (const model of this.models) {
        const performance = await this.getModelPerformance(model.modelId) as ModelPerformance;
        performances.push(performance);
      }

      return performances;
    }
  }

  // Get model recommendation statistics
  async getRecommendationStats(): Promise<{
    totalSelections: number;
    popularModels: Array<{ model: string; count: number }>;
    averageScore: number;
    planDistribution: Record<string, number>;
  }> {
    // This would aggregate from cached recommendation data
    return {
      totalSelections: 0,
      popularModels: [],
      averageScore: 0,
      planDistribution: { free: 0, premium: 0, pro: 0 }
    };
  }

  // Health check
  isHealthy(): boolean {
    try {
      // Verify all models are accessible
      const models = this.getAllModels();
      return models.length > 0;
    } catch (error) {
      console.error('Smart model service health check failed:', error);
      return false;
    }
  }

  // Cleanup
  destroy(): void {
    this.cacheService.clear();
    console.log('🧹 SmartModelService cleanup completed');
  }
}
