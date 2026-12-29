import { Outlet, NavLink, useLocation } from 'react-router-dom';
import { useState } from 'react';
import { Menu, X, ChevronLeft, ChevronRight, User, LogOut, Settings, Bell, Receipt, BarChart3, Users, Layers, ShieldCheck, UserCog } from 'lucide-react';
import { cn } from '@/utils/cn';
import { useAuthStore } from '@/store/authStore';

const navigation = [
  { name: 'Painel', href: '/dashboard', icon: 'LayoutDashboard', permission: undefined },
  { name: 'Sócios', href: '/associates', icon: 'Users', permission: 'socio:read' },
  { name: 'Planos', href: '/plans', icon: 'Layers', permission: 'plano:read' },
  { name: 'Cobranças', href: '/billing', icon: 'Receipt', permission: 'cobranca:read' },
  { name: 'Relatórios', href: '/reports', icon: 'BarChart3', permission: 'relatorio:read' },
  { name: 'LGPD', href: '/privacy', icon: 'ShieldCheck', permission: 'lgpd:read' },
  { name: 'Usuários', href: '/users', icon: 'UserCog', permission: 'usuario:read' },
];

export function Layout() {
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, logout } = useAuthStore();
  const permissions = user?.permissions ?? [];
  const visibleNavigation = navigation.filter(
    (item) => !item.permission || permissions.includes(item.permission),
  );

  const handleLogout = () => {
    logout();
  };

  return (
    <div className="min-h-screen bg-secondary-50">
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 bg-white border-r border-secondary-200 transition-all duration-300 ease-in-out lg:translate-x-0',
          sidebarOpen ? 'w-64' : 'w-20',
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
        aria-label="Menu lateral"
      >
        <div className="flex h-16 items-center justify-between px-4 border-b border-secondary-200">
          <div className={cn('flex items-center gap-2', sidebarOpen ? 'opacity-100' : 'opacity-0 invisible')}>
            <div className="h-8 w-8 rounded-lg bg-primary-600 flex items-center justify-center">
              <span className="text-white font-bold text-sm">A</span>
            </div>
            <span className="font-semibold text-secondary-900">ARFPME</span>
          </div>
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className={cn(
              'p-2 rounded-lg text-secondary-500 hover:bg-secondary-100 transition-colors lg:hidden',
              sidebarOpen && 'rotate-180'
            )}
            aria-label={sidebarOpen ? 'Recolher menu' : 'Expandir menu'}
            aria-expanded={sidebarOpen}
          >
            {sidebarOpen ? <ChevronLeft className="h-5 w-5" /> : <ChevronRight className="h-5 w-5" />}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-4 space-y-1" aria-label="Navegação principal">
          {visibleNavigation.map((item) => {
            const isActive = location.pathname.startsWith(item.href);
            return (
              <NavLink
                key={item.href}
                to={item.href}
                className={({ isActive }) => cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-primary-50 text-primary-700'
                    : 'text-secondary-600 hover:bg-secondary-50 hover:text-secondary-900',
                  sidebarOpen ? '' : 'justify-center px-2'
                )}
                aria-current={isActive ? 'page' : undefined}
              >
                <Icon name={item.icon} className="h-5 w-5 flex-shrink-0" />
                {sidebarOpen && <span>{item.name}</span>}
              </NavLink>
            );
          })}
        </nav>

        <div className={cn('p-4 border-t border-secondary-200', sidebarOpen ? '' : 'hidden')}>
          <div className="flex items-center gap-3 px-3 py-2">
            <div className="h-8 w-8 rounded-full bg-primary-100 flex items-center justify-center flex-shrink-0">
              {user?.nome?.charAt(0).toUpperCase() || 'U'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-secondary-900 truncate">{user?.nome}</p>
              <p className="text-xs text-secondary-500 truncate">{user?.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="mt-2 flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-secondary-600 transition-colors hover:bg-secondary-100 hover:text-secondary-900"
          >
            <LogOut className="h-4 w-4" />
            <span>Sair</span>
          </button>
        </div>
      </aside>

      <header
        className={cn(
          'sticky top-0 z-30 h-16 bg-white border-b border-secondary-200 transition-all duration-300',
          sidebarOpen ? 'lg:ml-64' : 'lg:ml-20'
        )}
      >
        <div className="flex h-full items-center justify-between px-4">
          <button
            onClick={() => setMobileMenuOpen((open) => !open)}
            className="lg:hidden p-2 rounded-lg text-secondary-500 hover:bg-secondary-100"
            aria-label={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu'}
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>

          <div className="flex-1 lg:hidden" />

          <div className="flex items-center gap-4">
            <button className="relative p-2 rounded-lg text-secondary-500 hover:bg-secondary-100 transition-colors" aria-label="Notificações">
              <Bell className="h-5 w-5" />
            </button>

            <button className="p-2 rounded-lg text-secondary-500 hover:bg-secondary-100 transition-colors" aria-label="Ajuda">
              <Settings className="h-5 w-5" />
            </button>

            <div className="relative">
              <button className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-secondary-100 transition-colors" aria-label="Menu do usuário" aria-expanded="false" aria-haspopup="true">
                <div className="h-8 w-8 rounded-full bg-primary-100 flex items-center justify-center">
                  <User className="h-5 w-5 text-primary-700" />
                </div>
                <span className="hidden sm:block text-sm font-medium text-secondary-700">{user?.nome}</span>
                <ChevronRight className="h-4 w-4 text-secondary-400" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <main
        className={cn(
          'min-h-[calc(100vh-4rem)] transition-all duration-300',
          sidebarOpen ? 'lg:ml-64' : 'lg:ml-20'
        )}
      >
        <div className="p-4 sm:p-6 lg:p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

function Icon({ name, className }: { name: string; className?: string }) {
  const icons: Record<string, React.ComponentType<{ className?: string }>> = {
    LayoutDashboard: () => <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" /></svg>,
  };

  if (name === 'Receipt') return <Receipt className={className} />;
  if (name === 'BarChart3') return <BarChart3 className={className} />;
  if (name === 'Users') return <Users className={className} />;
  if (name === 'Layers') return <Layers className={className} />;
  if (name === 'ShieldCheck') return <ShieldCheck className={className} />;
  if (name === 'UserCog') return <UserCog className={className} />;

  const IconComponent = icons[name] || (() => <svg className={className} />);
  return <IconComponent className={className} />;
}