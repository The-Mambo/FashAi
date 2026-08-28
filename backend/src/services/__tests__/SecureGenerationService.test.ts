import { SecureGenerationService } from '../SecureGenerationService';
import { AuthService } from '../AuthService';
import { RateLimiter } from '../RateLimiter';
import { CacheService } from '../CacheService';
import { MemoryManager } from '../MemoryManager';
import { CompositingEngine } from '../CompositingEngine';
import { SmartModelService } from '../SmartModelService';

// Mock all dependencies
jest.mock('../AuthService');
jest.mock('../RateLimiter');
jest.mock('../CacheService');
jest.mock('../MemoryManager');
jest.mock('../CompositingEngine');
jest.mock('../SmartModelService');

// Mock Replicate
jest.mock('replicate', () => {
  return jest.fn().mockImplementation(() => ({
    run: jest.fn().mockResolvedValue('https://example.com/generated-image.jpg')
  }));
});

describe('SecureGenerationService', () => {
  let service: SecureGenerationService;
  let mockAuthService: jest.Mocked<AuthService>;
  let mockRateLimiter: jest.Mocked<RateLimiter>;
  let mockCacheService: jest.Mocked<CacheService>;
  let mockMemoryManager: jest.Mocked<MemoryManager>;
  let mockCompositingEngine: jest.Mocked<CompositingEngine>;
  let mockSmartModelService: jest.Mocked<SmartModelService>;

  beforeEach(() => {
    // Reset all mocks
    jest.clearAllMocks();

    // Initialize service
    service = new SecureGenerationService();

    // Get mock instances
    mockAuthService = (AuthService as jest.MockedClass<typeof AuthService>).mock.instances[0] as jest.Mocked<AuthService>;
    mockRateLimiter = (RateLimiter as jest.MockedClass<typeof RateLimiter>).mock.instances[0] as jest.Mocked<RateLimiter>;
    mockCacheService = (CacheService as jest.MockedClass<typeof CacheService>).mock.instances[0] as jest.Mocked<CacheService>;
    mockMemoryManager = (MemoryManager as jest.MockedClass<typeof MemoryManager>).mock.instances[0] as jest.Mocked<MemoryManager>;
    mockCompositingEngine = (CompositingEngine as jest.MockedClass<typeof CompositingEngine>).mock.instances[0] as jest.Mocked<CompositingEngine>;
    mockSmartModelService = (SmartModelService as jest.MockedClass<typeof SmartModelService>).mock.instances[0] as jest.Mocked<SmartModelService>;

    // Setup default mock behaviors
    mockAuthService.getUserPlan = jest.fn().mockResolvedValue('free');
    mockRateLimiter.checkLimit = jest.fn().mockResolvedValue({ allowed: true, remainingRequests: 10, resetTime: new Date() });
    mockCacheService.get = jest.fn().mockResolvedValue(null);
    mockCacheService.set = jest.fn().mockResolvedValue(true);
    mockMemoryManager.getMemoryStats = jest.fn().mockReturnValue({
      current: { used: 100 * 1024 * 1024, total: 1000 * 1024 * 1024, percentage: 10, timestamp: new Date(), processId: 123 }
    });
    mockCompositingEngine.compositeImages = jest.fn().mockResolvedValue({
      success: true,
      compositedImage: {
        id: 'comp_123',
        imageUrl: 'https://example.com/composited.jpg',
        composition: { quality: { score: 0.85, issues: [] } }
      }
    });
    mockSmartModelService.selectOptimalModel = jest.fn().mockResolvedValue({
      primaryModel: 'google/nano-banana',
      fallbackModels: ['bytedance/seedream-4'],
      reasoning: 'Best for person preservation',
      expectedQuality: 0.85,
      expectedTime: 30000,
      cost: 1
    });
    mockSmartModelService.updateModelPerformance = jest.fn().mockResolvedValue(undefined);
  });

  describe('generateImage', () => {
    const mockRequest = {
      userPhotoBase64: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQ...',
      clothingItemsBase64: ['data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQ...'],
      styleTemplate: {
        id: 'paris-couture',
        name: 'Paris Couture',
        category: 'luxury' as const,
        description: 'Elegant haute couture fashion in Parisian setting',
        prompt: 'elegant Parisian street background, haute couture fashion show setting',
        tags: ['luxury', 'couture', 'elegant', 'Paris'],
        premium: true
      },
      userId: 'user_123',
      sessionToken: 'session_token_123'
    };

    it('should successfully generate an image with all security checks', async () => {
      const result = await service.generateImage(mockRequest);

      expect(result).toBeDefined();
      expect(result.id).toBeDefined();
      expect(result.imageUrl).toBeDefined();
      expect(result.status).toBe('completed');
      expect(result.securityValidated).toBe(true);
      expect(result.qualityScore).toBeGreaterThan(0);

      // Verify all service methods were called
      expect(mockAuthService.getUserPlan).toHaveBeenCalledWith(mockRequest.userId);
      expect(mockRateLimiter.checkLimit).toHaveBeenCalled();
      expect(mockMemoryManager.getMemoryStats).toHaveBeenCalled();
      expect(mockSmartModelService.selectOptimalModel).toHaveBeenCalled();
      expect(mockCompositingEngine.compositeImages).toHaveBeenCalled();
      expect(mockCacheService.set).toHaveBeenCalled();
    });

    it('should handle cached results', async () => {
      const cachedResult = {
        id: 'cached_123',
        imageUrl: 'https://example.com/cached.jpg',
        status: 'completed',
        model: 'google/nano-banana',
        styleUsed: 'Paris Couture',
        createdAt: new Date(),
        cached: true
      };

      mockCacheService.get = jest.fn().mockResolvedValue(cachedResult);

      const result = await service.generateImage(mockRequest);

      expect(result.cached).toBe(true);
      expect(result.id).toBe('cached_123');
      expect(result.imageUrl).toBe('https://example.com/cached.jpg');
    });

    it('should reject requests with invalid security validation', async () => {
      mockCacheService.get = jest.fn().mockResolvedValue(null);
      // Mock security validation to fail
      const originalValidateSecurity = service.validateSecurity;
      service.validateSecurity = jest.fn().mockResolvedValue({ valid: false, reason: 'Security validation failed' });

      await expect(service.generateImage(mockRequest)).rejects.toThrow('Security validation failed');

      // Restore original method
      service.validateSecurity = originalValidateSecurity;
    });

    it('should handle authentication failures', async () => {
      mockAuthService.getUserPlan = jest.fn().mockRejectedValue(new Error('Authentication failed'));

      await expect(service.generateImage(mockRequest)).rejects.toThrow('Authentication failed');
    });

    it('should handle rate limiting', async () => {
      mockRateLimiter.checkLimit = jest.fn().mockResolvedValue({
        allowed: false,
        remainingRequests: 0,
        resetTime: new Date(),
        blockedUntil: new Date()
      });

      await expect(service.generateImage(mockRequest)).rejects.toThrow('Rate limit exceeded');
    });

    it('should handle memory management', async () => {
      mockMemoryManager.getMemoryStats = jest.fn().mockReturnValue({
        current: { used: 900 * 1024 * 1024, total: 1000 * 1024 * 1024, percentage: 90, timestamp: new Date(), processId: 123 }
      });
      mockMemoryManager.triggerManualCleanup = jest.fn().mockResolvedValue({
        before: { percentage: 90 },
        after: { percentage: 85 },
        freed: 50 * 1024 * 1024,
        freedPercentage: 5
      });

      const result = await service.generateImage(mockRequest);

      expect(mockMemoryManager.triggerManualCleanup).toHaveBeenCalled();
      expect(result).toBeDefined();
    });

    it('should handle compositing engine failures gracefully', async () => {
      mockCompositingEngine.compositeImages = jest.fn().mockRejectedValue(new Error('Compositing failed'));

      const result = await service.generateImage(mockRequest);

      // Should still return a result even if compositing fails
      expect(result).toBeDefined();
      expect(result.imageUrl).toBeDefined();
    });
  });

  describe('security validation', () => {
    it('should validate image data integrity', async () => {
      const mockRequest = {
        userPhotoBase64: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQ...',
        clothingItemsBase64: ['data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQ...'],
        userId: 'user_123',
        sessionToken: 'session_token_123'
      };

      // @ts-ignore - accessing private method for testing
      const result = await service.validateSecurity(mockRequest);

      expect(result.valid).toBe(true);
    });

    it('should reject suspicious content patterns', async () => {
      const mockRequest = {
        userPhotoBase64: 'data:image/jpeg;base64,<script>alert("xss")</script>',
        clothingItemsBase64: ['data:image/jpeg;base64,normal_image_data'],
        userId: 'user_123',
        sessionToken: 'session_token_123'
      };

      // @ts-ignore - accessing private method for testing
      const result = await service.validateSecurity(mockRequest);

      expect(result.valid).toBe(false);
      expect(result.reason).toContain('Suspicious content detected');
    });
  });

  describe('cache management', () => {
    it('should generate consistent cache keys', () => {
      const request = {
        userPhotoBase64: 'data:image/jpeg;base64,test1',
        clothingItemsBase64: ['data:image/jpeg;base64,test2'],
        userId: 'user_123',
        sessionToken: 'session_token_123'
      };

      const processedImages = {
        userImageData: 'processed_user_image',
        clothingImagesData: ['processed_clothing_image']
      };

      // @ts-ignore - accessing private method for testing
      const cacheKey = service.generateCacheKey(request, processedImages);

      expect(cacheKey).toMatch(/^gen_[a-z0-9]+$/);
      expect(cacheKey.length).toBeGreaterThan(10);
    });

    it('should provide cache statistics', async () => {
      const stats = await service.getCacheStats();

      expect(stats).toBeDefined();
      expect(stats.stats).toHaveProperty('totalEntries');
      expect(stats.stats).toHaveProperty('totalSize');
      expect(stats.stats).toHaveProperty('hitRate');
    });
  });

  describe('memory management', () => {
    it('should provide memory statistics', () => {
      const stats = service.getMemoryStats();

      expect(stats).toBeDefined();
      expect(stats.current).toHaveProperty('percentage');
      expect(stats.current).toHaveProperty('used');
      expect(stats.current).toHaveProperty('total');
    });

    it('should provide health status', () => {
      const healthStatus = service.getMemoryHealthStatus();

      expect(healthStatus).toBeDefined();
      expect(healthStatus).toHaveProperty('status');
      expect(healthStatus).toHaveProperty('message');
      expect(healthStatus).toHaveProperty('recommendations');
    });
  });

  describe('error handling', () => {
    it('should handle Replicate API failures gracefully', async () => {
      const mockRequest = {
        userPhotoBase64: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQ...',
        clothingItemsBase64: ['data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQ...'],
        styleTemplate: {
          id: 'paris-couture',
          name: 'Paris Couture',
          category: 'luxury' as const,
          description: 'Elegant haute couture fashion in Parisian setting',
          prompt: 'elegant Parisian street background, haute couture fashion show setting',
          tags: ['luxury', 'couture', 'elegant', 'Paris'],
          premium: true
        },
        userId: 'user_123',
        sessionToken: 'session_token_123'
      };

      // Mock Replicate to throw an error
      const mockReplicate = require('replicate');
      mockReplicate.mockImplementationOnce(() => ({
        run: jest.fn().mockRejectedValue(new Error('API rate limit exceeded'))
      }));

      // Recreate service with failing Replicate
      const failingService = new SecureGenerationService();

      await expect(failingService.generateImage(mockRequest)).rejects.toThrow('API rate limit exceeded');
    });
  });
});
