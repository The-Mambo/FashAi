import React, { useState } from 'react';
import { Plus, X, Upload, Shirt, User, Type } from 'lucide-react';
import { ClothingItem, ClothingType } from '../types';

interface MultiClothingUploadProps {
  clothingItems: ClothingItem[];
  onClothingAdd: (item: ClothingItem) => void;
  onClothingRemove: (id: string) => void;
  onClothingReorder: (items: ClothingItem[]) => void;
  maxItems?: number;
}

const clothingTypeIcons: Record<ClothingType, React.ReactNode> = {
  shirt: <Shirt className="w-4 h-4" />,
  pants: <User className="w-4 h-4" />,
  dress: <User className="w-4 h-4" />,
  shoes: <Type className="w-4 h-4" />,
  jacket: <Shirt className="w-4 h-4" />,
  accessory: <Plus className="w-4 h-4" />,
  other: <Upload className="w-4 h-4" />
};

const clothingTypeLabels: Record<ClothingType, string> = {
  shirt: 'Shirt/Top',
  pants: 'Pants/Bottom',
  dress: 'Dress',
  shoes: 'Shoes',
  jacket: 'Jacket/Outerwear',
  accessory: 'Accessory',
  other: 'Other'
};

export function MultiClothingUpload({
  clothingItems,
  onClothingAdd,
  onClothingRemove,
  onClothingReorder,
  maxItems = 5
}: MultiClothingUploadProps) {
  const [draggedItem, setDraggedItem] = useState<string | null>(null);

  const handleFileUpload = async (file: File, type: ClothingType) => {
    try {
      // Create preview URL
      const preview = URL.createObjectURL(file);
      
      // Basic clothing analysis (to be enhanced)
      const analysis = {
        type,
        colors: ['unknown'],
        style: 'unknown',
        material: 'unknown',
        description: `${type} item`,
        confidence: 0.8
      };

      const newItem: ClothingItem = {
        id: Date.now().toString(),
        file,
        preview,
        type,
        priority: clothingItems.length + 1,
        analysis
      };

      onClothingAdd(newItem);
    } catch (error) {
      console.error('Failed to upload clothing item:', error);
    }
  };

  const handleDragStart = (e: React.DragEvent, itemId: string) => {
    setDraggedItem(itemId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    if (!draggedItem || draggedItem === targetId) return;

    const draggedIndex = clothingItems.findIndex(item => item.id === draggedItem);
    const targetIndex = clothingItems.findIndex(item => item.id === targetId);

    if (draggedIndex === -1 || targetIndex === -1) return;

    const newItems = [...clothingItems];
    const [draggedElement] = newItems.splice(draggedIndex, 1);
    newItems.splice(targetIndex, 0, draggedElement);

    // Update priorities
    const updatedItems = newItems.map((item, index) => ({
      ...item,
      priority: index + 1
    }));

    onClothingReorder(updatedItems);
    setDraggedItem(null);
  };

  const canAddMore = clothingItems.length < maxItems;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-white mb-2">Clothing Items</h3>
          <p className="text-slate-400 text-sm">
            Upload {maxItems} clothing items to create your outfit ({clothingItems.length}/{maxItems})
          </p>
        </div>
      </div>

      {/* Existing clothing items */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {clothingItems.map((item, index) => (
          <div
            key={item.id}
            draggable
            onDragStart={(e) => handleDragStart(e, item.id)}
            onDragOver={handleDragOver}
            onDrop={(e) => handleDrop(e, item.id)}
            className="relative group bg-slate-800 rounded-xl border border-slate-700 overflow-hidden hover:border-purple-500/50 transition-all duration-300 cursor-move"
          >
            {/* Priority indicator */}
            <div className="absolute top-2 left-2 z-10 bg-purple-500 text-white text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center">
              {index + 1}
            </div>

            {/* Remove button */}
            <button
              onClick={() => onClothingRemove(item.id)}
              className="absolute top-2 right-2 z-10 bg-red-500 hover:bg-red-600 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <X className="w-3 h-3" />
            </button>

            {/* Image */}
            <div className="aspect-square overflow-hidden">
              <img
                src={item.preview}
                alt={`Clothing item ${index + 1}`}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
            </div>

            {/* Item info */}
            <div className="p-3">
              <div className="flex items-center space-x-2 mb-2">
                {clothingTypeIcons[item.type]}
                <span className="text-sm font-medium text-white">
                  {clothingTypeLabels[item.type]}
                </span>
              </div>
              {item.analysis && (
                <p className="text-xs text-slate-400">{item.analysis.description}</p>
              )}
            </div>
          </div>
        ))}

        {/* Add new item slots */}
        {Array.from({ length: Math.max(0, maxItems - clothingItems.length) }, (_, index) => (
          <ClothingSlot
            key={`slot-${index}`}
            onUpload={handleFileUpload}
            disabled={!canAddMore}
          />
        ))}
      </div>

      {/* Instructions */}
      <div className="bg-slate-800/50 rounded-lg p-4 border border-slate-700">
        <h4 className="text-sm font-medium text-white mb-2">💡 Tips for best results:</h4>
        <ul className="text-xs text-slate-400 space-y-1">
          <li>• Upload clear, well-lit photos of clothing items</li>
          <li>• Use flat lay or modeling photos for best recognition</li>
          <li>• Drag items to reorder priority (1 = applied first)</li>
          <li>• Mix different types: shirt + pants + shoes works great</li>
        </ul>
      </div>
    </div>
  );
}

// Individual clothing slot component
interface ClothingSlotProps {
  onUpload: (file: File, type: ClothingType) => void;
  disabled?: boolean;
}

function ClothingSlot({ onUpload, disabled }: ClothingSlotProps) {
  const [selectedType, setSelectedType] = useState<ClothingType>('shirt');
  const [isDragOver, setIsDragOver] = useState(false);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onUpload(file, selectedType);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      onUpload(files[0], selectedType);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  if (disabled) {
    return (
      <div className="aspect-square border-2 border-dashed border-slate-700 rounded-xl flex items-center justify-center bg-slate-800/50">
        <div className="text-center">
          <Upload className="w-8 h-8 text-slate-600 mx-auto mb-2" />
          <p className="text-slate-600 text-sm">Maximum items reached</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`aspect-square border-2 border-dashed rounded-xl transition-all duration-300 ${
        isDragOver
          ? 'border-purple-500 bg-purple-500/10'
          : 'border-slate-600 hover:border-purple-500/50 bg-slate-800/50 hover:bg-slate-800'
      }`}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
    >
      <div className="h-full flex flex-col items-center justify-center p-4 space-y-3">
        {/* Clothing type selector */}
        <select
          value={selectedType}
          onChange={(e) => setSelectedType(e.target.value as ClothingType)}
          className="bg-slate-700 text-white text-xs rounded px-2 py-1 border border-slate-600 focus:border-purple-500 focus:outline-none"
        >
          {Object.entries(clothingTypeLabels).map(([type, label]) => (
            <option key={type} value={type}>
              {label}
            </option>
          ))}
        </select>

        {/* Upload icon */}
        <Upload className="w-8 h-8 text-slate-400" />

        {/* Upload instructions */}
        <div className="text-center">
          <p className="text-slate-400 text-sm">Drop clothing photo</p>
          <p className="text-slate-500 text-xs">or click to browse</p>
        </div>

        {/* Hidden file input */}
        <input
          type="file"
          accept="image/*"
          onChange={handleFileSelect}
          className="absolute inset-0 opacity-0 cursor-pointer"
        />
      </div>
    </div>
  );
}
