import { Injectable } from '@nestjs/common';

@Injectable()
export class StorageService {
  async uploadFile(file: any, folder: string = 'uploads') {
    return { key: `${folder}/file`, url: '', size: 0 };
  }
}