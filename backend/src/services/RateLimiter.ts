export interface RateLimitConfig {
  maxRequests: number;
  windowMs: number; // Time window in milliseconds
  blockDurationMs: number; // How long to block after limit exceeded
}

export interface RateLimitStatus {
  allowed: boolean;
  remainingRequests: number;
  resetTime: Date;
  blockedUntil?: Date;
}

export class RateLimiter {
  private requests: Map<string, number[]> = new Map();
  private blockedUsers: Map<string, Date> = new Map();

  // Default rate limits (can be configured per user tier)
  private readonly defaultConfig: RateLimitConfig = {
    maxRequests: 10, // 10 requests
    windowMs: 60 * 1000, // per minute
    blockDurationMs: 5 * 60 * 1000, // 5 minutes block
  };

  // Premium user limits
  private readonly premiumConfig: RateLimitConfig = {
    maxRequests: 50, // 50 requests
    windowMs: 60 * 1000, // per minute
    blockDurationMs: 60 * 1000, // 1 minute block
  };

  async checkLimit(userId: string, isPremium: boolean = false): Promise<RateLimitStatus> {
    const config = isPremium ? this.premiumConfig : this.defaultConfig;
    const now = Date.now();

    // Check if user is currently blocked
    const blockedUntil = this.blockedUsers.get(userId);
    if (blockedUntil && now < blockedUntil.getTime()) {
      return {
        allowed: false,
        remainingRequests: 0,
        resetTime: blockedUntil,
        blockedUntil
      };
    }

    // Get or initialize user's request history
    let userRequests = this.requests.get(userId) || [];

    // Remove old requests outside the window
    const windowStart = now - config.windowMs;
    userRequests = userRequests.filter(timestamp => timestamp > windowStart);

    // Check if limit exceeded
    if (userRequests.length >= config.maxRequests) {
      const blockUntil = new Date(now + config.blockDurationMs);
      this.blockedUsers.set(userId, blockUntil);

      // Clean up old blocked users periodically
      this.cleanupBlockedUsers();

      return {
        allowed: false,
        remainingRequests: 0,
        resetTime: blockUntil,
        blockedUntil: blockUntil
      };
    }

    // Add current request
    userRequests.push(now);
    this.requests.set(userId, userRequests);

    // Clean up old request histories periodically
    this.cleanupRequestHistory();

    const resetTime = new Date(now + config.windowMs);
    const remainingRequests = Math.max(0, config.maxRequests - userRequests.length);

    return {
      allowed: true,
      remainingRequests,
      resetTime
    };
  }

  async getUserStatus(userId: string, isPremium: boolean = false): Promise<{
    requestsInWindow: number;
    remainingRequests: number;
    resetTime: Date;
    isBlocked: boolean;
    blockedUntil?: Date;
  }> {
    const config = isPremium ? this.premiumConfig : this.defaultConfig;
    const now = Date.now();

    const blockedUntil = this.blockedUsers.get(userId);
    const isBlocked = blockedUntil && now < blockedUntil.getTime();

    let requestsInWindow = 0;
    if (!isBlocked) {
      const userRequests = this.requests.get(userId) || [];
      const windowStart = now - config.windowMs;
      requestsInWindow = userRequests.filter(timestamp => timestamp > windowStart).length;
    }

    const remainingRequests = Math.max(0, config.maxRequests - requestsInWindow);
    const resetTime = new Date(now + config.windowMs);

    return {
      requestsInWindow,
      remainingRequests,
      resetTime,
      isBlocked,
      blockedUntil
    };
  }

  // Reset rate limit for a user (admin function)
  async resetUserLimit(userId: string): Promise<void> {
    this.requests.delete(userId);
    this.blockedUsers.delete(userId);
  }

  // Set custom rate limit for a user
  async setUserLimit(userId: string, config: Partial<RateLimitConfig>): Promise<void> {
    // This could be stored in a database for persistence
    // For now, just log the change
    console.log(`Custom rate limit set for user ${userId}:`, config);
  }

  // Get rate limit statistics
  getStats(): {
    totalUsers: number;
    blockedUsers: number;
    averageRequestsPerUser: number;
  } {
    const totalUsers = this.requests.size;
    const blockedUsers = this.blockedUsers.size;

    let totalRequests = 0;
    for (const userRequests of this.requests.values()) {
      totalRequests += userRequests.length;
    }

    const averageRequestsPerUser = totalUsers > 0 ? totalRequests / totalUsers : 0;

    return {
      totalUsers,
      blockedUsers,
      averageRequestsPerUser: Math.round(averageRequestsPerUser * 100) / 100
    };
  }

  private cleanupRequestHistory(): void {
    const now = Date.now();
    const cutoffTime = now - (this.defaultConfig.windowMs * 2); // Keep 2x the window

    for (const [userId, requests] of this.requests.entries()) {
      const recentRequests = requests.filter(timestamp => timestamp > cutoffTime);
      if (recentRequests.length === 0) {
        this.requests.delete(userId);
      } else {
        this.requests.set(userId, recentRequests);
      }
    }
  }

  private cleanupBlockedUsers(): void {
    const now = Date.now();

    for (const [userId, blockedUntil] of this.blockedUsers.entries()) {
      if (now > blockedUntil.getTime()) {
        this.blockedUsers.delete(userId);
      }
    }
  }

  // Middleware-style check function for easy integration
  async checkLimitMiddleware(userId: string, isPremium: boolean = false): Promise<{
    allowed: boolean;
    status: RateLimitStatus;
    error?: string;
  }> {
    try {
      const status = await this.checkLimit(userId, isPremium);

      if (!status.allowed) {
        return {
          allowed: false,
          status,
          error: status.blockedUntil
            ? `Rate limit exceeded. Try again after ${status.blockedUntil.toLocaleTimeString()}`
            : 'Rate limit exceeded'
        };
      }

      return { allowed: true, status };
    } catch (error) {
      console.error('Rate limiter error:', error);
      return {
        allowed: false,
        status: {
          allowed: false,
          remainingRequests: 0,
          resetTime: new Date()
        },
        error: 'Rate limiter error'
      };
    }
  }
}
