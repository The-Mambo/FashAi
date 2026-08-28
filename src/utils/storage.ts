import { GenerationResult, StyleTemplate } from '../types';

const STORAGE_KEYS = {
  GENERATED_IMAGES: 'fashai_generated_images',
  USER_PREFERENCES: 'fashai_user_preferences',
  FAVORITE_STYLES: 'fashai_favorite_styles',
} as const;

export interface UserPreferences {
  theme: 'light' | 'dark';
  defaultModel: 'flux-kontext' | 'nano-banana';
  autoSave: boolean;
  lastUsedStyle?: string;
  maxSavedImages: number;
}

const DEFAULT_PREFERENCES: UserPreferences = {
  theme: 'dark',
  defaultModel: 'flux-kontext',
  autoSave: true,
  maxSavedImages: 50,
};

export class LocalStorage {
  // Generated Images Management
  static saveGeneratedImage(image: GenerationResult): void {
    try {
      const images = this.getGeneratedImages();
      const updatedImages = [image, ...images];

      // Limit the number of saved images
      const preferences = this.getUserPreferences();
      const limitedImages = updatedImages.slice(0, preferences.maxSavedImages);

      localStorage.setItem(STORAGE_KEYS.GENERATED_IMAGES, JSON.stringify(limitedImages));
    } catch (error) {
      console.error('Failed to save generated image:', error);
    }
  }

  static getGeneratedImages(): GenerationResult[] {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.GENERATED_IMAGES);
      if (!stored) return [];

      const images = JSON.parse(stored);

      // Convert date strings back to Date objects and validate
      return images
        .filter((img: any) => img.id && img.imageUrl && img.status && img.createdAt)
        .map((img: any) => ({
          ...img,
          createdAt: new Date(img.createdAt) // Convert string back to Date
        }));
    } catch (error) {
      console.error('Failed to load generated images:', error);
      return [];
    }
  }

  static deleteGeneratedImage(imageId: string): void {
    try {
      const images = this.getGeneratedImages();
      const filteredImages = images.filter(img => img.id !== imageId);
      localStorage.setItem(STORAGE_KEYS.GENERATED_IMAGES, JSON.stringify(filteredImages));
    } catch (error) {
      console.error('Failed to delete generated image:', error);
    }
  }

  static clearAllGeneratedImages(): void {
    try {
      localStorage.removeItem(STORAGE_KEYS.GENERATED_IMAGES);
    } catch (error) {
      console.error('Failed to clear generated images:', error);
    }
  }

  // User Preferences Management
  static saveUserPreferences(preferences: Partial<UserPreferences>): void {
    try {
      const current = this.getUserPreferences();
      const updated = { ...current, ...preferences };
      localStorage.setItem(STORAGE_KEYS.USER_PREFERENCES, JSON.stringify(updated));
    } catch (error) {
      console.error('Failed to save user preferences:', error);
    }
  }

  static getUserPreferences(): UserPreferences {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.USER_PREFERENCES);
      if (!stored) return DEFAULT_PREFERENCES;

      const preferences = JSON.parse(stored);
      return { ...DEFAULT_PREFERENCES, ...preferences };
    } catch (error) {
      console.error('Failed to load user preferences:', error);
      return DEFAULT_PREFERENCES;
    }
  }

  // Favorite Styles Management
  static addFavoriteStyle(style: StyleTemplate): void {
    try {
      const favorites = this.getFavoriteStyles();
      const exists = favorites.some(fav => fav.id === style.id);

      if (!exists) {
        const updatedFavorites = [...favorites, style];
        localStorage.setItem(STORAGE_KEYS.FAVORITE_STYLES, JSON.stringify(updatedFavorites));
      }
    } catch (error) {
      console.error('Failed to add favorite style:', error);
    }
  }

  static removeFavoriteStyle(styleId: string): void {
    try {
      const favorites = this.getFavoriteStyles();
      const filteredFavorites = favorites.filter(style => style.id !== styleId);
      localStorage.setItem(STORAGE_KEYS.FAVORITE_STYLES, JSON.stringify(filteredFavorites));
    } catch (error) {
      console.error('Failed to remove favorite style:', error);
    }
  }

  static getFavoriteStyles(): StyleTemplate[] {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.FAVORITE_STYLES);
      if (!stored) return [];

      return JSON.parse(stored);
    } catch (error) {
      console.error('Failed to load favorite styles:', error);
      return [];
    }
  }

  static isFavoriteStyle(styleId: string): boolean {
    const favorites = this.getFavoriteStyles();
    return favorites.some(style => style.id === styleId);
  }

  // Utility methods
  static exportData(): string {
    try {
      const data = {
        generatedImages: this.getGeneratedImages(),
        userPreferences: this.getUserPreferences(),
        favoriteStyles: this.getFavoriteStyles(),
        exportDate: new Date().toISOString(),
      };
      return JSON.stringify(data, null, 2);
    } catch (error) {
      console.error('Failed to export data:', error);
      return '';
    }
  }

  static importData(jsonData: string): boolean {
    try {
      const data = JSON.parse(jsonData);

      if (data.generatedImages) {
        // Convert date strings back to Date objects before storing
        const processedImages = data.generatedImages.map((img: any) => ({
          ...img,
          createdAt: new Date(img.createdAt)
        }));
        localStorage.setItem(STORAGE_KEYS.GENERATED_IMAGES, JSON.stringify(processedImages));
      }
      if (data.userPreferences) {
        localStorage.setItem(STORAGE_KEYS.USER_PREFERENCES, JSON.stringify(data.userPreferences));
      }
      if (data.favoriteStyles) {
        localStorage.setItem(STORAGE_KEYS.FAVORITE_STYLES, JSON.stringify(data.favoriteStyles));
      }

      return true;
    } catch (error) {
      console.error('Failed to import data:', error);
      return false;
    }
  }

  static clearAllData(): void {
    try {
      Object.values(STORAGE_KEYS).forEach(key => {
        localStorage.removeItem(key);
      });
    } catch (error) {
      console.error('Failed to clear all data:', error);
    }
  }

  static getStorageUsage(): { used: number; available: number } {
    try {
      let used = 0;
      Object.values(STORAGE_KEYS).forEach(key => {
        const item = localStorage.getItem(key);
        if (item) {
          used += item.length * 2; // Approximate bytes (UTF-16)
        }
      });

      // Estimate available space (5MB is typical localStorage limit)
      const available = 5 * 1024 * 1024 - used;

      return { used, available };
    } catch (error) {
      console.error('Failed to calculate storage usage:', error);
      return { used: 0, available: 0 };
    }
  }
}
