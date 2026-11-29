import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    let message: string | string[] = 'Erro interno do servidor';
    let errorCode: string = 'INTERNAL_ERROR';
    let details: unknown = null;

    if (exception instanceof HttpException) {
      const exceptionResponse = exception.getResponse();
      message = exceptionResponse['message'] || exception.message;
      errorCode = exceptionResponse['errorCode'] || exception.name;
      details = exceptionResponse['details'] || null;
    } else if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      return this.handlePrismaError(exception, response, request);
    } else if (exception instanceof ZodError) {
      return this.handleZodError(exception, response, request);
    } else if (exception instanceof Error) {
      message = exception.message;
      errorCode = exception.name;
    }

    // Log error
    if (status >= 500) {
      this.logger.error(
        `${request.method} ${request.url} - ${status} - ${message}`,
        exception instanceof Error ? exception.stack : '',
      );
    } else {
      this.logger.warn(`${request.method} ${request.url} - ${status} - ${message}`);
    }

    const errorResponse = {
      success: false,
      statusCode: status,
      error: errorCode,
      message: Array.isArray(message) ? message : [message],
      details,
      path: request.url,
      timestamp: new Date().toISOString(),
    };

    response.status(status).json(errorResponse);
  }

  private handlePrismaError(
    exception: Prisma.PrismaClientKnownRequestError,
    response: Response,
    request: Request,
  ) {
    let status = HttpStatus.BAD_REQUEST;
    let message = 'Erro de validação';
    let errorCode = 'VALIDATION_ERROR';

    switch (exception.code) {
      case 'P2002': {
        // Unique constraint violation
        const fields = (exception.meta?.target as string[])?.join(', ') || 'campo';
        message = `Já existe um registro com este ${fields}`;
        errorCode = 'DUPLICATE_ENTRY';
        break;
      }
      case 'P2003': {
        // Foreign key constraint violation
        message = 'Referência inválida: registro relacionado não encontrado';
        errorCode = 'FOREIGN_KEY_VIOLATION';
        break;
      }
      case 'P2025': {
        // Record not found
        status = HttpStatus.NOT_FOUND;
        message = 'Registro não encontrado';
        errorCode = 'NOT_FOUND';
        break;
      }
      default:
        message = 'Erro no banco de dados';
        errorCode = 'DATABASE_ERROR';
    }

    this.logger.warn(`${request.method} ${request.url} - ${status} - ${message} (${exception.code})`);

    response.status(status).json({
      success: false,
      statusCode: status,
      error: errorCode,
      message: [message],
      details: { prismaCode: exception.code },
      path: request.url,
      timestamp: new Date().toISOString(),
    });
  }

  private handleZodError(
    exception: ZodError,
    response: Response,
    request: Request,
  ) {
    const status = HttpStatus.BAD_REQUEST;
    const errors = exception.errors.map((e) => ({
      field: e.path.join('.'),
      message: e.message,
      code: e.code,
    }));

    this.logger.warn(`${request.method} ${request.url} - ${status} - Validation error`);

    response.status(status).json({
      success: false,
      statusCode: status,
      error: 'VALIDATION_ERROR',
      message: 'Dados de entrada inválidos',
      details: errors,
      path: request.url,
      timestamp: new Date().toISOString(),
    });
  }
}