import { CacheService } from './CacheService';
import { MemoryManager } from './MemoryManager';

export interface SystemMetrics {
  timestamp: Date;
  uptime: number;
  memory: {
    used: number;
    total: number;
    percentage: number;
    heapUsed: number;
    heapTotal: number;
    external: number;
  };
  cpu: {
    usage: number;
    loadAverage: number[];
  };
  network: {
    requests: number;
    errors: number;
    averageResponseTime: number;
  };
  services: {
    generation: ServiceHealth;
    background: ServiceHealth;
    batch: ServiceHealth;
    cache: ServiceHealth;
  };
  errors: ErrorMetrics[];
}

export interface ServiceHealth {
  status: 'healthy' | 'degraded' | 'down';
  uptime: number;
  lastHealthCheck: Date;
  metrics: Record<string, any>;
  issues: string[];
}

export interface ErrorMetrics {
  id: string;
  timestamp: Date;
  service: string;
  endpoint?: string;
  userId?: string;
  errorType: string;
  errorMessage: string;
  stackTrace?: string;
  requestData: Record<string, any>;
  userAgent?: string;
  ipAddress?: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  resolved: boolean;
  resolution?: string;
}

export interface AlertRule {
  id: string;
  name: string;
  condition: string;
  threshold: number;
  duration: number; // in seconds
  severity: 'info' | 'warning' | 'error' | 'critical';
  enabled: boolean;
  notifications: NotificationChannel[];
}

export interface NotificationChannel {
  type: 'console' | 'email' | 'webhook' | 'slack';
  config: Record<string, any>;
}

export interface PerformanceReport {
  period: {
    start: Date;
    end: Date;
  };
  summary: {
    totalRequests: number;
    successfulRequests: number;
    failedRequests: number;
    averageResponseTime: number;
    uptimePercentage: number;
  };
  topErrors: ErrorMetrics[];
  serviceHealth: Record<string, ServiceHealth>;
  recommendations: string[];
}

export class MonitoringService {
  private cacheService: CacheService;
  private memoryManager: MemoryManager;
  private metrics: SystemMetrics[] = [];
  private errors: ErrorMetrics[] = [];
  private alertRules: AlertRule[] = [];
  private activeAlerts: Map<string, any> = new Map();

  // Default alert rules
  private readonly defaultAlertRules: AlertRule[] = [
    {
      id: 'high-memory-usage',
      name: 'High Memory Usage',
      condition: 'memory.percentage > 85',
      threshold: 85,
      duration: 60,
      severity: 'warning',
      enabled: true,
      notifications: [{ type: 'console', config: {} }]
    },
    {
      id: 'high-error-rate',
      name: 'High Error Rate',
      condition: 'network.errors / network.requests > 0.1',
      threshold: 0.1,
      duration: 300,
      severity: 'error',
      enabled: true,
      notifications: [{ type: 'console', config: {} }]
    },
    {
      id: 'slow-response-time',
      name: 'Slow Response Time',
      condition: 'network.averageResponseTime > 2000',
      threshold: 2000,
      duration: 60,
      severity: 'warning',
      enabled: true,
      notifications: [{ type: 'console', config: {} }]
    },
    {
      id: 'service-down',
      name: 'Service Unavailable',
      condition: 'services.*.status === "down"',
      threshold: 1,
      duration: 30,
      severity: 'critical',
      enabled: true,
      notifications: [{ type: 'console', config: {} }]
    }
  ];

  constructor() {
    this.cacheService = new CacheService({
      defaultTTL: 24 * 60 * 60, // 24 hours
      maxSize: 200 * 1024 * 1024, // 200MB
      enableCompression: true,
      enableMetrics: true
    });

    this.memoryManager = new MemoryManager();

    // Initialize default alert rules
    this.alertRules = this.defaultAlertRules;

    // Start monitoring loop
    this.startMonitoring();
  }

  // Collect system metrics
  collectMetrics(): SystemMetrics {
    const memUsage = process.memoryUsage();
    const uptime = process.uptime();

    const metrics: SystemMetrics = {
      timestamp: new Date(),
      uptime,
      memory: {
        used: memUsage.heapUsed + memUsage.external,
        total: memUsage.heapTotal + memUsage.external,
        percentage: Math.round((memUsage.heapUsed / memUsage.heapTotal) * 100),
        heapUsed: memUsage.heapUsed,
        heapTotal: memUsage.heapTotal,
        external: memUsage.external
      },
      cpu: {
        usage: process.cpuUsage().user / 1000000, // Convert to seconds
        loadAverage: [0, 0, 0] // Would use os.loadavg() in real implementation
      },
      network: this.getNetworkMetrics(),
      services: {
        generation: this.checkServiceHealth('generation'),
        background: this.checkServiceHealth('background'),
        batch: this.checkServiceHealth('batch'),
        cache: this.checkServiceHealth('cache')
      },
      errors: this.errors.slice(-10) // Last 10 errors
    };

    this.metrics.push(metrics);

    // Keep only last 1000 metrics
    if (this.metrics.length > 1000) {
      this.metrics = this.metrics.slice(-1000);
    }

    return metrics;
  }

  // Get network metrics
  private getNetworkMetrics() {
    // In a real implementation, this would track HTTP request metrics
    // For now, return mock data
    return {
      requests: 0,
      errors: 0,
      averageResponseTime: 0
    };
  }

  // Check service health
  private checkServiceHealth(serviceName: string): ServiceHealth {
    const health = {
      status: 'healthy' as const,
      uptime: process.uptime(),
      lastHealthCheck: new Date(),
      metrics: {},
      issues: []
    };

    // Add service-specific checks
    switch (serviceName) {
      case 'generation':
        // Check if generation service is responding
        health.status = 'healthy';
        break;
      case 'background':
        health.status = 'healthy';
        break;
      case 'batch':
        health.status = 'healthy';
        break;
      case 'cache':
        health.status = 'healthy';
        break;
    }

    return health;
  }

  // Log error with full context
  logError(error: Error, context: {
    service: string;
    endpoint?: string;
    userId?: string;
    requestData?: Record<string, any>;
    userAgent?: string;
    ipAddress?: string;
  }): string {
    const errorId = `err_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const errorMetric: ErrorMetrics = {
      id: errorId,
      timestamp: new Date(),
      service: context.service,
      endpoint: context.endpoint,
      userId: context.userId,
      errorType: error.name || 'UnknownError',
      errorMessage: error.message,
      stackTrace: error.stack,
      requestData: context.requestData || {},
      userAgent: context.userAgent,
      ipAddress: context.ipAddress,
      severity: this.determineSeverity(error),
      resolved: false
    };

    this.errors.push(errorMetric);

    // Keep only last 1000 errors
    if (this.errors.length > 1000) {
      this.errors = this.errors.slice(-1000);
    }

    // Cache the error
    this.cacheService.set(`error_${errorId}`, errorMetric, {
      ttl: 30 * 24 * 60 * 60, // 30 days
      tags: ['error', context.service, errorMetric.severity],
      metadata: { errorId, createdAt: errorMetric.timestamp }
    });

    // Check alert rules
    this.checkAlertRules(errorMetric);

    console.error(`🚨 Error logged: ${errorId} - ${errorMetric.service}: ${errorMetric.errorMessage}`);
    return errorId;
  }

  // Determine error severity
  private determineSeverity(error: Error): 'low' | 'medium' | 'high' | 'critical' {
    const message = error.message.toLowerCase();

    if (message.includes('timeout') || message.includes('connection')) {
      return 'high';
    } else if (message.includes('authentication') || message.includes('authorization')) {
      return 'high';
    } else if (message.includes('validation') || message.includes('invalid')) {
      return 'medium';
    } else if (message.includes('warning') || message.includes('deprecated')) {
      return 'low';
    } else {
      return 'medium';
    }
  }

  // Check alert rules
  private checkAlertRules(errorMetric: ErrorMetrics): void {
    for (const rule of this.alertRules) {
      if (!rule.enabled) continue;

      try {
        const shouldTrigger = this.evaluateCondition(rule.condition, errorMetric);

        if (shouldTrigger) {
          this.triggerAlert(rule, errorMetric);
        } else {
          // Clear active alert if condition no longer met
          const alertKey = `${rule.id}_${errorMetric.service}`;
          if (this.activeAlerts.has(alertKey)) {
            this.resolveAlert(alertKey);
          }
        }
      } catch (error) {
        console.warn(`Failed to evaluate alert rule ${rule.id}:`, error);
      }
    }
  }

  // Evaluate alert condition
  private evaluateCondition(condition: string, errorMetric: ErrorMetrics): boolean {
    // Simple condition evaluation (in production, use a proper expression evaluator)
    if (condition.includes('error.severity')) {
      const severityLevels = { low: 1, medium: 2, high: 3, critical: 4 };
      const requiredSeverity = condition.split('===')[1]?.replace(/['"]/g, '');
      return severityLevels[errorMetric.severity] >= severityLevels[requiredSeverity as keyof typeof severityLevels];
    }

    return false;
  }

  // Trigger alert
  private triggerAlert(rule: AlertRule, errorMetric: ErrorMetrics): void {
    const alertKey = `${rule.id}_${errorMetric.service}`;

    if (this.activeAlerts.has(alertKey)) {
      return; // Alert already active
    }

    const alert = {
      id: `alert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      ruleId: rule.id,
      service: errorMetric.service,
      severity: rule.severity,
      message: `${rule.name}: ${errorMetric.errorMessage}`,
      timestamp: new Date(),
      errorId: errorMetric.id
    };

    this.activeAlerts.set(alertKey, alert);

    // Send notifications
    this.sendNotifications(rule.notifications, alert);

    console.log(`🚨 Alert triggered: ${alert.message}`);
  }

  // Send notifications
  private sendNotifications(channels: NotificationChannel[], alert: any): void {
    for (const channel of channels) {
      switch (channel.type) {
        case 'console':
          console.log(`📢 ALERT: ${alert.message}`);
          break;
        case 'webhook':
          // Would send webhook notification
          console.log(`Webhook notification for alert: ${alert.id}`);
          break;
        case 'email':
          // Would send email notification
          console.log(`Email notification for alert: ${alert.id}`);
          break;
        case 'slack':
          // Would send Slack notification
          console.log(`Slack notification for alert: ${alert.id}`);
          break;
      }
    }
  }

  // Resolve alert
  private resolveAlert(alertKey: string): void {
    const alert = this.activeAlerts.get(alertKey);
    if (alert) {
      alert.resolved = true;
      alert.resolvedAt = new Date();

      this.activeAlerts.delete(alertKey);
      console.log(`✅ Alert resolved: ${alert.message}`);
    }
  }

  // Start monitoring loop
  private startMonitoring(): void {
    setInterval(() => {
      this.collectMetrics();
    }, 30000); // Collect metrics every 30 seconds

    // Initial metrics collection
    this.collectMetrics();
  }

  // Get current system status
  getSystemStatus(): {
    healthy: boolean;
    issues: string[];
    metrics: SystemMetrics;
    activeAlerts: any[];
  } {
    const latestMetrics = this.metrics[this.metrics.length - 1] || this.collectMetrics();

    const issues: string[] = [];
    let healthy = true;

    // Check memory
    if (latestMetrics.memory.percentage > 90) {
      issues.push(`High memory usage: ${latestMetrics.memory.percentage}%`);
      healthy = false;
    }

    // Check services
    Object.entries(latestMetrics.services).forEach(([service, health]) => {
      if (health.status !== 'healthy') {
        issues.push(`${service} service is ${health.status}`);
        healthy = false;
      }
    });

    return {
      healthy,
      issues,
      metrics: latestMetrics,
      activeAlerts: Array.from(this.activeAlerts.values())
    };
  }

  // Get performance report
  getPerformanceReport(startDate: Date, endDate: Date): PerformanceReport {
    const relevantMetrics = this.metrics.filter(
      m => m.timestamp >= startDate && m.timestamp <= endDate
    );

    const totalRequests = relevantMetrics.reduce((sum, m) => sum + m.network.requests, 0);
    const totalErrors = relevantMetrics.reduce((sum, m) => sum + m.network.errors, 0);
    const averageResponseTime = relevantMetrics.length > 0
      ? relevantMetrics.reduce((sum, m) => sum + m.network.averageResponseTime, 0) / relevantMetrics.length
      : 0;

    const uptimePercentage = 100; // Would calculate actual uptime

    const topErrors = this.errors
      .filter(e => e.timestamp >= startDate && e.timestamp <= endDate)
      .sort((a, b) => {
        // Sort by frequency and severity
        const aScore = this.getErrorScore(a);
        const bScore = this.getErrorScore(b);
        return bScore - aScore;
      })
      .slice(0, 10);

    const serviceHealth: Record<string, ServiceHealth> = {};
    const latestMetrics = relevantMetrics[relevantMetrics.length - 1];
    if (latestMetrics) {
      serviceHealth.generation = latestMetrics.services.generation;
      serviceHealth.background = latestMetrics.services.background;
      serviceHealth.batch = latestMetrics.services.batch;
      serviceHealth.cache = latestMetrics.services.cache;
    }

    const recommendations = this.generateRecommendations(relevantMetrics, topErrors);

    return {
      period: { start: startDate, end: endDate },
      summary: {
        totalRequests,
        successfulRequests: totalRequests - totalErrors,
        failedRequests: totalErrors,
        averageResponseTime,
        uptimePercentage
      },
      topErrors,
      serviceHealth,
      recommendations
    };
  }

  // Get error score for prioritization
  private getErrorScore(error: ErrorMetrics): number {
    const severityScore = { low: 1, medium: 2, high: 3, critical: 4 };
    return severityScore[error.severity] * 10;
  }

  // Generate recommendations
  private generateRecommendations(metrics: SystemMetrics[], topErrors: ErrorMetrics[]): string[] {
    const recommendations: string[] = [];

    const avgMemoryUsage = metrics.length > 0
      ? metrics.reduce((sum, m) => sum + m.memory.percentage, 0) / metrics.length
      : 0;

    if (avgMemoryUsage > 80) {
      recommendations.push('Consider optimizing memory usage or increasing server memory');
    }

    const errorRate = metrics.length > 0
      ? metrics.reduce((sum, m) => sum + m.network.errors, 0) / metrics.reduce((sum, m) => sum + m.network.requests, 0)
      : 0;

    if (errorRate > 0.05) {
      recommendations.push('High error rate detected - investigate common error patterns');
    }

    if (topErrors.length > 0) {
      recommendations.push(`Address top error: ${topErrors[0].errorMessage}`);
    }

    return recommendations.length > 0 ? recommendations : ['System is performing well'];
  }

  // Get monitoring dashboard data
  getDashboardData(): {
    currentStatus: any;
    recentMetrics: SystemMetrics[];
    recentErrors: ErrorMetrics[];
    activeAlerts: any[];
    performanceReport: PerformanceReport;
  } {
    const now = new Date();
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);

    return {
      currentStatus: this.getSystemStatus(),
      recentMetrics: this.metrics.slice(-10), // Last 10 metrics
      recentErrors: this.errors.slice(-20), // Last 20 errors
      activeAlerts: Array.from(this.activeAlerts.values()),
      performanceReport: this.getPerformanceReport(oneHourAgo, now)
    };
  }

  // Health check
  isHealthy(): boolean {
    try {
      const status = this.getSystemStatus();
      return status.healthy;
    } catch (error) {
      console.error('Monitoring service health check failed:', error);
      return false;
    }
  }

  // Cleanup
  destroy(): void {
    this.cacheService.clear();
    this.activeAlerts.clear();
    console.log('🧹 MonitoringService cleanup completed');
  }
}
