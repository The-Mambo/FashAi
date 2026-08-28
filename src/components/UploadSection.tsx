import React, { useState } from 'react'
import { ImageUpload } from './ImageUpload'
import { MultiClothingUpload } from './MultiClothingUpload'
import { UploadedImage, ClothingItem } from '../types'

interface UploadSectionProps {
  userPhoto?: UploadedImage
  clothingPhoto?: UploadedImage // Legacy support
  clothingItems?: ClothingItem[] // New multi-clothing
  onUserPhotoUpload: (image: UploadedImage) => void
  onClothingPhotoUpload: (image: UploadedImage) => void
  onRemoveUserPhoto: () => void
  onRemoveClothingPhoto: () => void
  onClothingAdd?: (item: ClothingItem) => void
  onClothingRemove?: (id: string) => void
  onClothingReorder?: (items: ClothingItem[]) => void
}

export function UploadSection({
  userPhoto,
  clothingPhoto,
  clothingItems = [],
  onUserPhotoUpload,
  onClothingPhotoUpload,
  onRemoveUserPhoto,
  onRemoveClothingPhoto,
  onClothingAdd,
  onClothingRemove,
  onClothingReorder,
}: UploadSectionProps) {
  const [useMultiClothing, setUseMultiClothing] = useState(clothingItems.length > 0);
  return (
    <div>
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-white mb-2">Upload Your Images</h2>
        <p className="text-slate-400">Start by uploading a photo of yourself and the clothing item you want to try on</p>
      </div>

      {/* User photo upload */}
      <div className="mb-8">
        <h3 className="text-lg font-semibold text-white mb-4">Your Photo</h3>
        <div className="max-w-md">
          <ImageUpload
            type="user"
            onImageUpload={onUserPhotoUpload}
            uploadedImage={userPhoto}
            onRemoveImage={onRemoveUserPhoto}
          />
          <div className="mt-3 space-y-2">
            <p className="text-xs text-slate-500">Tips for best results:</p>
            <ul className="text-xs text-slate-400 space-y-1 ml-4">
              <li>• Face the camera directly</li>
              <li>• Good lighting, avoid shadows</li>
              <li>• Full body or upper body shots work best</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Clothing upload mode selector */}
      <div className="mb-6">
        <div className="flex items-center space-x-4">
          <h3 className="text-lg font-semibold text-white">Clothing Items</h3>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setUseMultiClothing(false)}
              className={`px-3 py-1 rounded-lg text-sm transition-all ${
                !useMultiClothing
                  ? 'bg-purple-500 text-white'
                  : 'bg-slate-700 text-slate-400 hover:bg-slate-600'
              }`}
            >
              Single Item
            </button>
            <button
              onClick={() => setUseMultiClothing(true)}
              className={`px-3 py-1 rounded-lg text-sm transition-all ${
                useMultiClothing
                  ? 'bg-purple-500 text-white'
                  : 'bg-slate-700 text-slate-400 hover:bg-slate-600'
              }`}
            >
              Multiple Items ✨
            </button>
          </div>
        </div>
        <p className="text-slate-400 text-sm mt-2">
          {useMultiClothing 
            ? 'Upload multiple clothing items to create complete outfits' 
            : 'Upload a single clothing item (legacy mode)'}
        </p>
      </div>

      {/* Clothing upload interface */}
      {useMultiClothing ? (
        onClothingAdd && onClothingRemove && onClothingReorder ? (
          <MultiClothingUpload
            clothingItems={clothingItems}
            onClothingAdd={onClothingAdd}
            onClothingRemove={onClothingRemove}
            onClothingReorder={onClothingReorder}
            maxItems={5}
          />
        ) : (
          <div className="text-red-400">Multi-clothing handlers not provided</div>
        )
      ) : (
        <div className="max-w-md">
          <ImageUpload
            type="clothing"
            onImageUpload={onClothingPhotoUpload}
            uploadedImage={clothingPhoto}
            onRemoveImage={onRemoveClothingPhoto}
          />
          <div className="mt-3 space-y-2">
            <p className="text-xs text-slate-500">Upload guidelines:</p>
            <ul className="text-xs text-slate-400 space-y-1 ml-4">
              <li>• Clear, well-lit clothing photos</li>
              <li>• Flat lay or modeled clothing</li>
              <li>• Avoid busy backgrounds</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  )
}
