import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate, useLocation } from 'react-router-dom';
import { Lock, Eye, EyeOff, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';
import { cn } from '@/utils/cn';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '@/store/authStore';
import { useToast } from '@/hooks/use-toast';
import { LoginSchema, type LoginForm } from '@/utils/validators';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export function LoginPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuthStore();
  const { toast } = useToast();
  const [showPassword, setShowPassword] = useState(false);
  const [is2FA, setIs2FA] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const from = (location.state as { from?: Location })?.from?.pathname || '/dashboard';

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm<LoginForm>({
    resolver: zodResolver(LoginSchema),
    defaultValues: { email: '', password: '', twoFactorCode: '' },
  });

  const onSubmit = async (data: LoginForm) => {
    setIsLoading(true);
    try {
      await login(data.email, data.password, data.twoFactorCode);
      toast({
        title: t('auth.loginSuccess'),
        variant: 'success',
      });
      navigate(from, { replace: true });
    } catch (error: any) {
      if (error.response?.status === 401 && error.response?.data?.requires2FA) {
        setIs2FA(true);
        setValue('twoFactorCode', '');
        toast({
          title: t('auth.twoFactorRequired'),
          variant: 'warning',
        });
      } else {
        toast({
          title: t('auth.invalidCredentials'),
          variant: 'destructive',
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-secondary-50 px-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-xl bg-primary-600 mb-4">
            <span className="text-white font-bold text-2xl">A</span>
          </div>
          <h1 className="text-2xl font-bold text-secondary-900">ARFPME</h1>
          <p className="text-secondary-500 mt-1">Sistema de Gestão de Associados</p>
        </div>

        {/* Login Form */}
        <div className="card p-6">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div>
              <Label htmlFor="email">{t('auth.email')}</Label>
              <div className="relative mt-1">
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="usuario@arfpme.org.br"
                  {...register('email')}
                  disabled={isLoading}
                  aria-invalid={!!errors.email}
                />
                {errors.email && (
                  <p className="mt-1 text-sm text-danger-500">{errors.email.message}</p>
                )}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <Label htmlFor="password">{t('auth.password')}</Label>
                <a href="#" className="text-sm text-primary-600 hover:underline">
                  {t('auth.forgotPassword')}
                </a>
              </div>
              <div className="relative mt-1">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  {...register('password')}
                  disabled={isLoading}
                  aria-invalid={!!errors.password}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-secondary-400 hover:text-secondary-600"
                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
                {errors.password && (
                  <p className="mt-1 text-sm text-danger-500">{errors.password.message}</p>
                )}
              </div>
            </div>

            {is2FA && (
              <div className="animate-in">
                <Label htmlFor="twoFactorCode">{t('auth.twoFactorCode')}</Label>
                <div className="relative mt-1">
                  <Input
                    id="twoFactorCode"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="123456"
                    autoComplete="one-time-code"
                    {...register('twoFactorCode')}
                    disabled={isLoading}
                    aria-invalid={!!errors.twoFactorCode}
                  />
                  {errors.twoFactorCode && (
                    <p className="mt-1 text-sm text-danger-500">{errors.twoFactorCode.message}</p>
                  )}
                </div>
              </div>
            )}

            <Button
              type="submit"
              className="w-full"
              size="lg"
              disabled={isLoading}
            >
              {isLoading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                t('auth.login')
              )}
            </Button>
          </form>

          <div className="mt-6 text-center text-sm text-secondary-500">
            <p>{t('common.version') || 'v1.0.0'}</p>
            <p className="mt-1">ARFPME - Associação Recreativa dos Familiares dos Policiais Militares de Ecoporanga-ES</p>
          </div>
        </div>
      </div>
    </div>
  );
}