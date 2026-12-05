import { FormEvent, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { api } from '@/services/api';
import { formatCurrency } from '@/utils/formatters';

interface Plan {
  id: string;
  nome: string;
  descricao?: string;
  valorMensal: number | string;
  diaVencimento: number;
  permiteDescontoFolha: boolean;
  ativo: boolean;
}

export function PlansPage() {
  const { toast } = useToast();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  async function loadPlans() {
    setLoading(true);
    try {
      const response = await api.get('/plans', { params: { page: 1, limit: 100 } });
      setPlans(response.data.data);
    } catch {
      toast({ title: 'Não foi possível carregar os planos', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadPlans();
  }, []);

  async function createPlan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form).entries());
    setSaving(true);
    try {
      await api.post('/plans', {
        nome: values.nome,
        descricao: values.descricao || undefined,
        valorMensal: Number(values.valorMensal),
        diaVencimento: Number(values.diaVencimento),
        permiteDescontoFolha: values.permiteDescontoFolha === 'on',
      });
      form.reset();
      toast({ title: 'Plano cadastrado', variant: 'success' });
      await loadPlans();
    } catch (error: any) {
      const message = error.response?.data?.message;
      toast({ title: Array.isArray(message) ? message.join(', ') : message || 'Não foi possível cadastrar o plano', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-secondary-900">Planos</h1>
        <p className="mt-1 text-sm text-secondary-500">Valores mensais e regras de vencimento.</p>
      </header>

      <details className="border-y border-secondary-200 py-3">
        <summary className="flex cursor-pointer list-none items-center gap-2 py-2 text-sm font-medium text-secondary-800"><Plus className="h-4 w-4" />Cadastrar plano</summary>
        <form onSubmit={createPlan} className="grid gap-3 pt-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="grid gap-1 text-sm text-secondary-700">Nome<Input name="nome" required minLength={2} maxLength={50} /></label>
          <label className="grid gap-1 text-sm text-secondary-700">Valor mensal<Input name="valorMensal" type="number" min="0" step="0.01" required /></label>
          <label className="grid gap-1 text-sm text-secondary-700">Dia de vencimento<Input name="diaVencimento" type="number" min="1" max="31" required /></label>
          <label className="flex items-center gap-2 self-end pb-3 text-sm text-secondary-700"><input name="permiteDescontoFolha" type="checkbox" />Permite desconto em folha</label>
          <label className="grid gap-1 text-sm text-secondary-700 sm:col-span-2 lg:col-span-4">Descrição<Input name="descricao" /></label>
          <div className="sm:col-span-2 lg:col-span-4"><Button type="submit" loading={saving}>Salvar plano</Button></div>
        </form>
      </details>

      <div className="overflow-x-auto border-y border-secondary-200">
        <table className="w-full min-w-[620px] text-left text-sm">
          <thead className="bg-secondary-50 text-xs uppercase text-secondary-500"><tr><th className="px-4 py-3 font-medium">Plano</th><th className="px-4 py-3 text-right font-medium">Valor mensal</th><th className="px-4 py-3 font-medium">Vencimento</th><th className="px-4 py-3 font-medium">Desconto em folha</th><th className="px-4 py-3 font-medium">Status</th></tr></thead>
          <tbody className="divide-y divide-secondary-100 bg-white">
            {loading ? <tr><td colSpan={5} className="px-4 py-10 text-center text-secondary-500">Carregando planos...</td></tr> : plans.length === 0 ? <tr><td colSpan={5} className="px-4 py-10 text-center text-secondary-500">Nenhum plano cadastrado.</td></tr> : plans.map((plan) => (
              <tr key={plan.id}><td className="px-4 py-3"><div className="font-medium text-secondary-900">{plan.nome}</div>{plan.descricao && <div className="text-xs text-secondary-500">{plan.descricao}</div>}</td><td className="px-4 py-3 text-right font-medium text-secondary-900">{formatCurrency(plan.valorMensal)}</td><td className="px-4 py-3 text-secondary-600">Dia {plan.diaVencimento}</td><td className="px-4 py-3 text-secondary-600">{plan.permiteDescontoFolha ? 'Sim' : 'Não'}</td><td className="px-4 py-3 text-secondary-600">{plan.ativo ? 'Ativo' : 'Inativo'}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}