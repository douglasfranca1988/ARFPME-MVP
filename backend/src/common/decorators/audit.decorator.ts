import { SetMetadata } from '@nestjs/common';

export const AUDIT_KEY = 'audit';
export interface AuditOptions {
  entity: string;
  action: string;
  getEntityId?: (args: unknown[]) => string;
  getOldData?: (args: unknown[]) => Record<string, unknown>;
  getNewData?: (args: unknown[]) => Record<string, unknown>;
}

export const Audit = (options: AuditOptions) => SetMetadata(AUDIT_KEY, options);