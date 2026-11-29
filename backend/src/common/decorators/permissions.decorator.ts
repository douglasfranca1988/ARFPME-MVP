import { SetMetadata } from '@nestjs/common';
import { Permissao } from '@prisma/client';

export const PERMISSIONS_KEY = 'permissions';
export const RequirePermissions = (...permissions: Permissao['codigo'][]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);