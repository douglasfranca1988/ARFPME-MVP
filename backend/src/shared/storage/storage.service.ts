import { Injectable } from '@nestjs/common';
import { mkdir, writeFile } from 'fs/promises';
import { randomUUID } from 'crypto';
import { basename, join } from 'path';

@Injectable()
export class StorageService {
  async uploadFile(file: Express.Multer.File, folder = 'uploads') {
    const key = `${folder}/${randomUUID()}-${basename(file.originalname)}`;
    const directory = join(process.cwd(), 'uploads', folder);

    await mkdir(directory, { recursive: true });
    await writeFile(join(directory, key.split('/').pop()!), file.buffer);

    return {
      key,
      url: `/uploads/${key.split('/').map(encodeURIComponent).join('/')}`,
      size: file.size,
    };
  }

  uploadFotoSocio(file: Express.Multer.File, socioId: string) {
    return this.uploadFile(file, `socios/${socioId}/fotos`);
  }

  uploadTermoAutorizacao(file: Express.Multer.File, socioId: string) {
    return this.uploadFile(file, `socios/${socioId}/autorizacoes`);
  }

  uploadFotoDependente(file: Express.Multer.File, dependenteId: string) {
    return this.uploadFile(file, `dependentes/${dependenteId}/fotos`);
  }
}