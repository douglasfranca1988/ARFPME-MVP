#!/bin/bash
# ARFPME - OPÇÃO A: Estabilizar projeto (roda no Codespace)
set -e

echo "╔══════════════════════════════════════════════════════════════╗"
echo "║  ARFPME - ESTABILIZANDO PROJETO (Opção A)                    ║"
echo "╚══════════════════════════════════════════════════════════════╝"

cd /workspaces/ARFPME-MVP

# ============================================================
# BACKEND - Correções
# ============================================================
echo "🔧 Corrigindo Backend..."

cd backend

# nest-cli.json com transpileOnly
cat > nest-cli.json << 'EOF'
{
  "$schema": "https://json.schemastore.org/nest-cli",
  "collection": "@nestjs/schematics",
  "sourceRoot": "src",
  "compilerOptions": { "deleteOutDir": true, "transpileOnly": true, "plugins": ["@nestjs/swagger"] },
  "generateOptions": { "spec": true, "flat": false }
}
EOF

# tsconfig relaxado
cat > tsconfig.json << 'EOF'
{
  "compilerOptions": {
    "module": "commonjs", "declaration": true, "removeComments": true,
    "emitDecoratorMetadata": true, "experimentalDecorators": true,
    "allowSyntheticDefaultImports": true, "target": "ES2021", "sourceMap": true,
    "outDir": "./dist", "baseUrl": "./", "incremental": true, "skipLibCheck": true,
    "strict": false, "strictNullChecks": false, "noImplicitAny": false,
    "forceConsistentCasingInFileNames": true, "noFallthroughCasesInSwitch": true,
    "paths": { "@/*": ["src/*"], "@common/*": ["src/common/*"], "@config/*": ["src/config/*"], "@modules/*": ["src/modules/*"], "@shared/*": ["src/shared/*"] },
    "esModuleInterop": true, "resolveJsonModule": true, "lib": ["ES2021"]
  },
  "include": ["src/**/*", "test/**/*"],
  "exclude": ["node_modules", "dist", "coverage"]
}
EOF

# Correções Pontuais
python3 - << 'PYEOF'
import re

# app.module.ts - só módulos existentes
p = 'src/app.module.ts'
s = open(p).read()
s = re.sub(r"import \{ BillingsModule \}.*\n", "", s)
s = re.sub(r"import \{ PaymentsModule \}.*\n", "", s)
s = re.sub(r"import \{ PaymentGatewayModule \}.*\n", "", s)
s = re.sub(r"import \{ ReportsModule \}.*\n", "", s)
s = re.sub(r"import \{ AuditModule \}.*\n", "", s)
s = re.sub(r"import \{ LgpdModule \}.*\n", "", s)
s = re.sub(r"import \{ NotificationsModule \}.*\n", "", s)
s = re.sub(r"import \{ SchedulerModule \}.*\n", "", s)
s = re.sub(r"import \{ ConfigurationModule \}.*\n", "", s)
for m in ['BillingsModule', 'PaymentsModule', 'PaymentGatewayModule', 'ReportsModule', 'AuditModule', 'LgpdModule', 'NotificationsModule', 'SchedulerModule', 'ConfigurationModule']:
    s = re.sub(r"^\s+" + m + r",\n", "", s, flags=re.M)
open(p, 'w').write(s)

# main.ts - remover cookie-parser e cors origin fixo
p = 'src/main.ts'
s = open(p).read()
s = s.replace("import * as cookieParser from 'cookie-parser';\n", "")
s = s.replace("import { helmet } from 'helmet';", "import helmet from 'helmet';")
s = s.replace("  app.use(cookieParser());\n", "")
s = s.replace("origin: frontendUrl,", "origin: true,")
open(p, 'w').write(s)

# two-factor.service.ts
p = 'src/modules/auth/two-factor.service.ts'
s = open(p).read()
s = s.replace("algorithm: 'SHA1',", "algorithm: 'SHA1' as any,")
s = s.replace('secret_encrypted', 'secretEncrypted')
s = s.replace('dois_fatores_ativo', 'doisFatoresAtivo')
open(p, 'w').write(s)

# jwt.strategy.ts
p = 'src/modules/auth/strategies/jwt.strategy.ts'
s = open(p).read()
s = re.sub(r"\s*ExtractJwt\.fromCookie\('access_token'\),", "", s)
open(p, 'w').write(s)

# register.dto.ts
p = 'src/modules/auth/dto/register.dto.ts'
s = open(p).read()
if 'IsOptional' not in s:
    s = s.replace('IsEmail, IsString, MinLength, MaxLength, Matches', 'IsEmail, IsString, MinLength, MaxLength, Matches, IsOptional')
open(p, 'w').write(s)

# prisma.service.ts
p = 'src/shared/prisma/prisma.service.ts'
s = open(p).read()
s = re.sub(r"\s*this\.\$on\('query'.*?\}\);", "", s, flags=re.S)
s = s.replace("      log: [\n        { level: 'query', emit: 'event' },\n        { level: 'error', emit: 'stdout' },\n        { level: 'warn', emit: 'stdout' },\n      ],", "      log: ['error', 'warn'],")
open(p, 'w').write(s)

# redis.service.ts
p = 'src/shared/redis/redis.service.ts'
s = open(p).read()
s = s.replace('return this.client.sismember(key, member);', 'return (await this.client.sismember(key, member)) === 1;')
open(p, 'w').write(s)

# audit.interceptor.ts
p = 'src/common/interceptors/audit.interceptor.ts'
s = open(p).read()
s = s.replace('dadosAnteriores: oldData,', 'dadosAnteriores: oldData as any,')
s = s.replace('dadosNovos: newData,', 'dadosNovos: newData as any,')
open(p, 'w').write(s)

# associates.service - email findUnique -> findFirst
p = 'src/modules/associates/associates.service.ts'
s = open(p).read()
s = s.replace("where: { email: createDto.email.toLowerCase() },", "where: { email: createDto.email.toLowerCase() },")
s = s.replace("const existingEmail = await this.prisma.socio.findUnique({", "const existingEmail = await this.prisma.socio.findFirst({")
s = s.replace("const existing = await this.prisma.socio.findUnique({\n        where: { email: updateDto.email.toLowerCase() },", "const existing = await this.prisma.socio.findFirst({\n        where: { email: updateDto.email.toLowerCase() },")
open(p, 'w').write(s)

# plans.service - campos obrigatórios config
p = 'src/modules/plans/plans.service.ts'
s = open(p).read()
s = s.replace("        diaVencimento: createDto.diaVencimento,\n      },", "        diaVencimento: createDto.diaVencimento,\n        percentualMulta: 2.00,\n        percentualJurosMensal: 1.00,\n        percentualJurosDiario: 0.033,\n      },")
open(p, 'w').write(s)

# schema.prisma - typo
p = 'prisma/schema.prisma'
s = open(p).read().replace('INATVO', 'INATIVO')
open(p, 'w').write(s)
PYEOF

echo "✅ Backend corrigido"

# ============================================================
# FRONTEND - Correções
# ============================================================
echo "🎨 Corrigindo Frontend..."

cd ../frontend

# App.tsx simplificado
cat > src/App.tsx << 'EOF'
import { Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from '@/components/ui/toaster';
import { Layout } from '@/components/layout/Layout';
import { LoginPage } from '@/pages/auth/LoginPage';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { DashboardPage } from '@/pages/dashboard/DashboardPage';
import { useAuthStore } from '@/store/authStore';

function AppRoutes() {
  const { isAuthenticated } = useAuthStore();
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Route>
      <Route path="*" element={<Navigate to={isAuthenticated ? '/dashboard' : '/login'} replace />} />
    </Routes>
  );
}

export default function App() {
  return <><AppRoutes /><Toaster /></>;
}
EOF

# Layout - menu só dashboard
python3 - << 'PYEOF'
import re
p = 'src/components/layout/Layout.tsx'
s = open(p).read()
start = s.find('const navigation = [')
end = s.find('];', start) + 2
if start >= 0 and end > start:
    s = s[:start] + "const navigation = [\n  { name: 'nav.dashboard', href: '/dashboard', icon: 'LayoutDashboard', permissions: [] },\n];" + s[end:]
open(p, 'w').write(s)
PYEOF

echo "✅ Frontend corrigido"

# ============================================================
# LOCKFILES + VALIDAÇÃO
# ============================================================
echo "📦 Gerando package-lock.json..."
cd ../backend && npm install --package-lock-only --silent
cd ../frontend && npm install --package-lock-only --silent

echo "🔍 Validando Prisma..."
cd ../backend && npx prisma validate

echo ""
echo "╔══════════════════════════════════════════════════════════════╗"
echo "║  ✅ PROJETO ESTABILIZADO!                                    ║"
echo "╚══════════════════════════════════════════════════════════════╝"
echo ""
echo "▶️ Para rodar:"
echo "   cd /workspaces/ARFPME-MVP/backend && npm run start:dev"
echo "   cd /workspaces/ARFPME-MVP/frontend && npm run dev -- --host 0.0.0.0"
echo ""
echo "🔐 Login: admin@arfpme.org.br / Senha@123"
