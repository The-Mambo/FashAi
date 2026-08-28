export interface User {
  id: string;
  email?: string;
  plan: 'free' | 'premium' | 'pro';
  createdAt: Date;
  lastActiveAt: Date;
  isActive: boolean;
}

export interface Session {
  id: string;
  userId: string;
  token: string;
  createdAt: Date;
  expiresAt: Date;
  ipAddress?: string;
  userAgent?: string;
}

export interface AuthResult {
  success: boolean;
  user?: User;
  session?: Session;
  error?: string;
}

export class AuthService {
  private users: Map<string, User> = new Map();
  private sessions: Map<string, Session> = new Map();

  // Session duration: 24 hours
  private readonly sessionDurationMs = 24 * 60 * 60 * 1000;

  async validateSession(sessionToken: string, userId: string): Promise<AuthResult> {
    try {
      // Find session by token
      const session = Array.from(this.sessions.values())
        .find(s => s.token === sessionToken && s.userId === userId);

      if (!session) {
        return {
          success: false,
          error: 'Invalid or expired session'
        };
      }

      // Check if session is expired
      if (Date.now() > session.expiresAt.getTime()) {
        this.sessions.delete(session.id);
        return {
          success: false,
          error: 'Session expired'
        };
      }

      // Get user
      const user = this.users.get(userId);
      if (!user) {
        return {
          success: false,
          error: 'User not found'
        };
      }

      if (!user.isActive) {
        return {
          success: false,
          error: 'Account deactivated'
        };
      }

      // Update last active
      user.lastActiveAt = new Date();
      this.users.set(userId, user);

      // Extend session
      session.expiresAt = new Date(Date.now() + this.sessionDurationMs);
      this.sessions.set(session.id, session);

      return {
        success: true,
        user,
        session
      };
    } catch (error) {
      console.error('Session validation error:', error);
      return {
        success: false,
        error: 'Authentication error'
      };
    }
  }

  async createUser(email?: string, plan: 'free' | 'premium' | 'pro' = 'free'): Promise<User> {
    const userId = this.generateUserId();
    const user: User = {
      id: userId,
      email,
      plan,
      createdAt: new Date(),
      lastActiveAt: new Date(),
      isActive: true
    };

    this.users.set(userId, user);
    console.log(`✅ User created: ${userId} (${plan} plan)`);

    return user;
  }

  async createSession(userId: string, ipAddress?: string, userAgent?: string): Promise<Session> {
    const sessionId = this.generateSessionId();
    const session: Session = {
      id: sessionId,
      userId,
      token: this.generateSecureToken(),
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + this.sessionDurationMs),
      ipAddress,
      userAgent
    };

    // Clean up expired sessions first
    this.cleanupExpiredSessions();

    this.sessions.set(sessionId, session);
    console.log(`✅ Session created for user: ${userId}`);

    return session;
  }

  async getUserById(userId: string): Promise<User | null> {
    return this.users.get(userId) || null;
  }

  async getUserPlan(userId: string): Promise<'free' | 'premium' | 'pro'> {
    const user = this.users.get(userId);
    return user?.plan || 'free';
  }

  async upgradeUserPlan(userId: string, newPlan: 'premium' | 'pro'): Promise<boolean> {
    const user = this.users.get(userId);
    if (!user) {
      return false;
    }

    user.plan = newPlan;
    this.users.set(userId, user);
    console.log(`⬆️ User ${userId} upgraded to ${newPlan} plan`);

    return true;
  }

  async deactivateUser(userId: string): Promise<boolean> {
    const user = this.users.get(userId);
    if (!user) {
      return false;
    }

    user.isActive = false;
    this.users.set(userId, user);

    // Invalidate all sessions for this user
    for (const [sessionId, session] of this.sessions.entries()) {
      if (session.userId === userId) {
        this.sessions.delete(sessionId);
      }
    }

    console.log(`🚫 User ${userId} deactivated`);
    return true;
  }

  // Admin functions
  getAllUsers(): User[] {
    return Array.from(this.users.values());
  }

  getAllSessions(): Session[] {
    return Array.from(this.sessions.values());
  }

  getUserStats(): {
    totalUsers: number;
    activeUsers: number;
    usersByPlan: Record<string, number>;
    totalSessions: number;
    activeSessions: number;
  } {
    const now = Date.now();
    const users = Array.from(this.users.values());
    const sessions = Array.from(this.sessions.values());

    const activeUsers = users.filter(u => u.isActive);
    const activeSessions = sessions.filter(s => s.expiresAt.getTime() > now);

    const usersByPlan: Record<string, number> = {
      free: 0,
      premium: 0,
      pro: 0
    };

    for (const user of users) {
      usersByPlan[user.plan]++;
    }

    return {
      totalUsers: users.length,
      activeUsers: activeUsers.length,
      usersByPlan,
      totalSessions: sessions.length,
      activeSessions: activeSessions.length
    };
  }

  private generateUserId(): string {
    return `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private generateSessionId(): string {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private generateSecureToken(): string {
    // Generate a secure random token
    const array = new Uint8Array(32);
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      crypto.getRandomValues(array);
    } else {
      // Fallback for environments without crypto.getRandomValues
      for (let i = 0; i < array.length; i++) {
        array[i] = Math.floor(Math.random() * 256);
      }
    }

    return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
  }

  private cleanupExpiredSessions(): void {
    const now = Date.now();

    for (const [sessionId, session] of this.sessions.entries()) {
      if (session.expiresAt.getTime() < now) {
        this.sessions.delete(sessionId);
      }
    }
  }

  // Middleware helper for rate limiting integration
  async authenticateAndGetUser(sessionToken: string, userId: string): Promise<{ user: User; isPremium: boolean }> {
    const authResult = await this.validateSession(sessionToken, userId);

    if (!authResult.success || !authResult.user) {
      throw new Error(authResult.error || 'Authentication failed');
    }

    return {
      user: authResult.user,
      isPremium: authResult.user.plan !== 'free'
    };
  }
}
