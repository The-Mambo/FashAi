export interface BackgroundTemplate {
  id: string;
  name: string;
  category: string;
  description: string;
  style: string;
  tags: string[];
  premium: boolean;
  resolution: {
    width: number;
    height: number;
  };
}

export interface GeneratedBackground {
  id: string;
  templateId: string;
  imageUrl: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  createdAt: Date;
  generationTime: number;
  resolution: {
    width: number;
    height: number;
  };
  qualityScore: number;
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

export class BackgroundService {
  private baseUrl: string;

  constructor(baseUrl: string = import.meta.env.VITE_API_URL || 'http://localhost:3001') {
    this.baseUrl = baseUrl;
  }

  // Get all background templates
  async getAllTemplates(): Promise<BackgroundTemplate[]> {
    try {
      const response = await fetch(`${this.baseUrl}/api/backgrounds/templates`);
      const data = await response.json();

      if (data.success) {
        return data.templates;
      } else {
        throw new Error(data.error || 'Failed to get background templates');
      }
    } catch (error) {
      console.error('Background templates error:', error);
      throw new Error(error instanceof Error ? error.message : 'Failed to get background templates');
    }
  }

  // Get templates by category
  async getTemplatesByCategory(category: string): Promise<BackgroundTemplate[]> {
    try {
      const response = await fetch(`${this.baseUrl}/api/backgrounds/templates/${category}`);
      const data = await response.json();

      if (data.success) {
        return data.templates;
      } else {
        throw new Error(data.error || 'Failed to get background templates for category');
      }
    } catch (error) {
      console.error('Background category error:', error);
      throw new Error(error instanceof Error ? error.message : 'Failed to get background templates for category');
    }
  }

  // Generate single background
  async generateBackground(templateId: string): Promise<GeneratedBackground> {
    try {
      const response = await fetch(`${this.baseUrl}/api/backgrounds/generate/${templateId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (data.success) {
        return {
          ...data.background,
          createdAt: new Date(data.background.createdAt),
        };
      } else {
        throw new Error(data.error || 'Background generation failed');
      }
    } catch (error) {
      console.error('Background generation error:', error);
      throw new Error(error instanceof Error ? error.message : 'Background generation failed');
    }
  }

  // Batch generate backgrounds
  async generateBackgroundsBatch(request: BatchGenerationRequest): Promise<BatchGenerationResult> {
    try {
      const response = await fetch(`${this.baseUrl}/api/backgrounds/generate-batch`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(request),
      });

      const data = await response.json();

      if (data.success) {
        return {
          ...data.batchResult,
          results: data.batchResult.results.map((bg: any) => ({
            ...bg,
            createdAt: new Date(bg.createdAt),
          })),
        };
      } else {
        throw new Error(data.error || 'Batch background generation failed');
      }
    } catch (error) {
      console.error('Batch background generation error:', error);
      throw new Error(error instanceof Error ? error.message : 'Batch background generation failed');
    }
  }

  // Get cache statistics
  async getCacheStats(): Promise<{
    cachedCount: number;
    stats: any;
    recentCached: any[];
  }> {
    try {
      const response = await fetch(`${this.baseUrl}/api/backgrounds/cache/stats`);
      const data = await response.json();

      if (data.success) {
        return data.backgroundCache;
      } else {
        throw new Error(data.error || 'Failed to get cache statistics');
      }
    } catch (error) {
      console.error('Background cache stats error:', error);
      throw new Error(error instanceof Error ? error.message : 'Failed to get cache statistics');
    }
  }

  // Clear background cache
  async clearCache(category?: string): Promise<{ message: string }> {
    try {
      const response = await fetch(`${this.baseUrl}/api/backgrounds/cache/clear`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ category }),
      });

      const data = await response.json();

      if (data.success) {
        return { message: data.message };
      } else {
        throw new Error(data.error || 'Failed to clear cache');
      }
    } catch (error) {
      console.error('Background cache clear error:', error);
      throw new Error(error instanceof Error ? error.message : 'Failed to clear cache');
    }
  }

  // Get available categories
  getCategories(): string[] {
    return [
      'luxury',
      'streetwear',
      'casual',
      'formal',
      'seasonal',
      'cultural',
      'professional',
      'creative',
      'lifestyle'
    ];
  }

  // Get template categories with counts
  async getCategoryStats(): Promise<Record<string, number>> {
    try {
      const templates = await this.getAllTemplates();
      const stats: Record<string, number> = {};

      templates.forEach(template => {
        stats[template.category] = (stats[template.category] || 0) + 1;
      });

      return stats;
    } catch (error) {
      console.error('Category stats error:', error);
      return {};
    }
  }

  // Search templates by tags or name
  async searchTemplates(query: string): Promise<BackgroundTemplate[]> {
    try {
      const templates = await this.getAllTemplates();
      const searchTerm = query.toLowerCase();

      return templates.filter(template =>
        template.name.toLowerCase().includes(searchTerm) ||
        template.description.toLowerCase().includes(searchTerm) ||
        template.tags.some(tag => tag.toLowerCase().includes(searchTerm))
      );
    } catch (error) {
      console.error('Template search error:', error);
      throw new Error(error instanceof Error ? error.message : 'Failed to search templates');
    }
  }

  // Get premium templates
  async getPremiumTemplates(): Promise<BackgroundTemplate[]> {
    try {
      const templates = await this.getAllTemplates();
      return templates.filter(template => template.premium);
    } catch (error) {
      console.error('Premium templates error:', error);
      throw new Error(error instanceof Error ? error.message : 'Failed to get premium templates');
    }
  }

  // Format resolution for display
  formatResolution(template: BackgroundTemplate): string {
    return `${template.resolution.width} × ${template.resolution.height}`;
  }

  // Get template quality indicator
  getTemplateQuality(template: BackgroundTemplate): 'standard' | 'high' | 'premium' {
    if (template.premium) {
      return 'premium';
    } else if (template.resolution.width >= 1024 && template.resolution.height >= 1024) {
      return 'high';
    } else {
      return 'standard';
    }
  }
}

// Create and export a default instance
export const backgroundService = new BackgroundService();
