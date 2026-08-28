// Shared types between frontend and backend
export interface StyleTemplate {
  id: string;
  name: string;
  category: 'luxury' | 'streetwear' | 'professional' | 'casual' | 'formal' | 'seasonal' | 'cultural' | 'creative' | 'lifestyle';
  description: string;
  thumbnail: string;
  prompt: string;
  backgroundImageUrl?: string;
  tags: string[];
  premium?: boolean;
}

export interface UploadedImage {
  id: string;
  file: File;
  preview: string;
  type: 'user' | 'clothing';
}

export interface ClothingItem {
  id: string;
  file: File;
  preview: string;
  type: 'shirt' | 'pants' | 'dress' | 'shoes' | 'jacket' | 'accessory' | 'other';
  priority: number;
  analysis?: ClothingAnalysis;
}

export interface ClothingAnalysis {
  type: ClothingType;
  colors: string[];
  style: string;
  material: string;
  description: string;
  confidence: number;
}

export type ClothingType = 'shirt' | 'pants' | 'dress' | 'shoes' | 'jacket' | 'accessory' | 'other';

export interface GenerationRequest {
  userPhoto: UploadedImage;
  clothingPhoto?: UploadedImage;
  clothingItems?: ClothingItem[];
  styleTemplate: StyleTemplate;
  model: 'nano-banana' | 'flux-dev' | 'seedream-4';
  enhancementModel?: 'nano-banana' | 'seedream-4';
  preservationLevel?: 'strict' | 'moderate' | 'flexible';
}

export interface GenerationResult {
  id: string;
  imageUrl: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  model: string;
  styleUsed: string;
  createdAt: Date;
}

// Additional backend-specific interfaces
export interface User {
  id: string;
  email?: string;
  plan: 'free' | 'premium' | 'pro';
  createdAt: Date;
  lastActiveAt: Date;
  isActive: boolean;
}

export interface CacheEntry {
  key: string;
  data: any;
  createdAt: Date;
  expiresAt: Date;
  accessCount: number;
  lastAccessed: Date;
  size: number;
  tags: string[];
  metadata: Record<string, any>;
}

export interface Session {
  id: string;
  userId: string;
  token: string;
  createdAt: Date;
  expiresAt: Date;
  ipAddress?: string;
  userAgent?: string;
}

export interface ProcessedImage {
  data: string;
  originalSize: number;
  processedSize: number;
  format: string;
  width: number;
  height: number;
  compressionRatio: number;
}

export interface RateLimitConfig {
  maxRequests: number;
  windowMs: number;
  blockDurationMs: number;
}

export interface RateLimitStatus {
  allowed: boolean;
  remainingRequests: number;
  resetTime: Date;
  blockedUntil?: Date;
}

export interface AuthResult {
  success: boolean;
  user?: User;
  session?: Session;
  error?: string;
}
