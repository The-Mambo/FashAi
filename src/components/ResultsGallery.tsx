import React, { useState } from 'react';
import { Download, Share2, Heart, RotateCcw, Trash2, X, ZoomIn } from 'lucide-react';
import { GenerationResult } from '../types';

interface ResultsGalleryProps {
  results: GenerationResult[];
  onRegeneerate?: (result: GenerationResult) => void;
  onDelete?: (result: GenerationResult) => void;
}

export function ResultsGallery({ results, onRegeneerate, onDelete }: ResultsGalleryProps) {
  const [selectedImage, setSelectedImage] = useState<GenerationResult | null>(null);

  // Debug logging
  console.log('🎨 ResultsGallery rendered with results:', results.length, results.map(r => ({
    id: r.id,
    model: r.model,
    style: r.styleUsed,
    hasImageUrl: !!r.imageUrl
  })));

  if (results.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="p-6 bg-slate-800 rounded-full w-24 h-24 mx-auto mb-4 flex items-center justify-center">
          <Heart className="h-8 w-8 text-slate-500" />
        </div>
        <h3 className="text-lg font-medium text-white mb-2">No generations yet</h3>
        <p className="text-slate-400">Upload your photos and select a style to get started!</p>
      </div>
    );
  }

  const handleDownload = async (imageUrl: string, fileName: string) => {
    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Download failed:', error);
    }
  };

  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-white">Your AI Generations</h2>
          <p className="text-slate-400 text-sm sm:text-base">{results.length} generation{results.length !== 1 ? 's' : ''} created</p>
        </div>

        {/* Mobile view toggle */}
        <div className="mt-4 sm:mt-0">
          <div className="flex items-center space-x-2 text-sm text-slate-400">
            <span>Grid View</span>
            <div className="flex bg-slate-700 rounded-lg p-1">
              <button className="px-3 py-1 bg-purple-500 text-white rounded-md text-xs">Grid</button>
              <button className="px-3 py-1 text-slate-400 rounded-md text-xs">List</button>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
        {results.map((result) => (
          <div key={result.id} className="group relative bg-slate-800 rounded-xl overflow-hidden border border-slate-700 hover:border-purple-500/50 transition-all duration-300">
            {/* Image container with proper aspect ratio */}
            <div className="relative aspect-square overflow-hidden bg-slate-900">
              <img
                src={result.imageUrl}
                alt={`Generated in ${result.styleUsed} style`}
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                loading="lazy"
              />

              {/* Mobile-friendly overlay with actions */}
              <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-between p-3">
                <div className="flex justify-end">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedImage(result);
                    }}
                    className="p-2 bg-white/20 backdrop-blur-sm rounded-full hover:bg-white/30 transition-colors"
                  >
                    <ZoomIn className="h-4 w-4 text-white" />
                  </button>
                </div>

                <div className="flex items-center justify-center space-x-2">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDownload(result.imageUrl, `fashai-${result.id}.jpg`);
                    }}
                    className="p-2 bg-white/20 backdrop-blur-sm rounded-full hover:bg-white/30 transition-colors"
                  >
                    <Download className="h-4 w-4 text-white" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      // Share functionality would go here
                    }}
                    className="p-2 bg-white/20 backdrop-blur-sm rounded-full hover:bg-white/30 transition-colors"
                  >
                    <Share2 className="h-4 w-4 text-white" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      // Favorite functionality would go here
                    }}
                    className="p-2 bg-white/20 backdrop-blur-sm rounded-full hover:bg-white/30 transition-colors"
                  >
                    <Heart className="h-4 w-4 text-white" />
                  </button>
                </div>
              </div>

              {/* Status indicator */}
              <div className={`absolute top-2 left-2 px-2 py-1 rounded-full text-xs font-medium ${
                result.status === 'completed'
                  ? 'bg-emerald-500/20 text-emerald-400'
                  : result.status === 'processing'
                  ? 'bg-amber-500/20 text-amber-400'
                  : 'bg-red-500/20 text-red-400'
              }`}>
                {result.status}
              </div>
            </div>

            {/* Result info */}
            <div className="p-3 sm:p-4">
              <div className="flex items-center justify-between mb-2 sm:mb-3">
                <div className="flex-1 min-w-0">
                  <h3 className="font-medium text-white text-sm sm:text-base truncate">{result.styleUsed}</h3>
                  <p className="text-xs sm:text-sm text-slate-400 capitalize truncate">{result.model.replace('-', ' ')}</p>
                </div>
                <div className="text-xs text-slate-500 ml-2 flex-shrink-0">
                  {result.createdAt.toLocaleDateString()}
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <div className={`px-2 py-1 rounded-full text-xs font-medium ${
                    result.status === 'completed'
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : result.status === 'processing'
                      ? 'bg-amber-500/20 text-amber-400'
                      : 'bg-red-500/20 text-red-400'
                  }`}>
                    {result.status}
                  </div>

                  {/* Quality indicator */}
                  <div className="px-2 py-1 bg-slate-700 rounded-full text-xs font-medium text-slate-300">
                    HD
                  </div>
                </div>

                <div className="flex items-center space-x-1">
                  {onRegeneerate && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onRegeneerate(result);
                      }}
                      className="p-1.5 text-slate-400 hover:text-white transition-colors"
                      title="Regenerate"
                    >
                      <RotateCcw className="h-4 w-4" />
                    </button>
                  )}
                  {onDelete && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDelete(result);
                      }}
                      className="p-1.5 text-slate-400 hover:text-red-400 transition-colors"
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Full-size image modal */}
      {selectedImage && (
        <div className="fixed inset-0 z-50 bg-black bg-opacity-90 flex items-center justify-center p-4">
          <div className="relative max-w-7xl max-h-full w-full h-full flex items-center justify-center">
            {/* Close button */}
            <button
              onClick={() => setSelectedImage(null)}
              className="absolute top-4 right-4 z-10 p-2 bg-black/50 text-white rounded-full hover:bg-black/70 transition-colors"
            >
              <X className="h-6 w-6" />
            </button>

            {/* Image */}
            <img
              src={selectedImage.imageUrl}
              alt={`Generated in ${selectedImage.styleUsed} style`}
              className="max-w-full max-h-full object-contain"
            />

            {/* Image info overlay */}
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-6">
              <div className="text-white">
                <h3 className="text-xl font-bold mb-2">{selectedImage.styleUsed}</h3>
                <div className="flex items-center space-x-4 text-sm">
                  <span>Model: {selectedImage.model}</span>
                  <span>Created: {selectedImage.createdAt.toLocaleDateString()}</span>
                  <span>Status: {selectedImage.status}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}