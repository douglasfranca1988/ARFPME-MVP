import { Injectable, OnModuleInit, Logger, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand, CreateBucketCommand, HeadBucketCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { v4 as uuidv4 } from 'uuid';
import * as path from 'path';

@Injectable()
export class StorageService implements OnModuleInit {
  private readonly logger = new Logger(StorageService.name);
  private s3Client: S3Client;
  private bucket: string;
  private readonly allowedMimeTypes: string[];
  private readonly maxFileSize: number;

  constructor(private configService: ConfigService) {
    const storageConfig = this.configService.get('storage');
    const uploadConfig = this.configService.get('upload');

    this.bucket = storageConfig.bucket;
    this.allowedMimeTypes = uploadConfig.allowedMimeTypes;
    this.maxFileSize = uploadConfig.maxFileSizeMB * 1024 * 1024;

    this.s3Client = new S3Client({
      region: storageConfig.region,
      endpoint: `http${storageConfig.useSSL ? 's' : ''}://${storageConfig.endpoint}`,
      credentials: {
        accessKeyId: storageConfig.accessKey,
        secretAccessKey: storageConfig.secretKey,
      },
      forcePathStyle: true, // Required for MinIO
    });
  }

  async onModuleInit() {
    await this.ensureBucketExists();
  }

  private async ensureBucketExists() {
    try {
      await this.s3Client.send(new HeadBucketCommand({ Bucket: this.bucket }));
      this.logger.log(`Bucket ${this.bucket} exists`);
    } catch {
      await this.s3Client.send(new CreateBucketCommand({ Bucket: this.bucket }));
      this.logger.log(`Bucket ${this.bucket} created`);
    }
  }

  validateFile(file: Express.Multer.File): void {
    if (!this.allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException(
        `File type ${file.mimetype} not allowed. Allowed: ${this.allowedMimeTypes.join(', ')}`,
      );
    }

    if (file.size > this.maxFileSize) {
      throw new BadRequestException(
        `File size ${file.size} bytes exceeds maximum ${this.maxFileSize} bytes (${this.maxFileSize / 1024 / 1024}MB)`,
      );
    }
  }

  generateKey(folder: string, originalName: string): string {
    const ext = path.extname(originalName).toLowerCase();
    const uniqueName = `${uuidv4()}${ext}`;
    return `${folder}/${new Date().getFullYear()}/${String(new Date().getMonth() + 1).padStart(2, '0')}/${uniqueName}`;
  }

  async uploadFile(
    file: Express.Multer.File,
    folder: string = 'uploads',
  ): Promise<{ key: string; url: string; size: number; mimetype: string }> {
    this.validateFile(file);

    const key = this.generateKey(folder, file.originalname);

    await this.s3Client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: file.buffer,
        ContentType: file.mimetype,
        Metadata: {
          originalName: file.originalname,
          uploadedAt: new Date().toISOString(),
        },
      }),
    );

    const url = await this.getFileUrl(key);

    this.logger.log(`File uploaded: ${key} (${file.size} bytes)`);

    return {
      key,
      url,
      size: file.size,
      mimetype: file.mimetype,
    };
  }

  async uploadBuffer(
    buffer: Buffer,
    fileName: string,
    mimeType: string,
    folder: string = 'uploads',
  ): Promise<{ key: string; url: string; size: number }> {
    if (buffer.length > this.maxFileSize) {
      throw new BadRequestException('File size exceeds maximum allowed');
    }

    const key = this.generateKey(folder, fileName);

    await this.s3Client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: buffer,
        ContentType: mimeType,
        Metadata: {
          originalName: fileName,
          uploadedAt: new Date().toISOString(),
        },
      }),
    );

    const url = await this.getFileUrl(key);

    return { key, url, size: buffer.length };
  }

  async getFileUrl(key: string, expiresIn = 3600): Promise<string> {
    const command = new GetObjectCommand({
      Bucket: this.bucket,
      Key: key,
    });
    return getSignedUrl(this.s3Client, command, { expiresIn });
  }

  async getFileBuffer(key: string): Promise<Buffer> {
    const response = await this.s3Client.send(
      new GetObjectCommand({
        Bucket: this.bucket,
        Key: key,
      }),
    );

    const chunks: Uint8Array[] = [];
    for await (const chunk of response.Body as AsyncIterable<Uint8Array>) {
      chunks.push(chunk);
    }
    return Buffer.concat(chunks);
  }

  async deleteFile(key: string): Promise<void> {
    await this.s3Client.send(
      new DeleteObjectCommand({
        Bucket: this.bucket,
        Key: key,
      }),
    );
    this.logger.log(`File deleted: ${key}`);
  }

  async fileExists(key: string): Promise<boolean> {
    try {
      await this.s3Client.send(
        new HeadBucketCommand({ Bucket: this.bucket }),
      );
      // For MinIO, we need to try to get the object metadata
      await this.s3Client.send(
        new GetObjectCommand({
          Bucket: this.bucket,
          Key: key,
        }),
      );
      return true;
    } catch {
      return false;
    }
  }

  // Folder-specific helpers
  async uploadTermoAutorizacao(file: Express.Multer.File, socioId: string) {
    return this.uploadFile(file, `termos/socio-${socioId}`);
  }

  async uploadComprovantePagamento(file: Express.Multer.File, pagamentoId: string) {
    return this.uploadFile(file, `comprovantes/pagamento-${pagamentoId}`);
  }

  async uploadFotoSocio(file: Express.Multer.File, socioId: string) {
    return this.uploadFile(file, `fotos/socio-${socioId}`);
  }

  async uploadFotoDependente(file: Express.Multer.File, dependenteId: string) {
    return this.uploadFile(file, `fotos/dependente-${dependenteId}`);
  }

  async uploadRelatorio(buffer: Buffer, fileName: string, reportType: string) {
    return this.uploadBuffer(buffer, fileName, 'application/pdf', `relatorios/${reportType}`);
  }
}