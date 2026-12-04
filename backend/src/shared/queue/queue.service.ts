import { Injectable } from '@nestjs/common';

export type QueueName = 'billings' | 'payments' | 'notifications' | 'reports' | 'webhooks' | 'maintenance';

@Injectable()
export class QueueService {}