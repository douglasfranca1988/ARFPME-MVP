import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Users, UserCheck, AlertTriangle, Baby, Wallet, Receipt } from 'lucide-react';
import { api } from '@/services/api';
import { formatCurrency } from '@/utils/formatters';

interface DashboardStats {
  competencia: { ano: number; mes: number };
  associados: { ativos: number; inadimplentes: number };
  dependentesAtivos: number;
  cobrancas: Array<{ status: string; _count: { _all: number }; _sum: { valorTotal: number | null } }>;
  recebimentosDoMes: { quantidade: number; valorLiquido: number };
}

export function DashboardPage() {
  const { t } = useTranslation();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/reports/dashboard')
      .then((res) => setStats(res.data))
      .catch(() => setError('Não foi possível carregar as estatísticas'))
      .finally(() => setLoading(false));
  }, []);

  const cards = [
    { label: 'Sócios ativos', value: stats?.associados.ativos, icon: Users, color: 'text-blue-600', bg: '#eff6ff' },
    { label: 'Inadimplentes', value: stats?.associados.inadimplentes, icon: AlertTriangle, color: 'text-red-600', bg: '#fef2f2' },
    { label: 'Dependentes ativos', value: stats?.dependentesAtivos, icon: Baby, color: 'text-purple-600', bg: '#faf5ff' },
    { label: 'Recebimentos no mês', value: stats ? formatCurrency(stats.recebimentosDoMes.valorLiquido) : undefined, icon: Wallet, color: 'text-emerald-600', bg: '#ecfdf5' },
    { label: 'Pagamentos confirmados', value: stats?.recebimentosDoMes.quantidade, icon: Receipt, color: 'text-indigo-600', bg: '#eef2ff' },
    { label: 'Cobranças emitidas', value: stats?.cobrancas.reduce((sum, item) => sum + item._count._all, 0), icon: UserCheck, color: 'text-cyan-700', bg: '#ecfeff' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-secondary-900">{t('dashboard.title')}</h1>
        <p className="text-secondary-500">Bem-vindo ao sistema de gestão da ARFPME</p>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 p-4 text-sm text-red-700">{error}</div>
      )}

      {loading ? (
        <div className="flex items-center justify-center h-40">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-500 border-t-transparent" />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <div key={card.label} className="bg-white rounded-xl shadow-sm border border-secondary-200 p-5 hover:shadow-md transition-shadow duration-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-secondary-700">{card.label}</p>
                    <p className="mt-1 text-2xl font-bold text-secondary-900">
                      {card.value ?? '—'}
                    </p>
                  </div>
                  <div className="h-11 w-11 rounded-lg flex items-center justify-center" style={{ backgroundColor: card.bg }}>
                    <Icon className={`h-6 w-6 ${card.color}`} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {stats && (
        <section className="rounded-lg border border-secondary-200 bg-white p-5">
          <div>
            <h2 className="font-semibold text-secondary-900">Cobranças por status</h2>
            <p className="text-sm text-secondary-500">Competência {String(stats.competencia.mes).padStart(2, '0')}/{stats.competencia.ano}</p>
          </div>
          <div className="mt-4 divide-y divide-secondary-100">
            {stats.cobrancas.map((item) => (
              <div key={item.status} className="flex items-center justify-between py-3 text-sm">
                <span className="text-secondary-700">{item.status.replace(/_/g, ' ')}</span>
                <span className="font-medium text-secondary-900">{item._count._all} · {formatCurrency(item._sum.valorTotal ?? 0)}</span>
              </div>
            ))}
            {stats.cobrancas.length === 0 && <p className="py-3 text-sm text-secondary-500">Nenhuma cobrança registrada.</p>}
          </div>
        </section>
      )}
    </div>
  );
}