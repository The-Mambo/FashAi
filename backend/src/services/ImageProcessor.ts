export interface ProcessedImage {
  data: string;
  originalSize: number;
  processedSize: number;
  format: string;
  width: number;
  height: number;
  compressionRatio: number;
}

export class ImageProcessor {
  private readonly maxDimension = 1024;
  private readonly maxFileSize = 5 * 1024 * 1024; // 5MB
  private readonly allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];

  async optimizeForAI(base64Data: string): Promise<string> {
    try {
      // Validate input
      const validation = await this.validateBase64Image(base64Data);
      if (!validation.valid) {
        throw new Error(`Invalid image: ${validation.reason}`);
      }

      // Convert to image object
      const img = await this.base64ToImage(base64Data);

      // Resize if necessary
      const resizedImg = await this.resizeImage(img);

      // Compress and convert back to base64
      const optimizedBase64 = await this.imageToBase64(resizedImg);

      console.log(`🖼️ Image optimized: ${validation.originalSize} → ${optimizedBase64.length} bytes (${this.getCompressionRatio(validation.originalSize, optimizedBase64.length)}% reduction)`);

      return optimizedBase64;
    } catch (error) {
      console.error('Image processing error:', error);
      throw new Error(`Image optimization failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  private async validateBase64Image(base64Data: string): Promise<{ valid: boolean; reason?: string; originalSize?: number }> {
    try {
      // Check base64 format
      const cleanBase64 = base64Data.split(',')[1] || base64Data;
      if (!/^[A-Za-z0-9+/]*={0,2}$/.test(cleanBase64)) {
        return { valid: false, reason: 'Invalid base64 format' };
      }

      // Extract MIME type
      const mimeMatch = base64Data.match(/^data:image\/([a-zA-Z]+);base64,/);
      if (!mimeMatch) {
        return { valid: false, reason: 'Invalid MIME type' };
      }

      const mimeType = mimeMatch[1].toLowerCase();
      if (!this.allowedTypes.includes(`image/${mimeType}`)) {
        return { valid: false, reason: `Unsupported image type: ${mimeType}` };
      }

      // Check file size
      const sizeInBytes = (cleanBase64.length * 3) / 4;
      if (sizeInBytes > this.maxFileSize) {
        return { valid: false, reason: `Image too large: ${(sizeInBytes / 1024 / 1024).toFixed(1)}MB (max: ${(this.maxFileSize / 1024 / 1024).toFixed(1)}MB)` };
      }

      return { valid: true, originalSize: sizeInBytes };
    } catch (error) {
      return { valid: false, reason: error instanceof Error ? error.message : 'Validation error' };
    }
  }

  private async base64ToImage(base64Data: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image();

      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Failed to load image'));

      // Handle both data URLs and plain base64
      if (base64Data.startsWith('data:')) {
        img.src = base64Data;
      } else {
        const mimeMatch = base64Data.match(/^data:image\/([a-zA-Z]+);base64,/);
        const mimeType = mimeMatch ? mimeMatch[1] : 'jpeg';
        img.src = `data:image/${mimeType};base64,${base64Data}`;
      }
    });
  }

  private async resizeImage(img: HTMLImageElement): Promise<HTMLImageElement> {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    if (!ctx) {
      throw new Error('Could not get canvas context');
    }

    // Calculate new dimensions
    let { width, height } = img;

    if (width > this.maxDimension || height > this.maxDimension) {
      const ratio = Math.min(this.maxDimension / width, this.maxDimension / height);
      width *= ratio;
      height *= ratio;
    }

    canvas.width = width;
    canvas.height = height;

    // Draw resized image
    ctx.drawImage(img, 0, 0, width, height);

    return new Promise((resolve, reject) => {
      const resizedImg = new Image();
      resizedImg.onload = () => resolve(resizedImg);
      resizedImg.onerror = () => reject(new Error('Failed to create resized image'));

      canvas.toBlob((blob) => {
        if (!blob) {
          reject(new Error('Failed to create blob from canvas'));
          return;
        }

        resizedImg.src = URL.createObjectURL(blob);
      }, 'image/jpeg', 0.85); // 85% JPEG quality
    });
  }

  private async imageToBase64(img: HTMLImageElement): Promise<string> {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    if (!ctx) {
      throw new Error('Could not get canvas context');
    }

    canvas.width = img.width;
    canvas.height = img.height;

    ctx.drawImage(img, 0, 0);

    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (!blob) {
          reject(new Error('Failed to create blob from canvas'));
          return;
        }

        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') {
            resolve(reader.result);
          } else {
            reject(new Error('Failed to convert blob to base64'));
          }
        };
        reader.onerror = () => reject(new Error('FileReader error'));
        reader.readAsDataURL(blob);
      }, 'image/jpeg', 0.85);
    });
  }

  private getCompressionRatio(originalSize: number, processedSize: number): number {
    return Math.round(((originalSize - processedSize) / originalSize) * 100);
  }

  // Utility method for client-side pre-validation
  async validateImageFile(file: File): Promise<{ valid: boolean; reason?: string }> {
    if (!this.allowedTypes.includes(file.type)) {
      return { valid: false, reason: `Unsupported file type: ${file.type}` };
    }

    if (file.size > this.maxFileSize) {
      return { valid: false, reason: `File too large: ${(file.size / 1024 / 1024).toFixed(1)}MB` };
    }

    return { valid: true };
  }

  // Convert file to optimized base64
  async fileToOptimizedBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = async (event) => {
        try {
          const base64Data = event.target?.result as string;
          const optimized = await this.optimizeForAI(base64Data);
          resolve(optimized);
        } catch (error) {
          reject(error);
        }
      };

      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsDataURL(file);
    });
  }
}
