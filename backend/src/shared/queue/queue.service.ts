import { Injectable, OnModuleInit } from '@nestjs/common';
import { Queue, Worker, Job } from 'bullmq';
import { InjectQueue } from '@nestjs/bullmq';
import { ConfigService } from '@nestjs/config';

export type QueueName = 'billings' | 'payments' | 'notifications' | 'reports' | 'webhooks' | 'maintenance';

export interface BillingJobData {
  competenciaId: string;
  socioIds?: string[];
  generatedById: string;
}

export interface PaymentJobData {
  pagamentoId: string;
  action: 'confirm' | 'cancel' | 'refund';
}

export interface NotificationJobData {
  type: 'email' | 'whatsapp' | 'both';
  templateId: string;
  recipientIds: string[];
  variables: Record<string, unknown>;
  socioId?: string;
}

export interface ReportJobData {
  reportType: string;
  filters: Record<string, unknown>;
  format: 'pdf' | 'excel' | 'csv';
  requestedById: string;
}

export interface WebhookJobData {
  webhookEventId: string;
  gatewayId: string;
}

export interface MaintenanceJobData {
  action: 'cleanup_sessions' | 'update_statuses' | 'generate_billings' | 'send_reminders' | 'backup';
  params?: Record<string, unknown>;
}

@Injectable()
export class QueueService implements OnModuleInit {
  constructor(
    @InjectQueue('billings') private readonly billingsQueue: Queue,
    @InjectQueue('payments') private readonly paymentsQueue: Queue,
    @InjectQueue('notifications') private readonly notificationsQueue: Queue,
    @InjectQueue('reports') private readonly reportsQueue: Queue,
    @InjectQueue('webhooks') private readonly webhooksQueue: Queue,
    @InjectQueue('maintenance') private readonly maintenanceQueue: Queue,
    private configService: ConfigService,
  ) {}

  async onModuleInit() {
    // Setup queue event listeners for monitoring
    this.setupQueueListeners();
  }

  private setupQueueListeners() {
    const queues = [
      this.billingsQueue,
      this.paymentsQueue,
      this.notificationsQueue,
      this.reportsQueue,
      this.webhooksQueue,
      this.maintenanceQueue,
    ];

    for (const queue of queues) {
      queue.on('error', (err) => {
        console.error(`Queue ${queue.name} error:`, err);
      });

      queue.on('waiting', (jobId) => {
        console.debug(`Job ${jobId} waiting in ${queue.name}`);
      });

      queue.on('active', (job) => {
        console.debug(`Job ${job.id} started in ${queue.name}`);
      });

      queue.on('completed', (job) => {
        console.debug(`Job ${job.id} completed in ${queue.name}`);
      });

      queue.on('failed', (job, err) => {
        console.error(`Job ${job?.id} failed in ${queue.name}:`, err);
      });
    }
  }

  // Billing jobs
  async addBillingJob(data: BillingJobData, options?: { delay?: number; priority?: number }) {
    return this.billingsQueue.add('generate-monthly-billings', data, {
      delay: options?.delay,
      priority: options?.priority ?? 0,
    });
  }

  async addBillingReminderJob(data: { cobrancaId: string; reminderType: 'before' | 'on_due' | 'after' }, options?: { delay?: number }) {
    return this.billingsQueue.add('send-billing-reminder', data, {
      delay: options?.delay,
    });
  }

  // Payment jobs
  async addPaymentJob(data: PaymentJobData) {
    return this.paymentsQueue.add('process-payment', data);
  }

  async addPaymentWebhookJob(data: WebhookJobData) {
    return this.paymentsQueue.add('process-webhook', data);
  }

  // Notification jobs
  async addNotificationJob(data: NotificationJobData) {
    return this.notificationsQueue.add('send-notification', data, {
      attempts: 5,
      backoff: {
        type: 'exponential',
        delay: 2000,
      },
    });
  }

  async addBulkNotificationJob(data: NotificationJobData) {
    return this.notificationsQueue.add('send-bulk-notification', data);
  }

  // Report jobs
  async addReportJob(data: ReportJobData) {
    return this.reportsQueue.add('generate-report', data, {
      attempts: 2,
    });
  }

  // Webhook jobs
  async addWebhookJob(data: WebhookJobData) {
    return this.webhooksQueue.add('process-webhook', data, {
      attempts: 5,
      backoff: {
        type: 'exponential',
        delay: 5000,
      },
    });
  }

  // Maintenance jobs
  async addMaintenanceJob(data: MaintenanceJobData) {
    return this.maintenanceQueue.add('maintenance-task', data);
  }

  // Scheduled jobs (recurring)
  async setupRecurringJobs() {
    // Generate monthly billings on the 1st of each month at 2 AM
    await this.maintenanceQueue.add(
      'generate-monthly-billings',
      { action: 'generate_billings' },
      {
        repeat: { pattern: '0 2 1 * *' }, // Cron: at 02:00 on day 1 of month
        jobId: 'monthly-billings-generation',
      }
    );

    // Send billing reminders daily at 9 AM
    await this.maintenanceQueue.add(
      'send-daily-reminders',
      { action: 'send_reminders' },
      {
        repeat: { pattern: '0 9 * * *' }, // Daily at 9 AM
        jobId: 'daily-reminders',
      }
    );

    // Update overdue statuses daily at midnight
    await this.maintenanceQueue.add(
      'update-overdue-statuses',
      { action: 'update_statuses' },
      {
        repeat: { pattern: '0 0 * * *' }, // Daily at midnight
        jobId: 'update-overdue-statuses',
      }
    );

    // Cleanup old sessions daily at 3 AM
    await this.maintenanceQueue.add(
      'cleanup-sessions',
      { action: 'cleanup_sessions' },
      {
        repeat: { pattern: '0 3 * * *' }, // Daily at 3 AM
        jobId: 'cleanup-sessions',
      }
    );

    // Backup daily at 2:30 AM
    await this.maintenanceQueue.add(
      'backup-database',
      { action: 'backup' },
      {
        repeat: { pattern: '30 2 * * *' }, // Daily at 2:30 AM
        jobId: 'backup-database',
      }
    );
  }

  // Queue management
  async getQueueStats(queueName: QueueName) {
    const queue = this.getQueue(queueName);
    const [waiting, active, completed, failed, delayed] = await Promise.all([
      queue.getWaitingCount(),
      queue.getActiveCount(),
      queue.getCompletedCount(),
      queue.getFailedCount(),
      queue.getDelayedCount(),
    ]);

    return { waiting, active, completed, failed, delayed };
  }

  async pauseQueue(queueName: QueueName) {
    const queue = this.getQueue(queueName);
    await queue.pause();
  }

  async resumeQueue(queueName: QueueName) {
    const queue = this.getQueue(queueName);
    await queue.resume();
  }

  async cleanQueue(queueName: QueueName, gracePeriod = 24 * 60 * 60 * 1000) {
    const queue = this.getQueue(queueName);
    await queue.clean(gracePeriod, 100, 'completed');
    await queue.clean(gracePeriod, 100, 'failed');
  }

  private getQueue(queueName: QueueName): Queue {
    switch (queueName) {
      case 'billings':
        return this.billingsQueue;
      case 'payments':
        return this.paymentsQueue;
      case 'notifications':
        return this.notificationsQueue;
      case 'reports':
        return this.reportsQueue;
      case 'webhooks':
        return this.webhooksQueue;
      case 'maintenance':
        return this.maintenanceQueue;
      default:
        throw new Error(`Unknown queue: ${queueName}`);
    }
  }
}