import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Users, UserCheck, AlertTriangle, Baby, Wallet, CreditCard } from 'lucide-react';
import { api } from '@/services/api';
import { formatCurrency } from '@/utils/formatters';

interface DashboardStats {
  totalSocios?: number;
  totalAtivos?: number;
  totalInadimplentes?: number;
  totalDependentes?: number;
  totalDescontoFolha?: number;
  inadimplenciaPercentual?: number;
  valorAReceber?: number;
  valorRecebidoMes?: number;
}

export function DashboardPage() {
  const { t } = useTranslation();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/associates/dashboard')
      .then((res) => setStats(res.data))
      .catch(() => setError('Não foi possível carregar as estatísticas'))
      .finally(() => setLoading(false));
  }, []);

  const cards = [
    { label: 'Total de Sócios', value: stats?.totalSocios, icon: Users, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'Sócios Ativos', value: stats?.totalAtivos, icon: UserCheck, color: 'text-green-600', bg: 'bg-green-50' },
    { label: 'Inadimplentes', value: stats?.totalInadimplentes, icon: AlertTriangle, color: 'text-red-600', bg: 'bg-red-50' },
    { label: 'Dependentes', value: stats?.totalDependentes, icon: Baby, color: 'text-purple-600', bg: 'bg-purple-50' },
    { label: 'Desconto em Folha', value: stats?.totalDescontoFolha, icon: CreditCard, color: 'text-indigo-600', bg: 'bg-indigo-50' },
    { label: 'Recebido no Mês', value: stats?.valorRecebidoMes != null ? formatCurrency(stats.valorRecebidoMes) : undefined, icon: Wallet, color: 'text-emerald-600', bg: 'bg-emerald-50' },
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
                  <div className="h-11 w-11 rounded-lg flex items-center justify-center" style={{ backgroundColor: card.bg === 'bg-blue-50' ? '#eff6ff' : card.bg === 'bg-green-50' ? '#f0fdf4' : card.bg === 'bg-red-50' ? '#fef2f2' : card.bg === 'bg-purple-50' ? '#faf5ff' : card.bg === 'bg-indigo-50' ? '#eff6ff' : '#ecfdf5' }}>
                    <Icon className={`h-6 w-6 ${card.color}`} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-secondary-200 p-5">
        <h2 className="font-semibold text-secondary-900 mb-2">Próximos passos</h2>
        <p className="text-sm text-secondary-600">
          Módulos de sócios, dependentes e planos já estão disponíveis na API.
          As telas e demais módulos serão implementados nas próximas iterações.
        </p>
        <p className="mt-2 text-sm text-secondary-500">
          API: <code className="bg-secondary-100 px-1 rounded">/api/v1/docs</code>
        </p>
      </div>
    </div>
  );
}