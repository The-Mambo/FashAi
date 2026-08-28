import { StyleTemplate } from '../types';
import { backgroundService, GeneratedBackground } from '../services/backgroundService';

// Enhanced style templates that integrate with the background generation system
export const styleTemplates: StyleTemplate[] = [
  // High Fashion
  {
    id: 'paris-couture',
    name: 'Paris Couture',
    category: 'luxury',
    description: 'Elegant haute couture fashion in Parisian setting',
    thumbnail: 'https://images.pexels.com/photos/1643383/pexels-photo-1643383.jpeg',
    prompt: 'elegant Parisian street background, haute couture fashion show setting, luxury boutique environment',
    // Background images now generated dynamically via background service
    tags: ['luxury', 'couture', 'elegant', 'Paris'],
    premium: true
  },
  {
    id: 'yacht-lifestyle',
    name: 'Luxury Yacht',
    category: 'luxury',
    description: 'Mediterranean yacht deck with ocean views',
    thumbnail: 'https://images.pexels.com/photos/1001682/pexels-photo-1001682.jpeg',
    prompt: 'luxury yacht deck setting, Mediterranean ocean background, nautical environment, yacht lifestyle',
    // Background images now generated dynamically via background service
    tags: ['luxury', 'ocean', 'sunset'],
    premium: true
  },
  {
    id: 'private-jet',
    name: 'Private Jet',
    category: 'luxury',
    description: 'Executive jet interior with premium finishes',
    thumbnail: 'https://images.pexels.com/photos/2026324/pexels-photo-2026324.jpeg',
    prompt: 'private jet interior, luxury leather seats, executive cabin, sophisticated lighting',
    tags: ['luxury', 'travel', 'executive'],
    premium: true
  },

  // Streetwear
  {
    id: 'urban-street',
    name: 'Urban Streetwear',
    category: 'streetwear',
    description: 'Contemporary urban street fashion',
    thumbnail: 'https://images.pexels.com/photos/1752757/pexels-photo-1752757.jpeg',
    prompt: 'urban streetwear fashion, street style, contemporary clothing, city backdrop, modern casual',
    tags: ['streetwear', 'urban', 'contemporary', 'casual']
  },
  {
    id: 'hip-hop-vibes',
    name: 'Hip Hop Culture',
    category: 'streetwear',
    description: 'Bold hip hop fashion and accessories',
    thumbnail: 'https://images.pexels.com/photos/1350560/pexels-photo-1350560.jpeg',
    prompt: 'hip hop fashion, bold street style, urban culture, trendy accessories, confident pose',
    tags: ['hip-hop', 'bold', 'urban', 'trendy']
  },

  // Casual
  {
    id: 'beach-casual',
    name: 'Beach Casual',
    category: 'casual',
    description: 'Relaxed beachwear and summer casual',
    thumbnail: 'https://images.pexels.com/photos/1285625/pexels-photo-1285625.jpeg',
    prompt: 'beach casual fashion, summer clothing, relaxed fit, coastal style, natural lighting',
    tags: ['beach', 'casual', 'summer', 'relaxed']
  },
  {
    id: 'weekend-vibes',
    name: 'Weekend Casual',
    category: 'casual',
    description: 'Comfortable weekend wear',
    thumbnail: 'https://images.pexels.com/photos/2074130/pexels-photo-2074130.jpeg',
    prompt: 'weekend casual fashion, comfortable clothing, relaxed style, everyday wear, natural pose',
    tags: ['weekend', 'casual', 'comfortable', 'everyday']
  },

  // Formal
  {
    id: 'business-formal',
    name: 'Business Formal',
    category: 'formal',
    description: 'Professional business attire',
    thumbnail: 'https://images.pexels.com/photos/2182970/pexels-photo-2182970.jpeg',
    prompt: 'business formal fashion, professional suit, corporate attire, executive style, boardroom setting',
    tags: ['business', 'formal', 'professional', 'corporate']
  },
  {
    id: 'cocktail-evening',
    name: 'Cocktail Evening',
    category: 'formal',
    description: 'Elegant evening wear for special occasions',
    thumbnail: 'https://images.pexels.com/photos/3183150/pexels-photo-3183150.jpeg',
    prompt: 'cocktail evening fashion, elegant dress, sophisticated evening wear, party attire, glamorous styling',
    tags: ['cocktail', 'evening', 'elegant', 'glamorous']
  },

  // Seasonal
  {
    id: 'spring-fresh',
    name: 'Spring Fresh',
    category: 'seasonal',
    description: 'Light and fresh spring fashion',
    thumbnail: 'https://images.pexels.com/photos/3671083/pexels-photo-3671083.jpeg',
    prompt: 'spring fashion, light fabrics, fresh colors, floral patterns, bright and airy style',
    tags: ['spring', 'fresh', 'light', 'floral']
  },
  {
    id: 'winter-cozy',
    name: 'Winter Cozy',
    category: 'seasonal',
    description: 'Warm and cozy winter fashion',
    thumbnail: 'https://images.pexels.com/photos/2506923/pexels-photo-2506923.jpeg',
    prompt: 'winter fashion, cozy knitwear, warm layers, seasonal styling, cold weather appropriate',
    tags: ['winter', 'cozy', 'warm', 'layered']
  },

  // Cultural
  {
    id: 'bohemian-spirit',
    name: 'Bohemian Spirit',
    category: 'cultural',
    description: 'Free-spirited bohemian fashion',
    thumbnail: 'https://images.pexels.com/photos/1040881/pexels-photo-1040881.jpeg',
    prompt: 'bohemian fashion, free-spirited style, artistic clothing, eclectic accessories, natural textures',
    tags: ['bohemian', 'artistic', 'eclectic', 'natural']
  },
  {
    id: 'minimalist-japanese',
    name: 'Minimalist Japanese',
    category: 'cultural',
    description: 'Clean and simple Japanese-inspired fashion',
    thumbnail: 'https://images.pexels.com/photos/1105766/pexels-photo-1105766.jpeg',
    prompt: 'minimalist Japanese fashion, clean lines, simple elegance, traditional influence, modern simplicity',
    tags: ['minimalist', 'Japanese', 'clean', 'simple']
  },

  // Professional
  {
    id: 'linkedin-studio',
    name: 'LinkedIn Studio',
    category: 'professional',
    description: 'Clean studio backdrop for professional headshots',
    thumbnail: 'https://images.pexels.com/photos/2182970/pexels-photo-2182970.jpeg',
    prompt: 'professional studio lighting, neutral backdrop, corporate headshot style, clean and sharp',
    tags: ['professional', 'corporate', 'clean']
  },
  {
    id: 'startup-office',
    name: 'Startup Office',
    category: 'professional',
    description: 'Modern tech office environment',
    thumbnail: 'https://images.pexels.com/photos/3183150/pexels-photo-3183150.jpeg',
    prompt: 'modern startup office, glass walls, minimalist design, innovative workspace',
    tags: ['tech', 'modern', 'innovative']
  },
  {
    id: 'executive-boardroom',
    name: 'Executive Boardroom',
    category: 'professional',
    description: 'High-end corporate meeting room',
    thumbnail: 'https://images.pexels.com/photos/2041627/pexels-photo-2041627.jpeg',
    prompt: 'executive boardroom, mahogany table, city view, authoritative corporate setting',
    tags: ['executive', 'corporate', 'authoritative']
  },

  // Creative & Fun
  {
    id: 'film-noir',
    name: '1950s Film Noir',
    category: 'creative',
    description: 'Classic black and white Hollywood drama',
    thumbnail: 'https://images.pexels.com/photos/3671083/pexels-photo-3671083.jpeg',
    prompt: 'film noir style, dramatic black and white lighting, vintage 1950s atmosphere, classic Hollywood',
    tags: ['vintage', 'dramatic', 'classic']
  },
  {
    id: 'santorini-sunset',
    name: 'Santorini Summer',
    category: 'creative',
    description: 'Greek island paradise with stunning views',
    thumbnail: 'https://images.pexels.com/photos/1285625/pexels-photo-1285625.jpeg',
    prompt: 'Santorini Greece, white architecture, blue domes, Mediterranean sunset, island paradise',
    tags: ['travel', 'sunset', 'Mediterranean']
  },
  {
    id: 'neon-tokyo',
    name: 'Neon Tokyo',
    category: 'creative',
    description: 'Cyberpunk city vibes with neon lights',
    thumbnail: 'https://images.pexels.com/photos/2506923/pexels-photo-2506923.jpeg',
    prompt: 'Tokyo night scene, neon lights, cyberpunk aesthetic, futuristic urban environment',
    tags: ['cyberpunk', 'neon', 'futuristic']
  },

  // Instagram Worthy
  {
    id: 'influencer-cafe',
    name: 'Aesthetic Café',
    category: 'lifestyle',
    description: 'Instagram-perfect coffee shop vibes',
    thumbnail: 'https://images.pexels.com/photos/2074130/pexels-photo-2074130.jpeg',
    prompt: 'aesthetic coffee shop, natural lighting, plants, minimalist interior, Instagram worthy',
    tags: ['café', 'aesthetic', 'Instagram']
  },
  {
    id: 'rooftop-city',
    name: 'Rooftop Vibes',
    category: 'lifestyle',
    description: 'Urban rooftop with city skyline',
    thumbnail: 'https://images.pexels.com/photos/1105766/pexels-photo-1105766.jpeg',
    prompt: 'rooftop terrace, city skyline, golden hour, urban lifestyle, modern architecture',
    tags: ['urban', 'rooftop', 'skyline']
  }
];

export const getTemplatesByCategory = (category: StyleTemplate['category']) => 
  styleTemplates.filter(template => template.category === category);

export const getTemplateById = (id: string) =>
  styleTemplates.find(template => template.id === id);

// Background service integration
export const generateBackgroundForTemplate = async (templateId: string) => {
  try {
    return await backgroundService.generateBackground(templateId);
  } catch (error) {
    console.error('Failed to generate background for template:', templateId, error);
    throw error;
  }
};

export const getBackgroundTemplatesByCategory = async (category: string) => {
  try {
    return await backgroundService.getTemplatesByCategory(category);
  } catch (error) {
    console.error('Failed to get background templates for category:', category, error);
    return [];
  }
};

export const getAllBackgroundTemplates = async () => {
  try {
    return await backgroundService.getAllTemplates();
  } catch (error) {
    console.error('Failed to get all background templates:', error);
    return [];
  }
};

// Map style template IDs to background template IDs
// This maintains compatibility with existing style templates
export const getBackgroundTemplateId = (styleTemplateId: string): string => {
  // Direct mapping - style templates now use background service directly
  return styleTemplateId;
};

// Enhanced style template with background generation capability
export interface EnhancedStyleTemplate extends StyleTemplate {
  generateBackground: () => Promise<GeneratedBackground>;
  getBackgroundUrl: () => Promise<string | null>;
}

export const enhanceStyleTemplate = (template: StyleTemplate): EnhancedStyleTemplate => ({
  ...template,
  generateBackground: async () => {
    const backgroundTemplateId = getBackgroundTemplateId(template.id);
    return await backgroundService.generateBackground(backgroundTemplateId);
  },
  getBackgroundUrl: async () => {
    try {
      const backgroundTemplateId = getBackgroundTemplateId(template.id);
      const background = await backgroundService.generateBackground(backgroundTemplateId);
      return background.imageUrl;
    } catch (error) {
      console.error('Failed to get background URL for template:', template.id, error);
      return null;
    }
  }
});

// Get enhanced versions of all style templates
export const getEnhancedStyleTemplates = (): EnhancedStyleTemplate[] => {
  return styleTemplates.map(enhanceStyleTemplate);
};