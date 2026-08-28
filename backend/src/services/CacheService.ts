export interface CacheEntry {
  key: string;
  data: any;
  createdAt: Date;
  expiresAt: Date;
  accessCount: number;
  lastAccessed: Date;
  size: number; // Size in bytes
  tags: string[]; // For categorization
  metadata: Record<string, any>;
}

export interface CacheConfig {
  defaultTTL: number; // Time to live in seconds
  maxSize: number; // Maximum cache size in bytes
  enableCompression: boolean;
  enableMetrics: boolean;
}

export interface CacheStats {
  totalEntries: number;
  totalSize: number;
  hitRate: number;
  missRate: number;
  avgAccessTime: number;
  evictions: number;
}

export class CacheService {
  private cache: Map<string, CacheEntry> = new Map();
  private accessLog: Array<{ key: string; timestamp: Date; hit: boolean }> = [];
  private evictions: number = 0;
  private config: CacheConfig;

  constructor(config: Partial<CacheConfig> = {}) {
    this.config = {
      defaultTTL: 24 * 60 * 60, // 24 hours
      maxSize: 100 * 1024 * 1024, // 100MB
      enableCompression: true,
      enableMetrics: true,
      ...config
    };
  }

  // Core caching operations
  async set(key: string, data: any, options: {
    ttl?: number;
    tags?: string[];
    metadata?: Record<string, any>;
  } = {}): Promise<boolean> {
    try {
      const entry: CacheEntry = {
        key,
        data: this.config.enableCompression ? this.compressData(data) : data,
        createdAt: new Date(),
        expiresAt: new Date(Date.now() + (options.ttl || this.config.defaultTTL) * 1000),
        accessCount: 0,
        lastAccessed: new Date(),
        size: this.estimateSize(data),
        tags: options.tags || [],
        metadata: options.metadata || {}
      };

      // Check if we need to evict entries due to size limits
      await this.enforceSizeLimit(entry.size);

      this.cache.set(key, entry);

      if (this.config.enableMetrics) {
        this.logAccess(key, true);
      }

      console.log(`✅ Cache SET: ${key} (${this.formatBytes(entry.size)})`);
      return true;
    } catch (error) {
      console.error(`❌ Cache SET failed for ${key}:`, error);
      return false;
    }
  }

  async get(key: string): Promise<any | null> {
    try {
      const entry = this.cache.get(key);

      if (!entry) {
        if (this.config.enableMetrics) {
          this.logAccess(key, false);
        }
        return null;
      }

      // Check if entry is expired
      if (Date.now() > entry.expiresAt.getTime()) {
        this.cache.delete(key);
        if (this.config.enableMetrics) {
          this.logAccess(key, false);
        }
        return null;
      }

      // Update access statistics
      entry.accessCount++;
      entry.lastAccessed = new Date();

      if (this.config.enableMetrics) {
        this.logAccess(key, true);
      }

      // Return decompressed data if needed
      const data = this.config.enableCompression ? this.decompressData(entry.data) : entry.data;

      console.log(`✅ Cache HIT: ${key} (${entry.accessCount} accesses)`);
      return data;
    } catch (error) {
      console.error(`❌ Cache GET failed for ${key}:`, error);
      return null;
    }
  }

  async delete(key: string): Promise<boolean> {
    try {
      const deleted = this.cache.delete(key);
      console.log(`🗑️ Cache DELETE: ${key} (${deleted ? 'success' : 'not found'})`);
      return deleted;
    } catch (error) {
      console.error(`❌ Cache DELETE failed for ${key}:`, error);
      return false;
    }
  }

  async clear(): Promise<void> {
    try {
      const entryCount = this.cache.size;
      this.cache.clear();
      this.evictions += entryCount;
      console.log(`🧹 Cache cleared: ${entryCount} entries removed`);
    } catch (error) {
      console.error('❌ Cache clear failed:', error);
    }
  }

  // Advanced caching features
  async getByTag(tag: string): Promise<Array<{ key: string; entry: CacheEntry }>> {
    const results: Array<{ key: string; entry: CacheEntry }> = [];

    for (const [key, entry] of this.cache.entries()) {
      if (entry.tags.includes(tag)) {
        results.push({ key, entry });
      }
    }

    return results;
  }

  async deleteByTag(tag: string): Promise<number> {
    let deletedCount = 0;

    for (const [key, entry] of this.cache.entries()) {
      if (entry.tags.includes(tag)) {
        this.cache.delete(key);
        deletedCount++;
      }
    }

    console.log(`🗑️ Cache DELETE by tag "${tag}": ${deletedCount} entries`);
    return deletedCount;
  }

  async getOrSet(key: string, factory: () => Promise<any>, options: {
    ttl?: number;
    tags?: string[];
    metadata?: Record<string, any>;
  } = {}): Promise<any> {
    // Try to get from cache first
    let data = await this.get(key);

    if (data === null) {
      // Generate new data
      data = await factory();

      // Store in cache
      await this.set(key, data, options);
    }

    return data;
  }

  // Cache management
  private async enforceSizeLimit(newEntrySize: number): Promise<void> {
    let currentSize = this.getCurrentSize();

    // If adding this entry would exceed the limit
    if (currentSize + newEntrySize > this.config.maxSize) {
      console.log(`⚠️ Cache size limit approaching: ${this.formatBytes(currentSize)} / ${this.formatBytes(this.config.maxSize)}`);

      // Remove expired entries first
      await this.cleanupExpired();

      currentSize = this.getCurrentSize();

      // If still over limit, use LRU eviction
      if (currentSize + newEntrySize > this.config.maxSize) {
        await this.evictLRU(Math.ceil((currentSize + newEntrySize - this.config.maxSize) / 1024 / 1024));
      }
    }
  }

  private async cleanupExpired(): Promise<void> {
    const now = Date.now();
    let removedCount = 0;
    let removedSize = 0;

    for (const [key, entry] of this.cache.entries()) {
      if (now > entry.expiresAt.getTime()) {
        removedSize += entry.size;
        this.cache.delete(key);
        removedCount++;
      }
    }

    if (removedCount > 0) {
      this.evictions += removedCount;
      console.log(`🧹 Cleaned up expired entries: ${removedCount} (${this.formatBytes(removedSize)})`);
    }
  }

  private async evictLRU(targetMB: number): Promise<void> {
    // Sort entries by last accessed time (oldest first)
    const sortedEntries = Array.from(this.cache.entries())
      .sort(([, a], [, b]) => a.lastAccessed.getTime() - b.lastAccessed.getTime());

    let freedSize = 0;
    let evictedCount = 0;

    for (const [key, entry] of sortedEntries) {
      if (freedSize >= targetMB * 1024 * 1024) break;

      this.cache.delete(key);
      freedSize += entry.size;
      evictedCount++;
    }

    this.evictions += evictedCount;

    if (evictedCount > 0) {
      console.log(`🚪 LRU eviction: ${evictedCount} entries (${this.formatBytes(freedSize)})`);
    }
  }

  private getCurrentSize(): number {
    let totalSize = 0;
    for (const entry of this.cache.values()) {
      totalSize += entry.size;
    }
    return totalSize;
  }

  // Data compression
  private compressData(data: any): any {
    if (typeof data === 'string' && data.length > 1000) {
      // Simple compression for strings (this is a basic implementation)
      // In production, you might want to use a proper compression library
      try {
        return Buffer.from(data).toString('base64');
      } catch (error) {
        console.warn('Data compression failed, using original data');
        return data;
      }
    }
    return data;
  }

  private decompressData(data: any): any {
    if (typeof data === 'string' && this.isBase64(data)) {
      try {
        return Buffer.from(data, 'base64').toString();
      } catch (error) {
        console.warn('Data decompression failed, using compressed data');
        return data;
      }
    }
    return data;
  }

  private isBase64(str: string): boolean {
    try {
      return Buffer.from(str, 'base64').toString('base64') === str;
    } catch {
      return false;
    }
  }

  // Statistics and monitoring
  private logAccess(key: string, hit: boolean): void {
    this.accessLog.push({
      key,
      timestamp: new Date(),
      hit
    });

    // Keep only last 1000 entries
    if (this.accessLog.length > 1000) {
      this.accessLog = this.accessLog.slice(-1000);
    }
  }

  getStats(): CacheStats {
    const totalRequests = this.accessLog.length;
    const hits = this.accessLog.filter(log => log.hit).length;
    const misses = totalRequests - hits;

    const hitRate = totalRequests > 0 ? (hits / totalRequests) * 100 : 0;
    const missRate = totalRequests > 0 ? (misses / totalRequests) * 100 : 0;

    return {
      totalEntries: this.cache.size,
      totalSize: this.getCurrentSize(),
      hitRate: Math.round(hitRate * 100) / 100,
      missRate: Math.round(missRate * 100) / 100,
      avgAccessTime: 1, // Placeholder - would need actual timing
      evictions: this.evictions
    };
  }

  getDetailedStats(): {
    stats: CacheStats;
    topAccessed: Array<{ key: string; accesses: number }>;
    sizeByTags: Record<string, number>;
    recentActivity: Array<{ key: string; timestamp: Date; hit: boolean }>;
  } {
    const stats = this.getStats();

    // Top accessed entries
    const topAccessed = Array.from(this.cache.entries())
      .map(([key, entry]) => ({ key, accesses: entry.accessCount }))
      .sort((a, b) => b.accesses - a.accesses)
      .slice(0, 10);

    // Size by tags
    const sizeByTags: Record<string, number> = {};
    for (const entry of this.cache.values()) {
      for (const tag of entry.tags) {
        sizeByTags[tag] = (sizeByTags[tag] || 0) + entry.size;
      }
    }

    // Recent activity
    const recentActivity = this.accessLog.slice(-20).reverse();

    return {
      stats,
      topAccessed,
      sizeByTags,
      recentActivity
    };
  }

  // Utility methods
  private estimateSize(data: any): number {
    if (typeof data === 'string') {
      return data.length * 2; // UTF-16 approximation
    } else if (typeof data === 'object') {
      return JSON.stringify(data).length * 2;
    }
    return 1024; // Default estimate
  }

  private formatBytes(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  // Health check
  isHealthy(): boolean {
    try {
      // Check if cache operations work
      const testKey = 'health_check_test';
      this.set(testKey, 'test', { ttl: 1 });
      const retrieved = this.get(testKey);
      this.delete(testKey);

      return retrieved === 'test';
    } catch (error) {
      console.error('Cache health check failed:', error);
      return false;
    }
  }

  // Export/Import for backup
  exportData(): string {
    const data = {
      entries: Array.from(this.cache.entries()),
      stats: this.getStats(),
      timestamp: new Date().toISOString()
    };
    return JSON.stringify(data, null, 2);
  }

  importData(jsonData: string): boolean {
    try {
      const data = JSON.parse(jsonData);

      if (data.entries) {
        this.cache = new Map(data.entries);
      }

      return true;
    } catch (error) {
      console.error('Cache import failed:', error);
      return false;
    }
  }
}
