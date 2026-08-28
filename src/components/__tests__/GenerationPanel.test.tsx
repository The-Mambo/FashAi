import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GenerationPanel } from '../GenerationPanel';
import { UploadedImage, StyleTemplate, ClothingItem } from '../../types';

// Mock the API client
jest.mock('../../services/apiClient', () => ({
  apiClient: {
    generateImage: jest.fn(),
    initialize: jest.fn().mockResolvedValue(true),
    getCurrentUser: jest.fn().mockResolvedValue({ id: 'user123', plan: 'free' })
  }
}));

describe('GenerationPanel', () => {
  const mockUserPhoto: UploadedImage = {
    id: 'user-photo-1',
    file: new File([''], 'user.jpg', { type: 'image/jpeg' }),
    preview: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQ...',
    type: 'user'
  };

  const mockClothingItem: ClothingItem = {
    id: 'clothing-1',
    file: new File([''], 'clothing.jpg', { type: 'image/jpeg' }),
    preview: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQ...',
    type: 'shirt',
    priority: 1
  };

  const mockStyleTemplate: StyleTemplate = {
    id: 'paris-couture',
    name: 'Paris Couture',
    category: 'luxury',
    description: 'Elegant haute couture fashion in Parisian setting',
    thumbnail: 'https://example.com/thumbnail.jpg',
    prompt: 'elegant Parisian street background, haute couture fashion show setting',
    tags: ['luxury', 'couture', 'elegant', 'Paris'],
    premium: true
  };

  const mockOnGenerate = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders correctly with all props', () => {
    render(
      <GenerationPanel
        userPhoto={mockUserPhoto}
        clothingItems={[mockClothingItem]}
        selectedStyle={mockStyleTemplate}
        onGenerate={mockOnGenerate}
        isGenerating={false}
      />
    );

    expect(screen.getByText('Generate Your Look')).toBeInTheDocument();
    expect(screen.getByText('Your Photo ✓')).toBeInTheDocument();
    expect(screen.getByText('Clothing Items ✓ (1 items)')).toBeInTheDocument();
    expect(screen.getByText('Style Template (Paris Couture)')).toBeInTheDocument();
    expect(screen.getByText('Generate Look')).toBeInTheDocument();
  });

  it('shows generate button as disabled when requirements not met', () => {
    render(
      <GenerationPanel
        onGenerate={mockOnGenerate}
        isGenerating={false}
      />
    );

    const generateButton = screen.getByText('Generate Look').closest('button');
    expect(generateButton).toBeDisabled();
  });

  it('shows generate button as enabled when all requirements met', () => {
    render(
      <GenerationPanel
        userPhoto={mockUserPhoto}
        clothingItems={[mockClothingItem]}
        selectedStyle={mockStyleTemplate}
        onGenerate={mockOnGenerate}
        isGenerating={false}
      />
    );

    const generateButton = screen.getByText('Generate Look').closest('button');
    expect(generateButton).not.toBeDisabled();
  });

  it('calls onGenerate when generate button is clicked', async () => {
    const user = userEvent.setup();
    const { apiClient } = require('../../services/apiClient');

    render(
      <GenerationPanel
        userPhoto={mockUserPhoto}
        clothingItems={[mockClothingItem]}
        selectedStyle={mockStyleTemplate}
        onGenerate={mockOnGenerate}
        isGenerating={false}
      />
    );

    const generateButton = screen.getByText('Generate Look');
    await user.click(generateButton);

    expect(mockOnGenerate).toHaveBeenCalledWith({
      userPhoto: mockUserPhoto,
      clothingItems: [mockClothingItem],
      styleTemplate: mockStyleTemplate,
      model: 'nano-banana',
      preservationLevel: 'strict'
    });
  });

  it('shows loading state when generating', () => {
    render(
      <GenerationPanel
        userPhoto={mockUserPhoto}
        clothingItems={[mockClothingItem]}
        selectedStyle={mockStyleTemplate}
        onGenerate={mockOnGenerate}
        isGenerating={true}
      />
    );

    expect(screen.getByText('Generating...')).toBeInTheDocument();
    expect(screen.getByText('Generate Look').closest('button')).toBeDisabled();
  });

  it('toggles advanced settings when advanced button is clicked', async () => {
    const user = userEvent.setup();

    render(
      <GenerationPanel
        userPhoto={mockUserPhoto}
        clothingItems={[mockClothingItem]}
        selectedStyle={mockStyleTemplate}
        onGenerate={mockOnGenerate}
        isGenerating={false}
      />
    );

    const advancedButton = screen.getByText('Advanced');
    await user.click(advancedButton);

    expect(screen.getByText('Primary AI Model')).toBeInTheDocument();
    expect(screen.getByText('Enhancement Model (Optional)')).toBeInTheDocument();
    expect(screen.getByText('Person Preservation')).toBeInTheDocument();
  });

  it('changes model selection in advanced settings', async () => {
    const user = userEvent.setup();

    render(
      <GenerationPanel
        userPhoto={mockUserPhoto}
        clothingItems={[mockClothingItem]}
        selectedStyle={mockStyleTemplate}
        onGenerate={mockOnGenerate}
        isGenerating={false}
      />
    );

    // Open advanced settings
    const advancedButton = screen.getByText('Advanced');
    await user.click(advancedButton);

    // Change model selection
    const seedreamRadio = screen.getByLabelText(/ByteDance Seedream-4/);
    await user.click(seedreamRadio);

    // Verify onGenerate is called with new model
    const generateButton = screen.getByText('Generate Look');
    await user.click(generateButton);

    expect(mockOnGenerate).toHaveBeenCalledWith({
      userPhoto: mockUserPhoto,
      clothingItems: [mockClothingItem],
      styleTemplate: mockStyleTemplate,
      model: 'seedream-4', // Changed from nano-banana
      preservationLevel: 'strict'
    });
  });

  it('changes preservation level in advanced settings', async () => {
    const user = userEvent.setup();

    render(
      <GenerationPanel
        userPhoto={mockUserPhoto}
        clothingItems={[mockClothingItem]}
        selectedStyle={mockStyleTemplate}
        onGenerate={mockOnGenerate}
        isGenerating={false}
      />
    );

    // Open advanced settings
    const advancedButton = screen.getByText('Advanced');
    await user.click(advancedButton);

    // Change preservation level
    const preservationSelect = screen.getByDisplayValue('Strict - Preserve exact appearance');
    await user.selectOptions(preservationSelect, 'Moderate - Allow minor changes');

    // Verify onGenerate is called with new preservation level
    const generateButton = screen.getByText('Generate Look');
    await user.click(generateButton);

    expect(mockOnGenerate).toHaveBeenCalledWith({
      userPhoto: mockUserPhoto,
      clothingItems: [mockClothingItem],
      styleTemplate: mockStyleTemplate,
      model: 'nano-banana',
      preservationLevel: 'moderate' // Changed from strict
    });
  });

  it('shows premium style indicator', () => {
    render(
      <GenerationPanel
        userPhoto={mockUserPhoto}
        clothingItems={[mockClothingItem]}
        selectedStyle={mockStyleTemplate}
        onGenerate={mockOnGenerate}
        isGenerating={false}
      />
    );

    expect(screen.getByText('Premium style - 3 credits per generation')).toBeInTheDocument();
  });

  it('handles multiple clothing items correctly', () => {
    const multipleClothingItems = [
      mockClothingItem,
      { ...mockClothingItem, id: 'clothing-2', type: 'pants' as const }
    ];

    render(
      <GenerationPanel
        userPhoto={mockUserPhoto}
        clothingItems={multipleClothingItems}
        selectedStyle={mockStyleTemplate}
        onGenerate={mockOnGenerate}
        isGenerating={false}
      />
    );

    expect(screen.getByText('Clothing Items ✓ (2 items)')).toBeInTheDocument();

    // Should call onGenerate with multiple items
    const generateButton = screen.getByText('Generate Look');
    fireEvent.click(generateButton);

    expect(mockOnGenerate).toHaveBeenCalledWith({
      userPhoto: mockUserPhoto,
      clothingItems: multipleClothingItems,
      styleTemplate: mockStyleTemplate,
      model: 'nano-banana',
      preservationLevel: 'strict'
    });
  });

  it('maintains legacy single clothing support', () => {
    render(
      <GenerationPanel
        userPhoto={mockUserPhoto}
        clothingPhoto={mockUserPhoto} // Legacy single clothing
        selectedStyle={mockStyleTemplate}
        onGenerate={mockOnGenerate}
        isGenerating={false}
      />
    );

    expect(screen.getByText('Clothing Items ✓')).toBeInTheDocument();

    // Should call onGenerate with legacy clothingPhoto
    const generateButton = screen.getByText('Generate Look');
    fireEvent.click(generateButton);

    expect(mockOnGenerate).toHaveBeenCalledWith({
      userPhoto: mockUserPhoto,
      clothingPhoto: mockUserPhoto,
      styleTemplate: mockStyleTemplate,
      model: 'nano-banana',
      preservationLevel: 'strict'
    });
  });

  it('updates progress indicators correctly', () => {
    render(
      <GenerationPanel
        userPhoto={mockUserPhoto}
        clothingItems={[mockClothingItem]}
        selectedStyle={mockStyleTemplate}
        onGenerate={mockOnGenerate}
        isGenerating={false}
      />
    );

    // All indicators should be green (completed)
    const indicators = screen.getAllByText('✓');
    expect(indicators).toHaveLength(3); // Photo, Clothing, Style
  });

  it('handles enhancement model selection', async () => {
    const user = userEvent.setup();

    render(
      <GenerationPanel
        userPhoto={mockUserPhoto}
        clothingItems={[mockClothingItem]}
        selectedStyle={mockStyleTemplate}
        onGenerate={mockOnGenerate}
        isGenerating={false}
      />
    );

    // Open advanced settings
    const advancedButton = screen.getByText('Advanced');
    await user.click(advancedButton);

    // Select enhancement model
    const enhancementSelect = screen.getByDisplayValue('No enhancement');
    await user.selectOptions(enhancementSelect, 'Google Nano-Banana');

    // Generate with enhancement
    const generateButton = screen.getByText('Generate Look');
    await user.click(generateButton);

    expect(mockOnGenerate).toHaveBeenCalledWith({
      userPhoto: mockUserPhoto,
      clothingItems: [mockClothingItem],
      styleTemplate: mockStyleTemplate,
      model: 'nano-banana',
      enhancementModel: 'nano-banana',
      preservationLevel: 'strict'
    });
  });
});
