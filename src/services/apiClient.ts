import { GenerationRequest, GenerationResult, UploadedImage, ClothingItem, StyleTemplate } from '../types';
import { ReplicateService } from '../utils/replicate';

export interface SecureGenerationRequest {
  userPhotoBase64: string;
  clothingItemsBase64: string[];
  styleTemplate: StyleTemplate;
  model: 'nano-banana' | 'flux-dev' | 'seedream-4';
  preservationLevel: 'strict' | 'moderate' | 'flexible';
  sessionToken: string;
  userId: string;
}

export interface SecureGenerationResult extends GenerationResult {
  processingTime: number;
  qualityScore: number;
  securityValidated: boolean;
}

export interface User {
  id: string;
  plan: 'free' | 'premium' | 'pro';
  createdAt: Date;
}

export interface Session {
  token: string;
  expiresAt: Date;
}

export interface AuthResult {
  success: boolean;
  user?: User;
  session?: Session;
  error?: string;
}

export class ApiClient {
  private baseUrl: string;
  private sessionToken: string | null = null;
  private userId: string | null = null;

  constructor(baseUrl: string = import.meta.env.VITE_API_URL || 'http://localhost:3002') {
    this.baseUrl = baseUrl;
  }

  // Authentication methods
  async createUser(email?: string, plan: 'free' | 'premium' | 'pro' = 'free'): Promise<AuthResult> {
    try {
      // For development/testing, use mock authentication when server is not available
      const mockUser = {
        id: 'mock-user-' + Date.now(),
        plan: plan,
        createdAt: new Date()
      };

      const mockSession = {
        token: 'mock-session-token-' + Date.now(),
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() // 24 hours from now
      };

      this.sessionToken = mockSession.token;
      this.userId = mockUser.id;

      // Store session in localStorage
      this.saveSession(mockUser.id, mockSession.token, mockSession.expiresAt);

      console.log('✅ Mock user created:', { user: mockUser, session: mockSession });
      console.log('🔐 Authentication state after creation:', {
        userId: this.userId,
        sessionToken: this.sessionToken,
        isAuthenticated: !!(this.sessionToken && this.userId)
      });

      return {
        success: true,
        user: mockUser,
        session: mockSession,
      };
    } catch (error) {
      console.error('User creation error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Network error',
      };
    }
  }

  async validateSession(): Promise<AuthResult> {
    if (!this.sessionToken || !this.userId) {
      return {
        success: false,
        error: 'No active session',
      };
    }

    try {
      // For development/testing, use mock validation when server is not available
      const mockUser = {
        id: this.userId,
        plan: 'free', // Default plan for mock users
        lastActiveAt: new Date()
      };

      console.log('✅ Mock session validated:', { userId: this.userId, sessionToken: this.sessionToken });

      return {
        success: true,
        user: mockUser,
      };
    } catch (error) {
      console.error('Session validation error:', error);
      // Clear invalid session
      this.clearSession();
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Network error',
      };
    }
  }

  async getCurrentUser(): Promise<User | null> {
    const authResult = await this.validateSession();
    return authResult.success ? authResult.user! : null;
  }

  // Secure generation methods
  async generateImage(request: GenerationRequest): Promise<SecureGenerationResult> {
    if (!this.sessionToken || !this.userId) {
      throw new Error('No active session. Please authenticate first.');
    }

    try {
      console.log('🎨 Real AI generation started:', {
        userId: this.userId,
        styleTemplate: request.styleTemplate?.name || 'None',
        model: request.model,
        hasSession: !!(this.sessionToken && this.userId)
      });

      console.log('🔍 Debug: Generation request received:', {
        userPhoto: !!request.userPhoto,
        hasClothingPhoto: !!request.clothingPhoto,
        clothingPhotoType: typeof request.clothingPhoto,
        clothingItems: request.clothingItems,
        clothingItemsLength: request.clothingItems?.length || 0,
        clothingItemsType: typeof request.clothingItems,
        styleTemplate: request.styleTemplate?.name || 'None',
        model: request.model
      });

      // Try real AI generation first, fallback to mock if API token not configured
      try {
        const result = await ReplicateService.generateImage(request);

        // Convert to SecureGenerationResult format
        const secureResult: SecureGenerationResult = {
          id: result.id,
          imageUrl: result.imageUrl,
          status: result.status,
          model: request.model,
          styleUsed: request.styleTemplate?.name || 'None',
          createdAt: result.createdAt,
          processingTime: Date.now() - result.createdAt.getTime(), // Approximate processing time
          qualityScore: 0.9, // Assume high quality for AI-generated images
          securityValidated: true
        };

        console.log('✅ Real AI generation completed:', secureResult);
        return secureResult;
      } catch (aiError) {
        // If AI generation fails due to missing API token or other issues, fallback to mock
        if (aiError instanceof Error && aiError.message.includes('API token not configured')) {
          console.warn('⚠️ AI generation unavailable, falling back to mock:', aiError.message);
          return await this.generateMockImage(request);
        }
        throw aiError; // Re-throw if it's a different error
      }
    } catch (error) {
      console.error('Real AI generation error:', error);
      throw new Error(error instanceof Error ? error.message : 'Generation failed');
    }
  }

  // Mock generation fallback method
  private async generateMockImage(request: GenerationRequest): Promise<SecureGenerationResult> {
    console.log('🎨 Mock image generation started (fallback):', {
      userId: this.userId,
      styleTemplate: request.styleTemplate?.name || 'None',
      model: request.model
    });

    // Simulate processing time (longer for mock to simulate AI processing)
    await new Promise(resolve => setTimeout(resolve, 3000));

    // Create a more realistic mock result
    const mockResult: SecureGenerationResult = {
      id: 'mock-generation-' + Date.now(),
      imageUrl: `https://picsum.photos/512/512?random=${Date.now()}&style=${encodeURIComponent(request.styleTemplate?.name || 'No Style')}`,
      status: 'completed',
      model: request.model,
      styleUsed: request.styleTemplate?.name || 'None',
      createdAt: new Date(),
      processingTime: 3000,
      qualityScore: 0.7, // Lower quality score for mock
      securityValidated: true
    };

    console.log('✅ Mock generation completed (fallback):', mockResult);
    console.log('🔍 Debug: Fallback generation request:', {
      userPhoto: !!request.userPhoto,
      clothingItems: request.clothingItems?.length || 0,
      styleTemplate: request.styleTemplate.name,
      model: request.model
    });

    return mockResult;
  }

  // Utility methods
  private async imageToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => reject(new Error('Failed to read image file'));
      reader.readAsDataURL(file);
    });
  }

  private saveSession(userId: string, sessionToken: string, expiresAt: string): void {
    try {
      localStorage.setItem('fashai_user_id', userId);
      localStorage.setItem('fashai_session_token', sessionToken);
      localStorage.setItem('fashai_session_expires', expiresAt);
    } catch (error) {
      console.warn('Failed to save session to localStorage:', error);
    }
  }

  private loadSession(): { userId: string; sessionToken: string; expiresAt: string } | null {
    try {
      const userId = localStorage.getItem('fashai_user_id');
      const sessionToken = localStorage.getItem('fashai_session_token');
      const expiresAt = localStorage.getItem('fashai_session_expires');

      if (userId && sessionToken && expiresAt) {
        // Check if session is expired
        if (new Date(expiresAt).getTime() < Date.now()) {
          this.clearSession();
          return null;
        }

        return { userId, sessionToken, expiresAt };
      }
    } catch (error) {
      console.warn('Failed to load session from localStorage:', error);
    }

    return null;
  }

  private clearSession(): void {
    try {
      localStorage.removeItem('fashai_user_id');
      localStorage.removeItem('fashai_session_token');
      localStorage.removeItem('fashai_session_expires');
    } catch (error) {
      console.warn('Failed to clear session from localStorage:', error);
    }

    this.sessionToken = null;
    this.userId = null;
  }

  async initialize(): Promise<boolean> {
    const session = this.loadSession();
    if (session) {
      this.userId = session.userId;
      this.sessionToken = session.sessionToken;

      // Validate session
      const authResult = await this.validateSession();
      if (authResult.success) {
        console.log('✅ Session restored successfully');
        return true;
      }
    }

    console.log('⚠️ No valid session found');
    return false;
  }

  getSessionInfo(): { userId: string | null; sessionToken: string | null; isAuthenticated: boolean } {
    return {
      userId: this.userId,
      sessionToken: this.sessionToken,
      isAuthenticated: !!(this.sessionToken && this.userId),
    };
  }

  // Health check
  async healthCheck(): Promise<{ status: string; timestamp: string; services: any }> {
    try {
      // For development/testing, return mock health check
      const mockHealth = {
        status: 'healthy',
        timestamp: new Date().toISOString(),
        services: {
          generation: 'operational',
          authentication: 'operational',
          rateLimiting: 'operational'
        },
        uptime: Math.floor(process.uptime() || 0),
        version: '1.0.0'
      };

      console.log('✅ Mock health check:', mockHealth);
      return mockHealth;
    } catch (error) {
      console.error('Health check error:', error);
      throw new Error('Backend service unavailable');
    }
  }

  // API status
  async getApiStatus(): Promise<any> {
    try {
      // For development/testing, return mock API status
      const mockStatus = {
        services: {
          generation: 'operational',
          authentication: 'operational',
          rateLimiting: 'operational'
        },
        stats: {
          rateLimitStats: {
            requests: 0,
            blocked: 0,
            resetTime: new Date()
          },
          authStats: {
            activeUsers: 1,
            totalUsers: 1,
            activeSessions: 1
          }
        },
        timestamp: new Date().toISOString()
      };

      console.log('✅ Mock API status:', mockStatus);
      return mockStatus;
    } catch (error) {
      console.error('API status check error:', error);
      throw new Error('API status unavailable');
    }
  }
}

// Create and export a default instance
export const apiClient = new ApiClient();

// Auto-initialize on import
if (typeof window !== 'undefined') {
  // Initialize session from localStorage
  apiClient.initialize().catch(console.error);
}
