import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import dotenv from 'dotenv';
import { SecureGenerationService } from './services/SecureGenerationService.js';
import { AuthService } from './services/AuthService.js';
import { RateLimiter } from './services/RateLimiter.js';
import { BackgroundGenerationService } from './services/BackgroundGenerationService.js';
import { BatchProcessingService } from './services/BatchProcessingService.js';
import { MonitoringService } from './services/MonitoringService.js';
import type { SecureGenerationRequest } from './services/SecureGenerationService.js';
import type { CacheEntry } from './types.js';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3002;

// Middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:", "blob:"],
      connectSrc: ["'self'", "https://api.replicate.com"]
    },
  },
}));

app.use(compression());
app.use(morgan('combined'));
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Session-Token']
}));

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Initialize services
const generationService = new SecureGenerationService();
const authService = new AuthService();
const rateLimiter = new RateLimiter();
const backgroundService = new BackgroundGenerationService();
const batchService = new BatchProcessingService();
const monitoringService = new MonitoringService();

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    version: '1.0.0'
  });
});

// API status endpoint
app.get('/api/status', async (req, res) => {
  try {
    const rateLimitStats = rateLimiter.getStats();
    const authStats = authService.getUserStats();

    res.json({
      services: {
        generation: 'operational',
        authentication: 'operational',
        rateLimiting: 'operational'
      },
      stats: {
        rateLimitStats,
        authStats
      },
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Status check error:', error);
    res.status(500).json({
      error: 'Internal server error',
      timestamp: new Date().toISOString()
    });
  }
});

// Authentication endpoints
app.post('/api/auth/create-user', async (req, res) => {
  try {
    const { email, plan = 'free' } = req.body;

    const user = await authService.createUser(email, plan);
    const session = await authService.createSession(user.id, req.ip, req.get('User-Agent'));

    res.json({
      success: true,
      user: {
        id: user.id,
        plan: user.plan,
        createdAt: user.createdAt
      },
      session: {
        token: session.token,
        expiresAt: session.expiresAt
      }
    });
  } catch (error) {
    console.error('User creation error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create user'
    });
  }
});

app.post('/api/auth/validate', async (req, res) => {
  try {
    const { sessionToken, userId } = req.body;

    if (!sessionToken || !userId) {
      return res.status(400).json({
        success: false,
        error: 'Session token and user ID required'
      });
    }

    const authResult = await authService.validateSession(sessionToken, userId);

    if (!authResult.success) {
      return res.status(401).json({
        success: false,
        error: authResult.error
      });
    }

    return res.json({
      success: true,
      user: {
        id: authResult.user!.id,
        plan: authResult.user!.plan,
        lastActiveAt: authResult.user!.lastActiveAt
      }
    });
  } catch (error) {
    console.error('Session validation error:', error);
    return res.status(500).json({
      success: false,
      error: 'Authentication error'
    });
  }
});

// Secure generation endpoint
app.post('/api/generate', async (req, res) => {
  try {
    const {
      userPhotoBase64,
      clothingItemsBase64,
      styleTemplate,
      model = 'nano-banana',
      preservationLevel = 'strict',
      sessionToken,
      userId
    }: SecureGenerationRequest = req.body;

    // Validate required fields
    if (!userPhotoBase64 || !clothingItemsBase64 || !styleTemplate || !sessionToken || !userId) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: userPhotoBase64, clothingItemsBase64, styleTemplate, sessionToken, userId'
      });
    }

    if (!Array.isArray(clothingItemsBase64) || clothingItemsBase64.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'At least one clothing item is required'
      });
    }

    // Authenticate user
    const authResult = await authService.authenticateAndGetUser(sessionToken, userId);
    const { user, isPremium } = authResult;

    // Check rate limits
    const rateLimitResult = await rateLimiter.checkLimitMiddleware(userId, isPremium);
    if (!rateLimitResult.allowed) {
      return res.status(429).json({
        success: false,
        error: rateLimitResult.error,
        retryAfter: Math.ceil((rateLimitResult.status.resetTime.getTime() - Date.now()) / 1000)
      });
    }

    // Prepare secure generation request
    const generationRequest: SecureGenerationRequest = {
      userPhotoBase64,
      clothingItemsBase64,
      userId,
      sessionToken,
      styleTemplate,
      model,
      preservationLevel
    };

    // Generate image
    console.log(`🎨 Starting secure generation for user: ${userId}`);
    const result = await generationService.generateImage(generationRequest);

    return res.json({
      success: true,
      result: {
        id: result.id,
        imageUrl: result.imageUrl,
        status: result.status,
        model: result.model,
        styleUsed: result.styleUsed,
        createdAt: result.createdAt,
        processingTime: result.processingTime,
        qualityScore: result.qualityScore
      }
    });

  } catch (error) {
    console.error('Generation error:', error);

    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';

    // Determine appropriate HTTP status code
    let statusCode = 500;
    if (errorMessage.includes('Authentication failed') || errorMessage.includes('Session')) {
      statusCode = 401;
    } else if (errorMessage.includes('Rate limit')) {
      statusCode = 429;
    } else if (errorMessage.includes('Security validation failed')) {
      statusCode = 400;
    }

    return res.status(statusCode).json({
      success: false,
      error: errorMessage,
      timestamp: new Date().toISOString()
    });
  }
});

// Cache management endpoints
app.get('/api/cache/stats', async (req, res) => {
  try {
    const cacheStats = await generationService.getCacheStats();
    res.json({
      success: true,
      cache: cacheStats
    });
  } catch (error) {
    console.error('Cache stats error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get cache statistics'
    });
  }
});

app.get('/api/cache/user/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const cachedImages = await generationService.getCachedImages(userId);

    res.json({
      success: true,
      cachedImages: cachedImages.map(({ key, entry }) => ({
        key,
        createdAt: entry.createdAt,
        accessCount: entry.accessCount,
        lastAccessed: entry.lastAccessed,
        size: entry.size,
        tags: entry.tags,
        metadata: entry.metadata
      }))
    });
  } catch (error) {
    console.error('User cache lookup error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get user cache'
    });
  }
});

app.delete('/api/cache/user/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const deletedCount = await generationService.clearUserCache(userId);

    res.json({
      success: true,
      message: `Cleared ${deletedCount} cached images for user ${userId}`
    });
  } catch (error) {
    console.error('User cache clear error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to clear user cache'
    });
  }
});

app.delete('/api/cache/style/:styleTemplateId', async (req, res) => {
  try {
    const { styleTemplateId } = req.params;
    const deletedCount = await generationService.clearStyleCache(styleTemplateId);

    res.json({
      success: true,
      message: `Cleared ${deletedCount} cached images for style ${styleTemplateId}`
    });
  } catch (error) {
    console.error('Style cache clear error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to clear style cache'
    });
  }
});

app.post('/api/cache/clear-all', async (req, res) => {
  try {
    // This would need to be an admin endpoint with authentication
    res.status(403).json({
      success: false,
      error: 'Admin authentication required'
    });
  } catch (error) {
    console.error('Cache clear all error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to clear cache'
    });
  }
});

// Memory management endpoints
app.get('/api/memory/stats', async (req, res) => {
  try {
    const memoryStats = generationService.getMemoryStats();
    const healthStatus = generationService.getMemoryHealthStatus();
    const recommendations = generationService.getMemoryRecommendations();

    res.json({
      success: true,
      memory: {
        stats: memoryStats,
        health: healthStatus,
        recommendations
      }
    });
  } catch (error) {
    console.error('Memory stats error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get memory statistics'
    });
  }
});

app.post('/api/memory/cleanup', async (req, res) => {
  try {
    const cleanupResult = await generationService.triggerMemoryCleanup();

    res.json({
      success: true,
      cleanup: {
        beforeUsage: `${cleanupResult.before.percentage.toFixed(1)}% (${cleanupResult.before.used} bytes)`,
        afterUsage: `${cleanupResult.after.percentage.toFixed(1)}% (${cleanupResult.after.used} bytes)`,
        freedBytes: cleanupResult.freed,
        freedPercentage: `${cleanupResult.freedPercentage.toFixed(1)}%`
      }
    });
  } catch (error) {
    console.error('Memory cleanup error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to perform memory cleanup'
    });
  }
});

// Health check with comprehensive monitoring
app.get('/health', (req, res) => {
  const systemStatus = monitoringService.getSystemStatus();

  res.json({
    status: systemStatus.healthy ? 'healthy' : 'degraded',
    timestamp: new Date().toISOString(),
    uptime: Math.floor(process.uptime()),
    issues: systemStatus.issues,
    memory: {
      used: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
      total: Math.round(process.memoryUsage().heapTotal / 1024 / 1024),
      external: Math.round(process.memoryUsage().external / 1024 / 1024),
      percentage: Math.round((process.memoryUsage().heapUsed / process.memoryUsage().heapTotal) * 100)
    },
    activeAlerts: systemStatus.activeAlerts.length,
    version: '1.0.0'
  });
});

// Background generation endpoints
app.get('/api/backgrounds/templates', async (req, res) => {
  try {
    const templates = backgroundService.getAllTemplates();
    res.json({
      success: true,
      templates: templates.map(template => ({
        id: template.id,
        name: template.name,
        category: template.category,
        description: template.description,
        style: template.style,
        tags: template.tags,
        premium: template.premium,
        resolution: template.resolution
      }))
    });
  } catch (error) {
    console.error('Background templates error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get background templates'
    });
  }
});

app.get('/api/backgrounds/templates/:category', async (req, res) => {
  try {
    const { category } = req.params;
    const templates = backgroundService.getTemplatesByCategory(category);

    res.json({
      success: true,
      category,
      templates: templates.map(template => ({
        id: template.id,
        name: template.name,
        description: template.description,
        style: template.style,
        tags: template.tags,
        premium: template.premium,
        resolution: template.resolution
      }))
    });
  } catch (error) {
    console.error('Background category error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get background templates for category'
    });
  }
});

app.post('/api/backgrounds/generate/:templateId', async (req, res) => {
  try {
    const { templateId } = req.params;
    const background = await backgroundService.generateBackground(templateId);

    res.json({
      success: true,
      background: {
        id: background.id,
        templateId: background.templateId,
        imageUrl: background.imageUrl,
        status: background.status,
        createdAt: background.createdAt,
        generationTime: background.generationTime,
        resolution: background.resolution,
        qualityScore: background.qualityScore
      }
    });
  } catch (error) {
    console.error('Background generation error:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Background generation failed'
    });
  }
});

app.post('/api/backgrounds/generate-batch', async (req, res) => {
  try {
    const { templateIds, priority = 'normal', quality = 'standard' } = req.body;

    if (!Array.isArray(templateIds) || templateIds.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'templateIds array is required'
      });
    }

    const result = await backgroundService.generateBackgroundsBatch({
      templateIds,
      priority: priority as 'low' | 'normal' | 'high',
      quality: quality as 'standard' | 'high' | 'premium',
      includeVariations: false
    });

    return res.json({
      success: result.success,
      batchResult: {
        completed: result.completed,
        failed: result.failed,
        totalTime: result.totalTime,
        results: result.results.map(bg => ({
          id: bg.id,
          templateId: bg.templateId,
          imageUrl: bg.imageUrl,
          status: bg.status,
          generationTime: bg.generationTime,
          qualityScore: bg.qualityScore
        })),
        errors: result.errors
      }
    });
  } catch (error) {
    console.error('Batch background generation error:', error);
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Batch background generation failed'
    });
  }
});

app.get('/api/backgrounds/cache/stats', async (req, res) => {
  try {
    const cachedBackgrounds = await backgroundService.getCachedBackgrounds();
    const stats = await backgroundService.getBackgroundStats();

    res.json({
      success: true,
      backgroundCache: {
        cachedCount: cachedBackgrounds.length,
        stats,
        recentCached: cachedBackgrounds.slice(0, 10).map(({ key, entry }) => ({
          key,
          createdAt: entry.createdAt,
          accessCount: entry.accessCount,
          size: entry.size
        }))
      }
    });
  } catch (error) {
    console.error('Background cache stats error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get background cache statistics'
    });
  }
});

app.post('/api/backgrounds/cache/clear', async (req, res) => {
  try {
    const { category } = req.body;
    const deleted = await backgroundService.clearBackgroundCache(category);

    res.json({
      success: true,
      message: `Cleared ${deleted} cached backgrounds${category ? ` for category ${category}` : ' (all)'}`
    });
  } catch (error) {
    console.error('Background cache clear error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to clear background cache'
    });
  }
});

// Batch processing endpoints
app.post('/api/batch/create', async (req, res) => {
  try {
    const { requests, options = {} } = req.body;

    if (!Array.isArray(requests) || requests.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Requests array is required and must not be empty'
      });
    }

    // Validate each request
    for (const request of requests) {
      if (!request.userPhotoBase64 || !request.clothingItemsBase64 || !request.styleTemplate) {
        return res.status(400).json({
          success: false,
          error: 'Each request must have userPhotoBase64, clothingItemsBase64, and styleTemplate'
        });
      }
    }

    const jobId = await batchService.createBatchJob(requests, options);

    return res.json({
      success: true,
      jobId,
      message: `Batch job created with ${requests.length} operations`
    });
  } catch (error) {
    console.error('Batch creation error:', error);
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create batch job'
    });
  }
});

app.get('/api/batch/:jobId/status', async (req, res) => {
  try {
    const { jobId } = req.params;
    const status = await batchService.getBatchStatus(jobId);

    if (!status) {
      return res.status(404).json({
        success: false,
        error: 'Batch job not found'
      });
    }

    return res.json({
      success: true,
      batchStatus: status
    });
  } catch (error) {
    console.error('Batch status error:', error);
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get batch status'
    });
  }
});

app.get('/api/batch/:jobId/result', async (req, res) => {
  try {
    const { jobId } = req.params;
    const result = await batchService.getBatchResult(jobId);

    if (!result) {
      return res.status(404).json({
        success: false,
        error: 'Batch result not available (job may still be processing)'
      });
    }

    return res.json({
      success: true,
      batchResult: result
    });
  } catch (error) {
    console.error('Batch result error:', error);
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get batch result'
    });
  }
});

app.delete('/api/batch/:jobId', async (req, res) => {
  try {
    const { jobId } = req.params;
    const cancelled = await batchService.cancelBatchJob(jobId);

    if (!cancelled) {
      return res.status(404).json({
        success: false,
        error: 'Batch job not found or cannot be cancelled'
      });
    }

    return res.json({
      success: true,
      message: `Batch job ${jobId} cancelled`
    });
  } catch (error) {
    console.error('Batch cancellation error:', error);
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to cancel batch job'
    });
  }
});

app.get('/api/batch/stats', async (req, res) => {
  try {
    const stats = await batchService.getBatchStats();

    res.json({
      success: true,
      batchStats: stats
    });
  } catch (error) {
    console.error('Batch stats error:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get batch statistics'
    });
  }
});

app.post('/api/batch/cleanup', async (req, res) => {
  try {
    const { olderThanHours = 24 } = req.body;
    const cleanedCount = await batchService.cleanupOldJobs(olderThanHours);

    res.json({
      success: true,
      message: `Cleaned up ${cleanedCount} old batch jobs`
    });
  } catch (error) {
    console.error('Batch cleanup error:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to cleanup batch jobs'
    });
  }
});

// Monitoring endpoints
app.get('/api/monitoring/dashboard', async (req, res) => {
  try {
    const dashboardData = monitoringService.getDashboardData();

    res.json({
      success: true,
      monitoring: {
        dashboard: dashboardData,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('Monitoring dashboard error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get monitoring dashboard'
    });
  }
});

app.get('/api/monitoring/metrics', async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    const start = startDate ? new Date(startDate as string) : new Date(Date.now() - 60 * 60 * 1000); // Last hour
    const end = endDate ? new Date(endDate as string) : new Date();

    const report = monitoringService.getPerformanceReport(start, end);

    res.json({
      success: true,
      monitoring: {
        report,
        generatedAt: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('Monitoring metrics error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get monitoring metrics'
    });
  }
});

app.get('/api/monitoring/errors', async (req, res) => {
  try {
    const { limit = '50', service, severity } = req.query;

    let errors = monitoringService['errors'] || [];

    // Filter by service
    if (service) {
      errors = errors.filter(error => error.service === service);
    }

    // Filter by severity
    if (severity) {
      errors = errors.filter(error => error.severity === severity);
    }

    // Limit results
    const limitNum = parseInt(limit as string, 10);
    errors = errors.slice(-limitNum);

    res.json({
      success: true,
      monitoring: {
        errors: errors.map(error => ({
          id: error.id,
          timestamp: error.timestamp,
          service: error.service,
          errorType: error.errorType,
          errorMessage: error.errorMessage,
          severity: error.severity,
          resolved: error.resolved
        })),
        total: errors.length
      }
    });
  } catch (error) {
    console.error('Monitoring errors error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get monitoring errors'
    });
  }
});

app.get('/api/monitoring/alerts', async (req, res) => {
  try {
    const activeAlerts = Array.from(monitoringService['activeAlerts']?.values() || []);

    res.json({
      success: true,
      monitoring: {
        activeAlerts,
        total: activeAlerts.length
      }
    });
  } catch (error) {
    console.error('Monitoring alerts error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get monitoring alerts'
    });
  }
});

app.get('/api/monitoring/services', async (req, res) => {
  try {
    const systemStatus = monitoringService.getSystemStatus();

    res.json({
      success: true,
      monitoring: {
        services: systemStatus.metrics.services,
        overallStatus: systemStatus.healthy ? 'healthy' : 'degraded'
      }
    });
  } catch (error) {
    console.error('Monitoring services error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get monitoring services status'
    });
  }
});

app.post('/api/monitoring/errors/:errorId/resolve', async (req, res) => {
  try {
    const { errorId } = req.params;
    const { resolution } = req.body;

    // In a real implementation, this would update the error record
    console.log(`Resolving error ${errorId}: ${resolution}`);

    res.json({
      success: true,
      message: `Error ${errorId} resolved`
    });
  } catch (error) {
    console.error('Error resolution error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to resolve error'
    });
  }
});

// Error handling middleware with monitoring integration
app.use((error: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  // Log error to monitoring service
  monitoringService.logError(error, {
    service: 'api',
    endpoint: req.path,
    userId: (req as any).userId,
    requestData: {
      method: req.method,
      url: req.url,
      body: req.body,
      headers: req.headers
    },
    userAgent: req.get('User-Agent'),
    ipAddress: req.ip
  });

  console.error('Unhandled error:', error);
  res.status(500).json({
    success: false,
    error: 'Internal server error',
    timestamp: new Date().toISOString()
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found',
    timestamp: new Date().toISOString()
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Secure FashAI Backend Server running on port ${PORT}`);
  console.log(`📊 Health check available at: http://localhost:${PORT}/health`);
  console.log(`📈 API status available at: http://localhost:${PORT}/api/status`);
  console.log(`🔐 Environment: ${process.env.NODE_ENV || 'development'}`);
});

// Graceful shutdown
const gracefulShutdown = (signal: string) => {
  console.log(`🛑 ${signal} received, shutting down gracefully`);

  // Stop accepting new connections
  app.emit('close');

  // Cleanup services
  try {
    generationService.destroy();
    backgroundService.destroy();
    batchService.destroy();
    monitoringService.destroy();
    console.log('✅ Services cleaned up');
  } catch (error) {
    console.error('❌ Error during service cleanup:', error);
  }

  // Close server
  server.close(() => {
    console.log('✅ HTTP server closed');
    process.exit(0);
  });

  // Force exit after 10 seconds
  setTimeout(() => {
    console.error('⚠️ Could not close connections in time, forcefully shutting down');
    process.exit(1);
  }, 10000);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('💥 Uncaught Exception:', error);
  gracefulShutdown('UNCAUGHT_EXCEPTION');
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('💥 Unhandled Rejection at:', promise, 'reason:', reason);
  gracefulShutdown('UNHANDLED_REJECTION');
});

// Start server
const server = app.listen(PORT, () => {
  console.log(`🚀 Secure FashAI Backend Server running on port ${PORT}`);
  console.log(`📊 Health check available at: http://localhost:${PORT}/health`);
  console.log(`📈 API status available at: http://localhost:${PORT}/api/status`);
  console.log(`🔐 Environment: ${process.env.NODE_ENV || 'development'}`);
});

export default app;
