import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { AUDIT_KEY, AuditOptions } from '../decorators/audit.decorator';

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(
    private reflector: Reflector,
    private prisma: PrismaService,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest();
    const auditOptions = this.reflector.get<AuditOptions>(AUDIT_KEY, context.getHandler());

    if (!auditOptions) {
      return next.handle();
    }

    const userId = request.user?.sub;
    const ip = request.ip;
    const userAgent = request.headers['user-agent'];

    // Capture old data before the request if getter provided
    let oldData: Record<string, unknown> | undefined;
    if (auditOptions.getOldData) {
      try {
        oldData = auditOptions.getOldData(context.getArgs());
      } catch {
        // Ignore errors in getting old data
      }
    }

    return next.handle().pipe(
      tap(async (response) => {
        try {
          // Capture new data after the request if getter provided
          let newData: Record<string, unknown> | undefined;
          if (auditOptions.getNewData) {
            newData = auditOptions.getNewData(context.getArgs());
          }

          // Get entity ID
          let entityId: string;
          if (auditOptions.getEntityId) {
            entityId = auditOptions.getEntityId(context.getArgs());
          } else if (response && typeof response === 'object' && 'id' in response) {
            entityId = (response as { id: string }).id;
          } else {
            entityId = 'unknown';
          }

          await this.prisma.logAuditoria.create({
            data: {
              usuarioId: userId,
              entidade: auditOptions.entity,
              entidadeId: entityId,
              acao: auditOptions.action as any,
              dadosAnteriores: oldData as any,
              dadosNovos: newData as any,
              ip,
              userAgent,
            },
          });
        } catch (error) {
          // Log audit errors but don't fail the request
          console.error('Audit log error:', error);
        }
      }),
    );
  }
}