import { FormEvent, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Search, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { api } from '@/services/api';
import { useAuthStore } from '@/store/authStore';
import { formatCPF } from '@/utils/formatters';

interface Associate {
  id: string;
  numeroMatricula: string;
  nomeCompleto: string;
  cpf: string;
  telefone: string;
  status: string;
  categoriaPlano?: { nome: string };
}

interface PlanOption {
  id: string;
  nome: string;
}

interface Dependent {
  id: string;
  nomeCompleto: string;
  parentescoTipo: string;
  dataNascimento: string;
  status: string;
}

interface AssociatePage {
  data: Associate[];
  meta: { page: number; totalPages: number; hasNext: boolean; hasPrev: boolean };
}

export function AssociatesPage() {
  const { toast } = useToast();
  const { user } = useAuthStore();
  const [rows, setRows] = useState<Associate[]>([]);
  const [plans, setPlans] = useState<PlanOption[]>([]);
  const [search, setSearch] = useState('');
  const [submittedSearch, setSubmittedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedAssociate, setSelectedAssociate] = useState<Associate | null>(null);
  const [dependents, setDependents] = useState<Dependent[]>([]);
  const [dependentsLoading, setDependentsLoading] = useState(false);
  const [dependentSaving, setDependentSaving] = useState(false);
  const permissions = user?.permissions ?? [];
  const canReadDependents = permissions.includes('dependente:read');
  const canCreateDependent = permissions.includes('dependente:create');

  async function loadAssociates(nextPage = page, query = submittedSearch) {
    setLoading(true);
    try {
      const [associateResponse, planResponse] = await Promise.all([
        api.get<AssociatePage>('/associates', { params: { page: nextPage, limit: 20, search: query || undefined } }),
        api.get('/plans', { params: { page: 1, limit: 100, ativo: true } }),
      ]);
      setRows(associateResponse.data.data);
      setPage(associateResponse.data.meta.page);
      setTotalPages(associateResponse.data.meta.totalPages);
      setPlans(planResponse.data.data);
    } catch {
      toast({ title: 'Não foi possível carregar sócios e planos', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadAssociates(1, '');
  }, []);

  function searchAssociates(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmittedSearch(search.trim());
    void loadAssociates(1, search.trim());
  }

  async function createAssociate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form).entries());
    setSaving(true);
    try {
      await api.post('/associates', {
        nomeCompleto: values.nomeCompleto,
        cpf: values.cpf,
        dataNascimento: values.dataNascimento,
        sexo: values.sexo,
        estadoCivil: values.estadoCivil,
        telefone: values.telefone,
        email: values.email || undefined,
        dataAdmissao: values.dataAdmissao,
        categoria: values.categoria,
        categoriaPlanoId: values.categoriaPlanoId,
        endereco: {
          cep: values.cep,
          rua: values.rua,
          numero: values.numero,
          bairro: values.bairro,
          cidade: values.cidade,
          uf: values.uf,
        },
      });
      form.reset();
      toast({ title: 'Sócio cadastrado', variant: 'success' });
      await loadAssociates(1, submittedSearch);
    } catch (error: any) {
      const message = error.response?.data?.message;
      toast({
        title: Array.isArray(message) ? message.join(', ') : message || 'Não foi possível cadastrar o sócio',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  }

  async function openDependents(associate: Associate) {
    setSelectedAssociate(associate);
    setDependentsLoading(true);
    try {
      const response = await api.get(`/associates/${associate.id}/dependents`, {
        params: { page: 1, limit: 100 },
      });
      setDependents(response.data.data);
    } catch (error: any) {
      setSelectedAssociate(null);
      toast({
        title: error.response?.data?.message || 'Não foi possível carregar dependentes',
        variant: 'destructive',
      });
    } finally {
      setDependentsLoading(false);
    }
  }

  async function createDependent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedAssociate) return;
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form).entries());
    setDependentSaving(true);
    try {
      await api.post(`/associates/${selectedAssociate.id}/dependents`, {
        nomeCompleto: values.nomeCompleto,
        cpf: values.cpf || undefined,
        dataNascimento: values.dataNascimento,
        parentescoTipo: values.parentescoTipo,
      });
      form.reset();
      const response = await api.get(`/associates/${selectedAssociate.id}/dependents`, {
        params: { page: 1, limit: 100 },
      });
      setDependents(response.data.data);
      toast({ title: 'Dependente cadastrado', variant: 'success' });
    } catch (error: any) {
      const message = error.response?.data?.message;
      toast({
        title: Array.isArray(message) ? message.join(', ') : message || 'Não foi possível cadastrar o dependente',
        variant: 'destructive',
      });
    } finally {
      setDependentSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900">Sócios</h1>
          <p className="mt-1 text-sm text-secondary-500">Cadastro e consulta de associados.</p>
        </div>
        <form onSubmit={searchAssociates} className="flex w-full max-w-sm gap-2">
          <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Nome, CPF ou matrícula" aria-label="Buscar sócio" />
          <Button type="submit" variant="outline" size="icon" aria-label="Buscar"><Search className="h-4 w-4" /></Button>
        </form>
      </header>

      <details className="border-y border-secondary-200 py-3">
        <summary className="flex cursor-pointer list-none items-center gap-2 py-2 text-sm font-medium text-secondary-800">
          <Plus className="h-4 w-4" />Cadastrar sócio
        </summary>
        <form onSubmit={createAssociate} className="grid gap-3 pt-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="grid gap-1 text-sm text-secondary-700">Nome completo<Input name="nomeCompleto" required minLength={2} /></label>
          <label className="grid gap-1 text-sm text-secondary-700">CPF<Input name="cpf" required placeholder="000.000.000-00" /></label>
          <label className="grid gap-1 text-sm text-secondary-700">Nascimento<Input name="dataNascimento" type="date" required /></label>
          <label className="grid gap-1 text-sm text-secondary-700">Sexo<select name="sexo" required className="h-10 rounded-lg border border-secondary-300 bg-white px-3 text-sm"><option value="">Selecione</option><option value="M">Masculino</option><option value="F">Feminino</option><option value="O">Outro</option></select></label>
          <label className="grid gap-1 text-sm text-secondary-700">Estado civil<select name="estadoCivil" required className="h-10 rounded-lg border border-secondary-300 bg-white px-3 text-sm"><option value="">Selecione</option><option value="SOLTEIRO">Solteiro(a)</option><option value="CASADO">Casado(a)</option><option value="DIVORCIADO">Divorciado(a)</option><option value="VIUVO">Viúvo(a)</option><option value="UNIAO_ESTAVEL">União estável</option></select></label>
          <label className="grid gap-1 text-sm text-secondary-700">Telefone<Input name="telefone" required placeholder="(27) 99999-9999" pattern="\(\d{2}\)\s?\d{4,5}-?\d{4}" /></label>
          <label className="grid gap-1 text-sm text-secondary-700">E-mail<Input name="email" type="email" /></label>
          <label className="grid gap-1 text-sm text-secondary-700">Admissão<Input name="dataAdmissao" type="date" required /></label>
          <label className="grid gap-1 text-sm text-secondary-700">Categoria<select name="categoria" required className="h-10 rounded-lg border border-secondary-300 bg-white px-3 text-sm"><option value="TITULAR">Titular</option><option value="CONTRIBUINTE">Contribuinte</option><option value="HONORARIO">Honorário</option></select></label>
          <label className="grid gap-1 text-sm text-secondary-700">Plano<select name="categoriaPlanoId" required className="h-10 rounded-lg border border-secondary-300 bg-white px-3 text-sm"><option value="">Selecione</option>{plans.map((plan) => <option key={plan.id} value={plan.id}>{plan.nome}</option>)}</select></label>
          <label className="grid gap-1 text-sm text-secondary-700">CEP<Input name="cep" required placeholder="29980-000" /></label>
          <label className="grid gap-1 text-sm text-secondary-700">Rua<Input name="rua" required /></label>
          <label className="grid gap-1 text-sm text-secondary-700">Número<Input name="numero" required /></label>
          <label className="grid gap-1 text-sm text-secondary-700">Bairro<Input name="bairro" required /></label>
          <label className="grid gap-1 text-sm text-secondary-700">Cidade<Input name="cidade" required /></label>
          <label className="grid gap-1 text-sm text-secondary-700">UF<Input name="uf" required minLength={2} maxLength={2} /></label>
          <div className="sm:col-span-2 lg:col-span-3"><Button type="submit" loading={saving}>Salvar sócio</Button></div>
        </form>
      </details>

      <div className="overflow-x-auto border-y border-secondary-200">
        <table className="w-full min-w-[700px] text-left text-sm">
          <thead className="bg-secondary-50 text-xs uppercase text-secondary-500"><tr><th className="px-4 py-3 font-medium">Matrícula</th><th className="px-4 py-3 font-medium">Nome</th><th className="px-4 py-3 font-medium">CPF</th><th className="px-4 py-3 font-medium">Plano</th><th className="px-4 py-3 font-medium">Status</th>{canReadDependents && <th className="px-4 py-3" />}</tr></thead>
          <tbody className="divide-y divide-secondary-100 bg-white">
            {loading ? <tr><td colSpan={canReadDependents ? 6 : 5} className="px-4 py-10 text-center text-secondary-500">Carregando sócios...</td></tr> : rows.length === 0 ? <tr><td colSpan={canReadDependents ? 6 : 5} className="px-4 py-10 text-center text-secondary-500">Nenhum sócio encontrado.</td></tr> : rows.map((row) => (
              <tr key={row.id}><td className="px-4 py-3 text-secondary-600">{row.numeroMatricula}</td><td className="px-4 py-3 font-medium text-secondary-900">{row.nomeCompleto}</td><td className="px-4 py-3 text-secondary-600">{formatCPF(row.cpf)}</td><td className="px-4 py-3 text-secondary-600">{row.categoriaPlano?.nome ?? '—'}</td><td className="px-4 py-3 text-secondary-600">{row.status}</td>{canReadDependents && <td className="px-4 py-3 text-right"><Button type="button" variant="outline" size="sm" onClick={() => void openDependents(row)}>Dependentes</Button></td>}</tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-end gap-2 text-sm text-secondary-600"><span>Página {page} de {Math.max(totalPages, 1)}</span><Button type="button" variant="outline" size="icon" aria-label="Página anterior" disabled={loading || page <= 1} onClick={() => void loadAssociates(page - 1)}><ChevronLeft className="h-4 w-4" /></Button><Button type="button" variant="outline" size="icon" aria-label="Próxima página" disabled={loading || page >= totalPages} onClick={() => void loadAssociates(page + 1)}><ChevronRight className="h-4 w-4" /></Button></div>

      {selectedAssociate && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/40 p-4" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setSelectedAssociate(null)}>
          <section className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg bg-white p-5 shadow-xl" role="dialog" aria-modal="true" aria-labelledby="dependents-title">
            <div className="flex items-start justify-between gap-4">
              <div><h2 id="dependents-title" className="font-semibold text-secondary-900">Dependentes de {selectedAssociate.nomeCompleto}</h2><p className="mt-1 text-sm text-secondary-500">Matrícula {selectedAssociate.numeroMatricula}</p></div>
              <button type="button" onClick={() => setSelectedAssociate(null)} className="rounded p-1 text-secondary-500 hover:bg-secondary-100" aria-label="Fechar"><X className="h-4 w-4" /></button>
            </div>
            {dependentsLoading ? <p className="py-8 text-center text-sm text-secondary-500">Carregando dependentes...</p> : (
              <div className="mt-4 divide-y divide-secondary-100 border-y border-secondary-200">
                {dependents.map((dependent) => <div key={dependent.id} className="flex items-center justify-between py-3 text-sm"><div><p className="font-medium text-secondary-900">{dependent.nomeCompleto}</p><p className="text-secondary-500">{dependent.parentescoTipo} · {dependent.status}</p></div><span className="text-secondary-600">{dependent.dataNascimento.slice(0, 10).split('-').reverse().join('/')}</span></div>)}
                {dependents.length === 0 && <p className="py-6 text-center text-sm text-secondary-500">Nenhum dependente cadastrado.</p>}
              </div>
            )}
            {canCreateDependent && (
              <form onSubmit={createDependent} className="mt-5 grid gap-3 sm:grid-cols-2">
                <h3 className="font-medium text-secondary-800 sm:col-span-2">Adicionar dependente</h3>
                <label className="grid gap-1 text-sm text-secondary-700">Nome completo<Input name="nomeCompleto" required minLength={2} /></label>
                <label className="grid gap-1 text-sm text-secondary-700">CPF (opcional)<Input name="cpf" placeholder="000.000.000-00" /></label>
                <label className="grid gap-1 text-sm text-secondary-700">Nascimento<Input name="dataNascimento" type="date" required /></label>
                <label className="grid gap-1 text-sm text-secondary-700">Parentesco<select name="parentescoTipo" required className="h-10 rounded-lg border border-secondary-300 bg-white px-3 text-sm"><option value="">Selecione</option><option value="CONJUGE">Cônjuge</option><option value="FILHO">Filho(a)</option><option value="ENTEADO">Enteado(a)</option><option value="PAI">Pai</option><option value="MAE">Mãe</option><option value="OUTRO">Outro</option></select></label>
                <div className="sm:col-span-2"><Button type="submit" loading={dependentSaving}>Salvar dependente</Button></div>
              </form>
            )}
          </section>
        </div>
      )}
    </div>
  );
}