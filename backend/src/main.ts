import { NestFactory } from '@nestjs/core';
import { ValidationPipe, VersioningType } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { helmet } from 'helmet';
import compression from 'compression';
import * as cookieParser from 'cookie-parser';

import { AppModule } from './app.module';
import { PrismaService } from './shared/prisma/prisma.service';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    bufferLogs: true,
  });

  const configService = app.get(ConfigService);
  const port = configService.get<number>('PORT', 3000);
  const apiPrefix = configService.get<string>('API_PREFIX', 'api/v1');
  const frontendUrl = configService.get<string>('FRONTEND_URL', 'http://localhost:5173');
  const enableSwagger = configService.get<boolean>('ENABLE_SWAGGER', true);
  const nodeEnv = configService.get<string>('NODE_ENV', 'development');

  // Global prefix
  app.setGlobalPrefix(apiPrefix);

  // API Versioning
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: '1',
  });

  // Security middleware
  app.use(helmet({
    contentSecurityPolicy: nodeEnv === 'production' ? undefined : false,
    crossOriginEmbedderPolicy: false,
  }));
  app.use(compression());
  app.use(cookieParser());

  // CORS
  app.enableCors({
    origin: frontendUrl,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    exposedHeaders: ['X-Total-Count', 'X-Page-Count'],
  });

  // Global pipes
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
      disableErrorMessages: nodeEnv === 'production',
      validationError: {
        target: false,
        value: false,
      },
    }),
  );

  // Global filters
  app.useGlobalFilters(new HttpExceptionFilter());

  // Global interceptors
  app.useGlobalInterceptors(
    new LoggingInterceptor(),
    new TransformInterceptor(),
  );

  // Swagger Documentation
  if (enableSwagger) {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('ARFPME - API de Gestão de Associados')
      .setDescription(`
        Sistema de gestão de associados da ARFPME - Associação Recreativa dos Familiares dos Policiais Militares de Ecoporanga-ES.
        
        ## Autenticação
        Use o endpoint \`/auth/login\` para obter o token JWT. Inclua no header:
        \`Authorization: Bearer <token>\`
        
        ## Paginação
        Endpoints de listagem suportam:
        - \`page\` (default: 1)
        - \`limit\` (default: 20, max: 100)
        - \`sortBy\` e \`sortOrder\` (asc/desc)
        
        ## Filtros
        Use query parameters para filtrar. Ex: \`?status=ativo&categoria=TITULAR\`
      `)
      .setVersion('1.0.0')
      .setContact('ARFPME', 'https://arfpme.org.br', 'contato@arfpme.org.br')
      .addBearerAuth(
        {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          name: 'JWT',
          description: 'Enter JWT token',
          in: 'header',
        },
        'JWT-auth',
      )
      .addTag('Auth', 'Autenticação e autorização')
      .addTag('Users', 'Gerenciamento de usuários')
      .addTag('Associates', 'Cadastro e gestão de sócios')
      .addTag('Dependents', 'Cadastro e gestão de dependentes')
      .addTag('Plans', 'Planos e categorias de mensalidade')
      .addTag('Billings', 'Cobranças e mensalidades')
      .addTag('Payments', 'Pagamentos e baixas')
      .addTag('Reports', 'Relatórios e exportações')
      .addTag('Configuration', 'Configurações do sistema')
      .addTag('Audit', 'Log de auditoria')
      .addTag('LGPD', 'Conformidade LGPD')
      .build();

    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup(`${apiPrefix}/docs`, app, document, {
      swaggerOptions: {
        persistAuthorization: true,
        tagsSorter: 'alpha',
        operationsSorter: 'alpha',
      },
      customSiteTitle: 'ARFPME API Docs',
      customCss: `
        .swagger-ui .topbar { display: none }
        .swagger-ui .info .title { color: #1e3a8a; }
      `,
    });
  }

  // Enable graceful shutdown
  const prismaService = app.get(PrismaService);
  await prismaService.enableShutdownHooks(app);

  await app.listen(port, '0.0.0.0');

  console.log(`
╔══════════════════════════════════════════════════════════════╗
║  ARFPME - Sistema de Gestão de Associados                    ║
║  🚀 Server running on http://localhost:${port}/${apiPrefix}          ║
║  📚 API Docs: http://localhost:${port}/${apiPrefix}/docs              ║
║  🌍 Environment: ${nodeEnv}                                       ║
╚══════════════════════════════════════════════════════════════╝
  `);
}

bootstrap();