import React, { useState } from 'react';
import { Wand2, Settings, Loader2 } from 'lucide-react';
import { GenerationRequest, UploadedImage, StyleTemplate, ClothingItem } from '../types';

interface GenerationPanelProps {
  userPhoto?: UploadedImage;
  clothingPhoto?: UploadedImage; // Legacy support
  clothingItems?: ClothingItem[]; // New multi-clothing
  selectedStyle?: StyleTemplate;
  onGenerate: (request: GenerationRequest) => void;
  isGenerating: boolean;
}

export function GenerationPanel({ 
  userPhoto, 
  clothingPhoto, 
  clothingItems = [],
  selectedStyle, 
  onGenerate, 
  isGenerating 
}: GenerationPanelProps) {
  const [selectedModel, setSelectedModel] = useState<'nano-banana' | 'flux-dev' | 'seedream-4'>('nano-banana');
  const [enhancementModel, setEnhancementModel] = useState<'nano-banana' | 'seedream-4' | undefined>(undefined);
  const [preservationLevel, setPreservationLevel] = useState<'strict' | 'moderate' | 'flexible'>('strict');
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Support both legacy single clothing and new multi-clothing
  const hasClothing = clothingPhoto || clothingItems.length > 0;
  const canGenerate = userPhoto && hasClothing; // Style is now optional

  const handleGenerate = () => {
    if (!canGenerate) return;
    
    onGenerate({
      userPhoto: userPhoto!,
      clothingPhoto, // Legacy support
      clothingItems: clothingItems, // Always pass the array (can be empty)
      styleTemplate: selectedStyle, // Optional - can be undefined
      model: selectedModel,
      enhancementModel,
      preservationLevel
    });
  };

  return (
    <div className="bg-slate-800 rounded-xl p-4 sm:p-6 border border-slate-700">
      <div className="flex items-center justify-between mb-4 sm:mb-6">
        <h3 className="text-base sm:text-lg font-semibold text-white">Generate Your Look</h3>
        <button
          onClick={() => setShowAdvanced(!showAdvanced)}
          className="flex items-center space-x-1 sm:space-x-2 text-slate-400 hover:text-white transition-colors"
        >
          <Settings className="h-4 w-4" />
          <span className="text-xs sm:text-sm">Advanced</span>
        </button>
      </div>

      {showAdvanced && (
        <div className="mb-4 sm:mb-6 p-3 sm:p-4 bg-slate-900 rounded-lg border border-slate-700 space-y-3 sm:space-y-4">

          {/* Primary Model Selection */}
          <div>
            <h4 className="text-xs sm:text-sm font-medium text-white mb-2 sm:mb-3">Primary AI Model</h4>
            <div className="space-y-2 sm:space-y-3">
              <label className="flex items-start space-x-2 sm:space-x-3 cursor-pointer">
                <input
                  type="radio"
                  name="model"
                  value="nano-banana"
                  checked={selectedModel === 'nano-banana'}
                  onChange={(e) => setSelectedModel(e.target.value as any)}
                  className="mt-1"
                />
                <div className="flex-1 min-w-0">
                  <div className="text-white font-medium text-sm">Google Nano-Banana ⭐</div>
                  <div className="text-slate-400 text-xs">Advanced image editing with person preservation</div>
                </div>
              </label>
              <label className="flex items-start space-x-2 sm:space-x-3 cursor-pointer">
                <input
                  type="radio"
                  name="model"
                  value="seedream-4"
                  checked={selectedModel === 'seedream-4'}
                  onChange={(e) => setSelectedModel(e.target.value as any)}
                  className="mt-1"
                />
                <div className="flex-1 min-w-0">
                  <div className="text-white font-medium text-sm">ByteDance Seedream-4 ✨</div>
                  <div className="text-slate-400 text-xs">High-quality fashion image generation</div>
                </div>
              </label>
              <label className="flex items-start space-x-2 sm:space-x-3 cursor-pointer">
                <input
                  type="radio"
                  name="model"
                  value="flux-dev"
                  checked={selectedModel === 'flux-dev'}
                  onChange={(e) => setSelectedModel(e.target.value as any)}
                  className="mt-1"
                />
                <div className="flex-1 min-w-0">
                  <div className="text-white font-medium text-sm">Flux Dev</div>
                  <div className="text-slate-400 text-xs">Fast generation fallback</div>
                </div>
              </label>
            </div>
          </div>

          {/* Enhancement Model */}
          <div>
            <h4 className="text-xs sm:text-sm font-medium text-white mb-2">Enhancement Model (Optional)</h4>
            <select
              value={enhancementModel || ''}
              onChange={(e) => setEnhancementModel(e.target.value || undefined as any)}
              className="w-full bg-slate-700 text-white text-xs sm:text-sm rounded px-3 py-2 border border-slate-600 focus:border-purple-500 focus:outline-none"
            >
              <option value="">No enhancement</option>
              <option value="nano-banana">Google Nano-Banana</option>
              <option value="seedream-4">ByteDance Seedream-4</option>
            </select>
            <p className="text-slate-400 text-xs mt-1">Secondary model to enhance results if quality is low</p>
          </div>

          {/* Person Preservation Level */}
          <div>
            <h4 className="text-xs sm:text-sm font-medium text-white mb-2">Person Preservation</h4>
            <select
              value={preservationLevel}
              onChange={(e) => setPreservationLevel(e.target.value as any)}
              className="w-full bg-slate-700 text-white text-xs sm:text-sm rounded px-3 py-2 border border-slate-600 focus:border-purple-500 focus:outline-none"
            >
              <option value="strict">Strict - Preserve exact appearance</option>
              <option value="moderate">Moderate - Allow minor changes</option>
              <option value="flexible">Flexible - Allow style adaptation</option>
            </select>
            <p className="text-slate-400 text-xs mt-1">How strictly to preserve the original person's appearance</p>
          </div>

        </div>
      )}

      <div className="space-y-3 sm:space-y-4 mb-4 sm:mb-6">
        <div className="flex items-center space-x-2">
          <div className={`w-2 h-2 sm:w-3 sm:h-3 rounded-full ${userPhoto ? 'bg-emerald-500' : 'bg-slate-600'}`} />
          <span className={`text-xs sm:text-sm ${userPhoto ? 'text-emerald-400' : 'text-slate-400'}`}>
            Your Photo {userPhoto ? '✓' : ''}
          </span>
        </div>

        <div className="flex items-center space-x-2">
          <div className={`w-2 h-2 sm:w-3 sm:h-3 rounded-full ${hasClothing ? 'bg-emerald-500' : 'bg-slate-600'}`} />
          <span className={`text-xs sm:text-sm ${hasClothing ? 'text-emerald-400' : 'text-slate-400'}`}>
            Clothing Items {hasClothing ? '✓' : ''}
            {clothingItems.length > 0 && ` (${clothingItems.length} items)`}
          </span>
        </div>

        <div className="flex items-center space-x-2">
          <div className={`w-2 h-2 sm:w-3 sm:h-3 rounded-full ${selectedStyle ? 'bg-emerald-500' : 'bg-blue-500'}`} />
          <span className={`text-xs sm:text-sm ${selectedStyle ? 'text-emerald-400' : 'text-blue-400'}`}>
            Style Template {selectedStyle ? `(${selectedStyle.name})` : '(Optional - None)'}
          </span>
        </div>
      </div>

      <button
        onClick={handleGenerate}
        disabled={!canGenerate || isGenerating}
        className={`w-full py-3 px-4 sm:px-6 rounded-xl font-semibold transition-all ${
          canGenerate && !isGenerating
            ? 'bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white shadow-lg'
            : 'bg-slate-700 text-slate-400 cursor-not-allowed'
        }`}
      >
        {isGenerating ? (
          <div className="flex items-center justify-center space-x-2">
            <Loader2 className="h-4 w-4 sm:h-5 sm:w-5 animate-spin" />
            <span className="text-sm sm:text-base">Generating...</span>
          </div>
        ) : (
          <div className="flex items-center justify-center space-x-2">
            <Wand2 className="h-4 w-4 sm:h-5 sm:w-5" />
            <span className="text-sm sm:text-base">Generate Look</span>
          </div>
        )}
      </button>

      {selectedStyle?.premium && (
        <p className="text-xs text-amber-400 mt-2 text-center">
          Premium style - 3 credits per generation
        </p>
      )}
    </div>
  );
}