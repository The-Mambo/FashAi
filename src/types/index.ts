export interface StyleTemplate {
  id: string;
  name: string;
  category: 'luxury' | 'streetwear' | 'professional' | 'casual' | 'formal' | 'seasonal' | 'cultural' | 'creative' | 'lifestyle';
  description: string;
  thumbnail: string;
  prompt: string; // Background/setting description
  backgroundImageUrl?: string; // Pre-generated background image
  tags: string[];
  premium?: boolean;
}

export interface UploadedImage {
  id: string;
  file: File;
  preview: string;
  type: 'user' | 'clothing';
}

// Enhanced clothing item with analysis and categorization
export interface ClothingItem {
  id: string;
  file: File;
  preview: string;
  type: 'shirt' | 'pants' | 'dress' | 'shoes' | 'jacket' | 'accessory' | 'other';
  priority: number; // Application order (1 = first)
  analysis?: ClothingAnalysis;
}

// Clothing analysis for better prompting
export interface ClothingAnalysis {
  type: ClothingType;
  colors: string[];
  style: string;
  material: string;
  description: string;
  confidence: number;
}

export type ClothingType = 'shirt' | 'pants' | 'dress' | 'shoes' | 'jacket' | 'accessory' | 'other';

// Enhanced generation request supporting multiple clothing items
export interface GenerationRequest {
  userPhoto: UploadedImage;
  clothingPhoto?: UploadedImage; // Legacy support
  clothingItems?: ClothingItem[]; // New multi-clothing support
  styleTemplate: StyleTemplate;
  model: 'nano-banana' | 'flux-dev' | 'seedream-4';
  enhancementModel?: 'nano-banana' | 'seedream-4'; // Secondary model for enhancement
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