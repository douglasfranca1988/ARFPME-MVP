import { Injectable, NestInterceptor, ExecutionContext, CallHandler, Logger } from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { throwError } from 'rxjs';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger(LoggingInterceptor.name);

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest();
    const { method, url, ip, headers } = request;
    const userAgent = headers['user-agent'] || '';
    const userId = request.user?.sub || 'anonymous';
    const startTime = Date.now();

    this.logger.log(`→ ${method} ${url} - User: ${userId} - IP: ${ip} - UA: ${userAgent}`);

    return next.handle().pipe(
      tap(() => {
        const duration = Date.now() - startTime;
        this.logger.log(`← ${method} ${url} - ${duration}ms - User: ${userId}`);
      }),
      catchError((error) => {
        const duration = Date.now() - startTime;
        this.logger.error(`← ${method} ${url} - ${duration}ms - Error: ${error.message} - User: ${userId}`);
        return throwError(() => error);
      }),
    );
  }
}