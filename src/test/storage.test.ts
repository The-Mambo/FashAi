import { describe, it, expect, beforeEach, vi } from 'vitest';
import { LocalStorage } from '../utils/storage';
import { GenerationResult } from '../types';

// Mock localStorage
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
};

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
});

describe('LocalStorage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Generated Images', () => {
    it('should save and retrieve generated images', () => {
      const mockImage: GenerationResult = {
        id: 'test-id',
        imageUrl: 'https://example.com/image.jpg',
        status: 'completed',
        model: 'flux-kontext',
        styleUsed: 'Test Style',
        createdAt: new Date(),
      };

      localStorageMock.getItem.mockReturnValue(null);
      localStorageMock.setItem.mockImplementation(() => {});

      LocalStorage.saveGeneratedImage(mockImage);

      expect(localStorageMock.setItem).toHaveBeenCalledWith(
        'fashai_generated_images',
        expect.stringContaining(mockImage.id)
      );
    });

    it('should return empty array when no images are stored', () => {
      localStorageMock.getItem.mockReturnValue(null);

      const images = LocalStorage.getGeneratedImages();

      expect(images).toEqual([]);
    });

    it('should delete generated image', () => {
      const mockImage: GenerationResult = {
        id: 'test-id',
        imageUrl: 'https://example.com/image.jpg',
        status: 'completed',
        model: 'flux-kontext',
        styleUsed: 'Test Style',
        createdAt: new Date(),
      };

      localStorageMock.getItem.mockReturnValue(JSON.stringify([mockImage]));
      localStorageMock.setItem.mockImplementation(() => {});

      LocalStorage.deleteGeneratedImage(mockImage.id);

      expect(localStorageMock.setItem).toHaveBeenCalledWith(
        'fashai_generated_images',
        '[]'
      );
    });
  });

  describe('User Preferences', () => {
    it('should return default preferences when none are stored', () => {
      localStorageMock.getItem.mockReturnValue(null);

      const preferences = LocalStorage.getUserPreferences();

      expect(preferences).toEqual({
        theme: 'dark',
        defaultModel: 'flux-kontext',
        autoSave: true,
        maxSavedImages: 50,
      });
    });

    it('should save and retrieve user preferences', () => {
      const customPreferences = {
        theme: 'light' as const,
        defaultModel: 'nano-banana' as const,
        autoSave: false,
        maxSavedImages: 25,
      };

      localStorageMock.getItem.mockReturnValue(JSON.stringify(customPreferences));
      localStorageMock.setItem.mockImplementation(() => {});

      LocalStorage.saveUserPreferences({ theme: 'light' });

      const preferences = LocalStorage.getUserPreferences();

      expect(preferences.theme).toBe('light');
    });
  });

  describe('Error Handling', () => {
    it('should handle corrupted localStorage data gracefully', () => {
      localStorageMock.getItem.mockReturnValue('invalid json');

      const images = LocalStorage.getGeneratedImages();
      const preferences = LocalStorage.getUserPreferences();

      expect(images).toEqual([]);
      expect(preferences).toBeDefined();
    });

    it('should handle localStorage errors gracefully', () => {
      localStorageMock.setItem.mockImplementation(() => {
        throw new Error('Storage quota exceeded');
      });

      // Should not throw
      expect(() => LocalStorage.saveGeneratedImage({} as GenerationResult)).not.toThrow();
    });
  });
});
