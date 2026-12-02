import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength, MaxLength } from 'class-validator';

export class Verify2FADto {
  @ApiProperty({ example: '123456' })
  @IsString()
  @MinLength(6)
  @MaxLength(6)
  token: string;
}

export class Setup2FADto {
  @ApiProperty()
  @IsString()
  secret: string;

  @ApiProperty()
  @IsString()
  qrCodeUrl: string;

  @ApiProperty()
  @IsString()
  backupCodes: string[];
}