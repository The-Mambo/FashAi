import Replicate from 'replicate';
import { CacheService } from './CacheService';
import { MemoryManager } from './MemoryManager';

export interface BackgroundTemplate {
  id: string;
  name: string;
  category: string;
  description: string;
  prompt: string;
  style: string;
  resolution: {
    width: number;
    height: number;
  };
  tags: string[];
  premium: boolean;
}

export interface GeneratedBackground {
  id: string;
  templateId: string;
  imageUrl: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  prompt: string;
  createdAt: Date;
  generationTime: number;
  fileSize: number;
  resolution: {
    width: number;
    height: number;
  };
  qualityScore: number;
  metadata: Record<string, any>;
}

export interface BatchGenerationRequest {
  templateIds: string[];
  priority: 'low' | 'normal' | 'high';
  quality: 'standard' | 'high' | 'premium';
  includeVariations: boolean;
}

export interface BatchGenerationResult {
  success: boolean;
  completed: number;
  failed: number;
  results: GeneratedBackground[];
  errors: string[];
  totalTime: number;
}

export class BackgroundGenerationService {
  private replicate: Replicate;
  private cacheService: CacheService;
  private memoryManager: MemoryManager;

  // Background templates based on BACKGROUND_GENERATION_PLAN.md
  private readonly backgroundTemplates: BackgroundTemplate[] = [
    // Luxury Category
    {
      id: 'paris-couture',
      name: 'Paris Couture',
      category: 'luxury',
      description: 'Elegant Parisian street background, luxury boutique storefront',
      prompt: 'Elegant Parisian street background, luxury boutique storefront, haute couture fashion district, sophisticated urban setting, professional lighting, golden hour, photorealistic, 8k resolution',
      style: 'Upscale, sophisticated, European elegance',
      resolution: { width: 1024, height: 1024 },
      tags: ['luxury', 'couture', 'elegant', 'Paris', 'street'],
      premium: true
    },
    {
      id: 'yacht-lifestyle',
      name: 'Luxury Yacht',
      category: 'luxury',
      description: 'Mediterranean yacht deck with ocean views',
      prompt: 'Luxury yacht deck background, Mediterranean ocean views, nautical environment, yacht lifestyle setting, marine luxury, sunset lighting, photorealistic, 8k resolution',
      style: 'Nautical luxury, ocean views, yacht deck',
      resolution: { width: 1024, height: 1024 },
      tags: ['luxury', 'ocean', 'sunset', 'yacht', 'marine'],
      premium: true
    },
    {
      id: 'private-jet',
      name: 'Private Jet',
      category: 'luxury',
      description: 'Executive jet interior with premium finishes',
      prompt: 'Private jet interior background, luxury leather seats, executive cabin, sophisticated aviation setting, premium travel, warm lighting, photorealistic, 8k resolution',
      style: 'Aviation luxury, executive travel',
      resolution: { width: 1024, height: 1024 },
      tags: ['luxury', 'travel', 'executive', 'aviation'],
      premium: true
    },

    // Streetwear Category
    {
      id: 'urban-street',
      name: 'Urban Streetwear',
      category: 'streetwear',
      description: 'Contemporary urban environment',
      prompt: 'Urban street background, city environment, contemporary streetwear setting, modern urban landscape, graffiti walls, neon signs, photorealistic, 8k resolution',
      style: 'Modern city, street art, urban culture',
      resolution: { width: 1024, height: 1024 },
      tags: ['streetwear', 'urban', 'contemporary', 'city', 'graffiti'],
      premium: false
    },
    {
      id: 'hip-hop-vibes',
      name: 'Hip Hop Culture',
      category: 'streetwear',
      description: 'Bold urban culture setting',
      prompt: 'Hip hop culture background, urban street scene, bold city environment, street culture setting, basketball courts, urban art, photorealistic, 8k resolution',
      style: 'Vibrant urban, street culture, bold atmosphere',
      resolution: { width: 1024, height: 1024 },
      tags: ['hip-hop', 'bold', 'urban', 'street', 'culture'],
      premium: false
    },

    // Casual Category
    {
      id: 'beach-casual',
      name: 'Beach Casual',
      category: 'casual',
      description: 'Beach/coastal environment',
      prompt: 'Beach casual background, coastal setting, summer beach environment, relaxed seaside atmosphere, palm trees, ocean waves, photorealistic, 8k resolution',
      style: 'Coastal, relaxed, natural lighting',
      resolution: { width: 1024, height: 1024 },
      tags: ['beach', 'casual', 'summer', 'relaxed', 'coastal'],
      premium: false
    },
    {
      id: 'weekend-vibes',
      name: 'Weekend Casual',
      category: 'casual',
      description: 'Comfortable casual setting',
      prompt: 'Weekend casual background, comfortable home environment, relaxed lifestyle setting, cozy living room, natural lighting, photorealistic, 8k resolution',
      style: 'Homey, comfortable, natural',
      resolution: { width: 1024, height: 1024 },
      tags: ['weekend', 'casual', 'comfortable', 'home', 'relaxed'],
      premium: false
    },

    // Formal Category
    {
      id: 'business-formal',
      name: 'Business Formal',
      category: 'formal',
      description: 'Professional corporate environment',
      prompt: 'Business formal background, corporate office setting, professional boardroom environment, modern office, city views, photorealistic, 8k resolution',
      style: 'Corporate, professional, executive',
      resolution: { width: 1024, height: 1024 },
      tags: ['business', 'formal', 'professional', 'corporate', 'office'],
      premium: true
    },
    {
      id: 'cocktail-evening',
      name: 'Cocktail Evening',
      category: 'formal',
      description: 'Elegant evening venue',
      prompt: 'Cocktail evening background, elegant party venue, sophisticated evening setting, glamorous atmosphere, chandeliers, luxury decor, photorealistic, 8k resolution',
      style: 'Elegant, evening, sophisticated',
      resolution: { width: 1024, height: 1024 },
      tags: ['cocktail', 'evening', 'elegant', 'glamorous', 'party'],
      premium: true
    },

    // Seasonal Category
    {
      id: 'spring-fresh',
      name: 'Spring Fresh',
      category: 'seasonal',
      description: 'Light spring environment',
      prompt: 'Spring fresh background, blooming garden setting, light airy atmosphere, fresh seasonal environment, cherry blossoms, green meadows, photorealistic, 8k resolution',
      style: 'Light, fresh, botanical',
      resolution: { width: 1024, height: 1024 },
      tags: ['spring', 'fresh', 'light', 'floral', 'garden'],
      premium: false
    },
    {
      id: 'winter-cozy',
      name: 'Winter Cozy',
      category: 'seasonal',
      description: 'Warm winter setting',
      prompt: 'Winter cozy background, warm indoor setting, seasonal winter atmosphere, cozy environment, fireplace, warm blankets, photorealistic, 8k resolution',
      style: 'Warm, cozy, winter comfort',
      resolution: { width: 1024, height: 1024 },
      tags: ['winter', 'cozy', 'warm', 'indoor', 'fireplace'],
      premium: false
    },

    // Cultural Category
    {
      id: 'bohemian-spirit',
      name: 'Bohemian Spirit',
      category: 'cultural',
      description: 'Artistic bohemian setting',
      prompt: 'Bohemian spirit background, artistic environment, eclectic creative setting, free-spirited atmosphere, colorful textiles, artistic decor, photorealistic, 8k resolution',
      style: 'Artistic, eclectic, creative',
      resolution: { width: 1024, height: 1024 },
      tags: ['bohemian', 'artistic', 'eclectic', 'creative', 'colorful'],
      premium: false
    },
    {
      id: 'minimalist-japanese',
      name: 'Minimalist Japanese',
      category: 'cultural',
      description: 'Clean Japanese-inspired environment',
      prompt: 'Minimalist Japanese background, clean simple environment, zen-like setting, modern Japanese aesthetics, tatami mats, shoji screens, photorealistic, 8k resolution',
      style: 'Minimal, clean, Japanese-inspired',
      resolution: { width: 1024, height: 1024 },
      tags: ['minimalist', 'Japanese', 'clean', 'zen', 'simple'],
      premium: true
    },

    // Professional Category
    {
      id: 'linkedin-studio',
      name: 'LinkedIn Studio',
      category: 'professional',
      description: 'Professional studio backdrop',
      prompt: 'Professional studio background, neutral backdrop, corporate headshot setting, clean professional environment, soft lighting, seamless backdrop, photorealistic, 8k resolution',
      style: 'Clean, professional, studio',
      resolution: { width: 1024, height: 1024 },
      tags: ['professional', 'corporate', 'clean', 'studio', 'neutral'],
      premium: false
    },
    {
      id: 'startup-office',
      name: 'Startup Office',
      category: 'professional',
      description: 'Modern tech office',
      prompt: 'Modern startup office background, tech workspace, innovative office environment, contemporary business setting, glass walls, modern furniture, photorealistic, 8k resolution',
      style: 'Modern, tech-focused, innovative',
      resolution: { width: 1024, height: 1024 },
      tags: ['tech', 'modern', 'innovative', 'startup', 'office'],
      premium: false
    },
    {
      id: 'executive-boardroom',
      name: 'Executive Boardroom',
      category: 'professional',
      description: 'High-end corporate meeting room',
      prompt: 'Executive boardroom background, high-end corporate meeting room, authoritative business setting, mahogany table, leather chairs, city skyline view, photorealistic, 8k resolution',
      style: 'Executive, corporate, authoritative',
      resolution: { width: 1024, height: 1024 },
      tags: ['executive', 'corporate', 'authoritative', 'boardroom'],
      premium: true
    },

    // Creative Category
    {
      id: 'film-noir',
      name: 'Film Noir',
      category: 'creative',
      description: 'Classic Hollywood atmosphere',
      prompt: '1950s film noir background, classic Hollywood setting, dramatic black and white atmosphere, vintage cinematic, rain-slicked streets, dramatic shadows, photorealistic, 8k resolution',
      style: 'Vintage, dramatic, cinematic',
      resolution: { width: 1024, height: 1024 },
      tags: ['vintage', 'dramatic', 'classic', 'film-noir', 'Hollywood'],
      premium: true
    },
    {
      id: 'santorini-sunset',
      name: 'Santorini Summer',
      category: 'creative',
      description: 'Greek island paradise with stunning views',
      prompt: 'Santorini Greece background, white architecture, blue domes, Mediterranean sunset, island paradise setting, caldera views, white buildings, photorealistic, 8k resolution',
      style: 'Mediterranean, paradise, sunset',
      resolution: { width: 1024, height: 1024 },
      tags: ['travel', 'sunset', 'Mediterranean', 'Greece', 'island'],
      premium: true
    },
    {
      id: 'neon-tokyo',
      name: 'Neon Tokyo',
      category: 'creative',
      description: 'Cyberpunk city vibes with neon lights',
      prompt: 'Neon Tokyo background, cyberpunk city setting, futuristic urban environment, neon lights atmosphere, high-tech buildings, rainy streets, photorealistic, 8k resolution',
      style: 'Cyberpunk, futuristic, neon',
      resolution: { width: 1024, height: 1024 },
      tags: ['cyberpunk', 'neon', 'futuristic', 'Tokyo', 'tech'],
      premium: true
    },

    // Lifestyle Category
    {
      id: 'influencer-cafe',
      name: 'Aesthetic Café',
      category: 'lifestyle',
      description: 'Instagram-worthy coffee shop vibes',
      prompt: 'Aesthetic coffee shop background, Instagram-worthy cafe setting, natural lighting, minimalist interior, plants, wooden tables, cozy atmosphere, photorealistic, 8k resolution',
      style: 'Aesthetic, cafe, Instagram-worthy',
      resolution: { width: 1024, height: 1024 },
      tags: ['café', 'aesthetic', 'Instagram', 'minimalist', 'cozy'],
      premium: false
    },
    {
      id: 'rooftop-city',
      name: 'Rooftop Vibes',
      category: 'lifestyle',
      description: 'Urban rooftop with city skyline',
      prompt: 'Rooftop terrace background, city skyline view, urban lifestyle setting, modern architecture, evening lighting, city lights, photorealistic, 8k resolution',
      style: 'Urban, rooftop, skyline',
      resolution: { width: 1024, height: 1024 },
      tags: ['urban', 'rooftop', 'skyline', 'city', 'evening'],
      premium: false
    }
  ];

  constructor() {
    this.replicate = new Replicate({
      auth: process.env.REPLICATE_API_TOKEN || '',
    });

    this.cacheService = new CacheService({
      defaultTTL: 7 * 24 * 60 * 60, // 7 days for backgrounds
      maxSize: 2 * 1024 * 1024 * 1024, // 2GB for background cache
      enableCompression: true,
      enableMetrics: true
    });

    this.memoryManager = new MemoryManager();

    if (!process.env.REPLICATE_API_TOKEN || process.env.REPLICATE_API_TOKEN === 'your_replicate_api_token_here') {
      console.warn('⚠️ Using placeholder API token - background generation will not work');
    }
  }

  // Generate single background
  async generateBackground(templateId: string): Promise<GeneratedBackground> {
    const startTime = Date.now();

    try {
      // Find template
      const template = this.backgroundTemplates.find(t => t.id === templateId);
      if (!template) {
        throw new Error(`Background template not found: ${templateId}`);
      }

      // Check cache first
      const cacheKey = `bg_${templateId}_${Date.now()}`;
      let cachedResult = await this.cacheService.get(cacheKey);

      if (cachedResult) {
        console.log(`🎯 Background cache HIT: ${templateId}`);
        return {
          ...cachedResult,
          cached: true,
          generationTime: Date.now() - startTime
        } as GeneratedBackground;
      }

      // Check memory before generation
      const memoryCheck = this.memoryManager.getMemoryStats();
      if (memoryCheck.current.percentage > 80) {
        console.log(`⚠️ High memory usage before background generation: ${memoryCheck.current.percentage.toFixed(1)}%`);
        await this.memoryManager.triggerManualCleanup();
      }

      console.log(`🎨 Generating background: ${template.name} (${template.category})`);

      // Generate with AI
      const output = await this.generateWithAI(template);

      // Create result
      const result: GeneratedBackground = {
        id: `bg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        templateId: template.id,
        imageUrl: output,
        status: 'completed',
        prompt: template.prompt,
        createdAt: new Date(),
        generationTime: Date.now() - startTime,
        fileSize: output.length,
        resolution: template.resolution,
        qualityScore: 0.9, // Would be calculated with quality analysis
        metadata: {
          template: template,
          model: 'flux-dev',
          version: '1.0'
        }
      };

      // Cache the result
      await this.cacheService.set(cacheKey, result, {
        ttl: 7 * 24 * 60 * 60, // 7 days
        tags: ['background', `category-${template.category}`, `template-${templateId}`],
        metadata: {
          templateId: template.id,
          category: template.category,
          premium: template.premium
        }
      });

      console.log(`✅ Background generated: ${template.name} (${result.generationTime}ms)`);
      return result;

    } catch (error) {
      console.error(`❌ Background generation failed for ${templateId}:`, error);
      throw new Error(`Background generation failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  // Batch generate multiple backgrounds
  async generateBackgroundsBatch(request: BatchGenerationRequest): Promise<BatchGenerationResult> {
    const startTime = Date.now();
    const results: GeneratedBackground[] = [];
    const errors: string[] = [];

    console.log(`🎨 Starting batch background generation: ${request.templateIds.length} templates`);

    for (const templateId of request.templateIds) {
      try {
        const result = await this.generateBackground(templateId);
        results.push(result);
      } catch (error) {
        const errorMessage = `Failed to generate ${templateId}: ${error instanceof Error ? error.message : String(error)}`;
        errors.push(errorMessage);
        console.error(`❌ Batch generation error for ${templateId}:`, error);
      }
    }

    const totalTime = Date.now() - startTime;
    const completed = results.length;
    const failed = errors.length;

    console.log(`🎯 Batch generation completed: ${completed} success, ${failed} failed (${totalTime}ms)`);

    return {
      success: failed === 0,
      completed,
      failed,
      results,
      errors,
      totalTime
    };
  }

  // Generate background with AI
  private async generateWithAI(template: BackgroundTemplate): Promise<string> {
    const model = 'black-forest-labs/flux-dev'; // Best for high-quality backgrounds

    const input = {
      prompt: template.prompt,
      width: template.resolution.width,
      height: template.resolution.height,
      num_inference_steps: 20,
      guidance_scale: 7.5,
      scheduler: "K_EULER",
      negative_prompt: "blurry, low quality, distorted, ugly, poorly lit, text, watermark, signature"
    };

    try {
      const output = await this.replicate.run(model as any, { input });

      if (Array.isArray(output)) {
        return output[0];
      } else if (typeof output === 'string') {
        return output;
      } else if (output && typeof output === 'object' && output.url) {
        return output.url;
      }

      throw new Error('Invalid output format from AI model');
    } catch (error) {
      throw new Error(`AI generation failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  // Get all background templates
  getAllTemplates(): BackgroundTemplate[] {
    return this.backgroundTemplates;
  }

  // Get templates by category
  getTemplatesByCategory(category: string): BackgroundTemplate[] {
    return this.backgroundTemplates.filter(template => template.category === category);
  }

  // Get template by ID
  getTemplateById(id: string): BackgroundTemplate | null {
    return this.backgroundTemplates.find(template => template.id === id) || null;
  }

  // Get cached backgrounds
  async getCachedBackgrounds(category?: string): Promise<Array<{ key: string; entry: any }>> {
    const tag = category ? `category-${category}` : 'background';
    return await this.cacheService.getByTag(tag);
  }

  // Clear background cache
  async clearBackgroundCache(category?: string): Promise<number> {
    const tag = category ? `category-${category}` : 'background';
    const deleted = await this.cacheService.deleteByTag(tag);

    console.log(`🗑️ Cleared ${deleted} cached backgrounds${category ? ` for category ${category}` : ' (all)'}`);
    return deleted;
  }

  // Get generation statistics
  async getBackgroundStats(): Promise<{
    totalTemplates: number;
    templatesByCategory: Record<string, number>;
    cachedBackgrounds: number;
    cacheSize: number;
    generationTimes: {
      average: number;
      fastest: number;
      slowest: number;
    };
  }> {
    const templatesByCategory: Record<string, number> = {};
    for (const template of this.backgroundTemplates) {
      templatesByCategory[template.category] = (templatesByCategory[template.category] || 0) + 1;
    }

    const cachedBackgrounds = (await this.cacheService.getByTag('background')).length;
    const cacheStats = this.cacheService.getDetailedStats();

    return {
      totalTemplates: this.backgroundTemplates.length,
      templatesByCategory,
      cachedBackgrounds,
      cacheSize: cacheStats.stats.totalSize,
      generationTimes: {
        average: 0, // Would be calculated from actual generation times
        fastest: 0,
        slowest: 0
      }
    };
  }

  // Pre-generate all backgrounds (for system initialization)
  async preGenerateAllBackgrounds(): Promise<BatchGenerationResult> {
    console.log('🚀 Starting pre-generation of all background templates...');

    const allTemplateIds = this.backgroundTemplates.map(t => t.id);
    const result = await this.generateBackgroundsBatch({
      templateIds: allTemplateIds,
      priority: 'normal',
      quality: 'high',
      includeVariations: false
    });

    console.log(`✅ Pre-generation completed: ${result.completed} backgrounds ready`);
    return result;
  }

  // Cleanup service
  destroy(): void {
    this.cacheService.clear();
    this.memoryManager.destroy();
    console.log('🧹 BackgroundGenerationService cleanup completed');
  }
}
