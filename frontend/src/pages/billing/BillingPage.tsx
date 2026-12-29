import { FormEvent, useEffect, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { api } from '@/services/api';
import { useAuthStore } from '@/store/authStore';
import { formatCurrency } from '@/utils/formatters';

interface Charge {
  id: string;
  socio: { numeroMatricula: string; nomeCompleto: string };
  competencia: { ano: number; mes: number };
  valorTotal: number | string;
  dataVencimento: string;
  formaCobranca: string;
  status: string;
  pagamentos: Array<{ valorLiquido: number | string }>;
}

interface ChargePage {
  data: Charge[];
  meta: { page: number; totalPages: number; hasNext: boolean; hasPrev: boolean };
}

const paymentMethods = [
  { value: 'PIX', label: 'PIX' },
  { value: 'DINHEIRO', label: 'Dinheiro' },
  { value: 'TRANSFERENCIA', label: 'Transferência' },
  { value: 'FOLHA', label: 'Desconto em folha' },
  { value: 'BOLETO', label: 'Boleto' },
];

function displayDate(value: string) {
  return value.slice(0, 10).split('-').reverse().join('/');
}

function statusStyle(status: string) {
  if (status === 'PAGA') return 'bg-green-50 text-green-700';
  if (status === 'VENCIDA') return 'bg-red-50 text-red-700';
  if (status === 'CANCELADA') return 'bg-secondary-100 text-secondary-600';
  if (status === 'PARCIAL') return 'bg-amber-50 text-amber-700';
  return 'bg-blue-50 text-blue-700';
}

export function BillingPage() {
  const { user } = useAuthStore();
  const { toast } = useToast();
  const now = new Date();
  const [charges, setCharges] = useState<Charge[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [selectedCharge, setSelectedCharge] = useState<Charge | null>(null);
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('PIX');
  const permissions = user?.permissions ?? [];
  const canGenerate = permissions.includes('cobranca:create');
  const canRegisterPayment = permissions.includes('pagamento:create');

  async function loadCharges(nextPage = page) {
    setLoading(true);
    try {
      const response = await api.get<ChargePage>('/cobrancas', {
        params: { page: nextPage, limit: 20 },
      });
      setCharges(response.data.data);
      setTotalPages(response.data.meta.totalPages);
      setPage(response.data.meta.page);
    } catch {
      toast({ title: 'Não foi possível carregar as cobranças', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadCharges(1);
  }, []);

  async function generateCharges(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setWorking(true);
    try {
      const response = await api.post('/cobrancas/generate', { ano: year, mes: month });
      toast({ title: `${response.data.criadas} cobranças geradas`, variant: 'success' });
      await loadCharges(1);
    } catch (error: any) {
      toast({
        title: error.response?.data?.message || 'Não foi possível gerar as cobranças',
        variant: 'destructive',
      });
    } finally {
      setWorking(false);
    }
  }

  function openPayment(charge: Charge) {
    const paid = charge.pagamentos.reduce((sum, payment) => sum + Number(payment.valorLiquido), 0);
    setSelectedCharge(charge);
    setAmount((Number(charge.valorTotal) - paid).toFixed(2));
  }

  async function registerPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedCharge) return;
    setWorking(true);
    try {
      await api.post(`/cobrancas/${selectedCharge.id}/pagamentos`, {
        formaPagamento: paymentMethod,
        valor: Number(amount),
      });
      setSelectedCharge(null);
      toast({ title: 'Pagamento registrado', variant: 'success' });
      await loadCharges();
    } catch (error: any) {
      toast({
        title: error.response?.data?.message || 'Não foi possível registrar o pagamento',
        variant: 'destructive',
      });
    } finally {
      setWorking(false);
    }
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-secondary-900">Cobranças</h1>
        <p className="mt-1 text-sm text-secondary-500">Geração mensal e registro de recebimentos.</p>
      </header>

      {canGenerate && (
        <form onSubmit={generateCharges} className="flex flex-wrap items-end gap-3 border-y border-secondary-200 py-4">
          <label className="grid gap-1 text-sm text-secondary-700">
            Ano
            <Input type="number" min="2020" max="2100" value={year} onChange={(event) => setYear(Number(event.target.value))} className="w-28" />
          </label>
          <label className="grid gap-1 text-sm text-secondary-700">
            Mês
            <Input type="number" min="1" max="12" value={month} onChange={(event) => setMonth(Number(event.target.value))} className="w-24" />
          </label>
          <Button type="submit" loading={working}><Plus className="h-4 w-4" />Gerar cobranças</Button>
        </form>
      )}

      <div className="overflow-x-auto border-y border-secondary-200">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="bg-secondary-50 text-xs uppercase text-secondary-500">
            <tr>
              <th className="px-4 py-3 font-medium">Matrícula / sócio</th>
              <th className="px-4 py-3 font-medium">Competência</th>
              <th className="px-4 py-3 font-medium">Vencimento</th>
              <th className="px-4 py-3 font-medium">Forma</th>
              <th className="px-4 py-3 text-right font-medium">Total</th>
              <th className="px-4 py-3 font-medium">Status</th>
              {canRegisterPayment && <th className="px-4 py-3" />}
            </tr>
          </thead>
          <tbody className="divide-y divide-secondary-100 bg-white">
            {loading ? (
              <tr><td colSpan={canRegisterPayment ? 7 : 6} className="px-4 py-12 text-center text-secondary-500">Carregando cobranças...</td></tr>
            ) : charges.length === 0 ? (
              <tr><td colSpan={canRegisterPayment ? 7 : 6} className="px-4 py-12 text-center text-secondary-500">Nenhuma cobrança encontrada.</td></tr>
            ) : charges.map((charge) => (
              <tr key={charge.id}>
                <td className="px-4 py-3">
                  <div className="font-medium text-secondary-900">{charge.socio.nomeCompleto}</div>
                  <div className="text-xs text-secondary-500">{charge.socio.numeroMatricula}</div>
                </td>
                <td className="px-4 py-3 text-secondary-700">{String(charge.competencia.mes).padStart(2, '0')}/{charge.competencia.ano}</td>
                <td className="px-4 py-3 text-secondary-700">{displayDate(charge.dataVencimento)}</td>
                <td className="px-4 py-3 text-secondary-700">{charge.formaCobranca}</td>
                <td className="px-4 py-3 text-right font-medium text-secondary-900">{formatCurrency(charge.valorTotal)}</td>
                <td className="px-4 py-3"><span className={`inline-flex rounded px-2 py-1 text-xs font-medium ${statusStyle(charge.status)}`}>{charge.status}</span></td>
                {canRegisterPayment && (
                  <td className="px-4 py-3 text-right">
                    {!['PAGA', 'CANCELADA'].includes(charge.status) && (
                      <Button type="button" variant="outline" size="sm" onClick={() => openPayment(charge)}>
                        <Check className="h-4 w-4" />Registrar
                      </Button>
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-end gap-2 text-sm text-secondary-600">
        <span>Página {page} de {Math.max(totalPages, 1)}</span>
        <Button type="button" variant="outline" size="icon" aria-label="Página anterior" disabled={loading || page <= 1} onClick={() => void loadCharges(page - 1)}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <Button type="button" variant="outline" size="icon" aria-label="Próxima página" disabled={loading || page >= totalPages} onClick={() => void loadCharges(page + 1)}>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      {selectedCharge && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/40 p-4" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setSelectedCharge(null)}>
          <section className="w-full max-w-md rounded-lg bg-white p-5 shadow-xl" role="dialog" aria-modal="true" aria-labelledby="payment-title">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="payment-title" className="font-semibold text-secondary-900">Registrar recebimento</h2>
                <p className="mt-1 text-sm text-secondary-500">{selectedCharge.socio.nomeCompleto} · saldo {formatCurrency(amount)}</p>
              </div>
              <button type="button" onClick={() => setSelectedCharge(null)} className="rounded p-1 text-secondary-500 hover:bg-secondary-100" aria-label="Fechar">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={registerPayment} className="mt-5 space-y-4">
              <label className="grid gap-1 text-sm text-secondary-700">
                Valor recebido
                <Input type="number" min="0.01" step="0.01" required value={amount} onChange={(event) => setAmount(event.target.value)} />
              </label>
              <label className="grid gap-1 text-sm text-secondary-700">
                Forma de pagamento
                <select value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)} className="h-10 rounded-lg border border-secondary-300 bg-white px-3 text-sm">
                  {paymentMethods.map((method) => <option key={method.value} value={method.value}>{method.label}</option>)}
                </select>
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setSelectedCharge(null)}>Cancelar</Button>
                <Button type="submit" loading={working}>Confirmar pagamento</Button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}