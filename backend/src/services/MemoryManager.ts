export interface MemoryUsage {
  used: number;
  total: number;
  percentage: number;
  timestamp: Date;
  processId: number;
}

export interface MemoryThreshold {
  warning: number; // Percentage threshold for warning
  critical: number; // Percentage threshold for critical alert
  cleanup: number; // Percentage threshold for automatic cleanup
}

export interface MemoryStats {
  current: MemoryUsage;
  peak: MemoryUsage;
  average: number;
  trends: Array<{
    timestamp: Date;
    usage: number;
    action?: string;
  }>;
  alerts: Array<{
    timestamp: Date;
    type: 'warning' | 'critical' | 'cleanup';
    message: string;
  }>;
}

export class MemoryManager {
  private monitoringInterval: NodeJS.Timeout | null = null;
  private cleanupInterval: NodeJS.Timeout | null = null;
  private memoryHistory: MemoryUsage[] = [];
  private peakMemory: MemoryUsage | null = null;
  private alerts: Array<{
    timestamp: Date;
    type: 'warning' | 'critical' | 'cleanup';
    message: string;
  }> = [];

  private readonly thresholds: MemoryThreshold = {
    warning: 75, // 75% memory usage triggers warning
    critical: 90, // 90% memory usage triggers critical alert
    cleanup: 85  // 85% memory usage triggers cleanup
  };

  private readonly config = {
    monitoringInterval: 30 * 1000, // Check every 30 seconds
    cleanupInterval: 5 * 60 * 1000, // Cleanup every 5 minutes
    historySize: 100, // Keep last 100 measurements
    maxAlerts: 50 // Maximum alerts to keep
  };

  constructor() {
    this.startMonitoring();
    this.startCleanupRoutine();
  }

  // Start memory monitoring
  startMonitoring(): void {
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
    }

    this.monitoringInterval = setInterval(() => {
      this.checkMemoryUsage();
    }, this.config.monitoringInterval);

    console.log('🧠 Memory monitoring started');
  }

  // Stop memory monitoring
  stopMonitoring(): void {
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
      this.monitoringInterval = null;
    }
    console.log('🧠 Memory monitoring stopped');
  }

  // Start cleanup routine
  startCleanupRoutine(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
    }

    this.cleanupInterval = setInterval(() => {
      this.performCleanup();
    }, this.config.cleanupInterval);

    console.log('🧹 Memory cleanup routine started');
  }

  // Stop cleanup routine
  stopCleanupRoutine(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
    console.log('🧹 Memory cleanup routine stopped');
  }

  // Check current memory usage
  checkMemoryUsage(): void {
    const currentUsage = this.getMemoryUsage();
    this.memoryHistory.push(currentUsage);

    // Keep only recent history
    if (this.memoryHistory.length > this.config.historySize) {
      this.memoryHistory = this.memoryHistory.slice(-this.config.historySize);
    }

    // Update peak memory
    if (!this.peakMemory || currentUsage.used > this.peakMemory.used) {
      this.peakMemory = currentUsage;
    }

    // Check thresholds and trigger actions
    this.evaluateThresholds(currentUsage);

    // Log if usage is high
    if (currentUsage.percentage > this.thresholds.warning) {
      console.warn(`⚠️ High memory usage: ${currentUsage.percentage.toFixed(1)}% (${this.formatBytes(currentUsage.used)} / ${this.formatBytes(currentUsage.total)})`);
    }
  }

  // Evaluate memory thresholds and trigger appropriate actions
  private evaluateThresholds(usage: MemoryUsage): void {
    const percentage = usage.percentage;

    if (percentage >= this.thresholds.critical) {
      this.triggerAlert('critical', `Critical memory usage: ${percentage.toFixed(1)}%`);
      this.emergencyCleanup();
    } else if (percentage >= this.thresholds.cleanup) {
      this.triggerAlert('cleanup', `Memory cleanup triggered: ${percentage.toFixed(1)}%`);
      this.performCleanup();
    } else if (percentage >= this.thresholds.warning) {
      this.triggerAlert('warning', `High memory usage warning: ${percentage.toFixed(1)}%`);
    }
  }

  // Trigger memory alert
  private triggerAlert(type: 'warning' | 'critical' | 'cleanup', message: string): void {
    const alert = {
      timestamp: new Date(),
      type,
      message
    };

    this.alerts.push(alert);

    // Keep only recent alerts
    if (this.alerts.length > this.config.maxAlerts) {
      this.alerts = this.alerts.slice(-this.config.maxAlerts);
    }

    console.log(`🚨 Memory ${type.toUpperCase()}: ${message}`);

    // In production, you might want to send alerts to monitoring systems
    // this.sendAlertToMonitoring(alert);
  }

  // Get current memory usage
  getMemoryUsage(): MemoryUsage {
    const memUsage = process.memoryUsage();
    const total = memUsage.heapTotal + memUsage.external;
    const used = memUsage.heapUsed + memUsage.external;
    const percentage = (used / total) * 100;

    return {
      used,
      total,
      percentage,
      timestamp: new Date(),
      processId: process.pid
    };
  }

  // Perform routine cleanup
  performCleanup(): void {
    const beforeUsage = this.getMemoryUsage();
    console.log(`🧹 Starting memory cleanup (${beforeUsage.percentage.toFixed(1)}% usage)`);

    // Force garbage collection if available
    this.forceGarbageCollection();

    // Clean up event loop
    this.cleanupEventLoop();

    // Clear any internal caches or temporary data
    this.clearTemporaryData();

    const afterUsage = this.getMemoryUsage();
    const freed = beforeUsage.used - afterUsage.used;
    const freedPercentage = ((freed / beforeUsage.used) * 100);

    console.log(`✅ Memory cleanup completed: freed ${this.formatBytes(freed)} (${freedPercentage.toFixed(1)}%)`);

    // Log cleanup action
    this.memoryHistory[this.memoryHistory.length - 1] = {
      ...afterUsage,
      timestamp: new Date()
    };
  }

  // Emergency cleanup for critical memory situations
  emergencyCleanup(): void {
    console.log('🚨 Emergency memory cleanup initiated');

    // More aggressive cleanup measures
    this.forceGarbageCollection();
    this.cleanupEventLoop();
    this.clearTemporaryData();

    // Clear some non-critical caches
    this.clearNonCriticalCaches();

    console.log('🚨 Emergency cleanup completed');
  }

  // Force garbage collection (Node.js specific)
  private forceGarbageCollection(): void {
    if (global.gc) {
      console.log('🗑️ Forcing garbage collection');
      global.gc();
    } else {
      console.log('⚠️ Garbage collection not exposed (run with --expose-gc flag)');
    }
  }

  // Clean up event loop and timers
  private cleanupEventLoop(): void {
    // Clear any pending timeouts/intervals that might be holding references
    console.log('🧹 Cleaning up event loop');

    // This is a simplified version - in production you might want to track
    // and clear specific timers
  }

  // Clear temporary data and caches
  private clearTemporaryData(): void {
    // Clear any temporary files, caches, or data structures
    console.log('🗑️ Clearing temporary data');

    // Example: Clear DNS cache
    if ('clearCache' in require('dns')) {
      require('dns').clearCache();
    }
  }

  // Clear non-critical caches
  private clearNonCriticalCaches(): void {
    console.log('🗑️ Clearing non-critical caches');
    // This would clear caches that can be rebuilt
    // Example: style cache, template cache, etc.
  }

  // Get memory statistics
  getMemoryStats(): MemoryStats {
    const current = this.getMemoryUsage();
    const average = this.memoryHistory.length > 0
      ? this.memoryHistory.reduce((sum, usage) => sum + usage.percentage, 0) / this.memoryHistory.length
      : 0;

    return {
      current,
      peak: this.peakMemory || current,
      average: Math.round(average * 100) / 100,
      trends: this.memoryHistory.slice(-10).map(usage => ({
        timestamp: usage.timestamp,
        usage: usage.percentage
      })),
      alerts: this.alerts.slice(-10)
    };
  }

  // Get memory health status
  getHealthStatus(): {
    status: 'healthy' | 'warning' | 'critical';
    message: string;
    recommendations: string[];
  } {
    const current = this.getMemoryUsage();
    const stats = this.getMemoryStats();

    if (current.percentage >= this.thresholds.critical) {
      return {
        status: 'critical',
        message: `Critical memory usage: ${current.percentage.toFixed(1)}%`,
        recommendations: [
          'Consider increasing server memory',
          'Implement more aggressive cleanup',
          'Reduce concurrent operations',
          'Check for memory leaks'
        ]
      };
    } else if (current.percentage >= this.thresholds.warning) {
      return {
        status: 'warning',
        message: `High memory usage: ${current.percentage.toFixed(1)}%`,
        recommendations: [
          'Monitor memory usage closely',
          'Consider optimizing data structures',
          'Review caching strategy'
        ]
      };
    } else {
      return {
        status: 'healthy',
        message: `Memory usage normal: ${current.percentage.toFixed(1)}%`,
        recommendations: [
          'Current memory usage is within acceptable limits'
        ]
      };
    }
  }

  // Manual cleanup trigger
  async triggerManualCleanup(): Promise<{
    before: MemoryUsage;
    after: MemoryUsage;
    freed: number;
    freedPercentage: number;
  }> {
    const before = this.getMemoryUsage();
    await this.performCleanup();
    const after = this.getMemoryUsage();
    const freed = before.used - after.used;
    const freedPercentage = ((freed / before.used) * 100);

    return {
      before,
      after,
      freed,
      freedPercentage
    };
  }

  // Format bytes for display
  private formatBytes(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  // Get memory recommendations
  getRecommendations(): string[] {
    const stats = this.getMemoryStats();
    const recommendations: string[] = [];

    if (stats.average > 70) {
      recommendations.push('Consider upgrading server memory');
    }

    if (stats.alerts.filter(a => a.type === 'critical').length > 0) {
      recommendations.push('Investigate memory leaks');
    }

    if (this.alerts.filter(a => a.type === 'cleanup').length > 5) {
      recommendations.push('Increase cleanup frequency');
    }

    return recommendations.length > 0 ? recommendations : ['Memory management is optimal'];
  }

  // Cleanup on destruction
  destroy(): void {
    this.stopMonitoring();
    this.stopCleanupRoutine();
    this.memoryHistory = [];
    this.alerts = [];
    this.peakMemory = null;
    console.log('🧠 Memory manager destroyed');
  }
}
