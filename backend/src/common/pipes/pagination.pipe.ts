import { PipeTransform, Injectable, ArgumentMetadata, BadRequestException } from '@nestjs/common';

export interface PaginationParams {
  page: number;
  limit: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

@Injectable()
export class PaginationPipe implements PipeTransform<any, PaginationParams> {
  private readonly defaultLimit = 20;
  private readonly maxLimit = 100;

  transform(value: any, metadata: ArgumentMetadata): PaginationParams {
    const page = Math.max(1, parseInt(value.page, 10) || 1);
    const limit = Math.min(this.maxLimit, Math.max(1, parseInt(value.limit, 10) || this.defaultLimit));
    const sortBy = value.sortBy || 'criadoEm';
    const sortOrder = value.sortOrder === 'asc' ? 'asc' : 'desc';

    return { page, limit, sortBy, sortOrder };
  }
}

export interface PaginatedResult<T> {
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

export function paginate<T>(
  data: T[],
  total: number,
  page: number,
  limit: number,
): PaginatedResult<T> {
  const totalPages = Math.ceil(total / limit);
  return {
    data,
    meta: {
      total,
      page,
      limit,
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1,
    },
  };
}