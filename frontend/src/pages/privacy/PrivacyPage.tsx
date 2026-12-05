import { FormEvent, useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { api } from '@/services/api';

interface AssociateOption {
  id: string;
  nomeCompleto: string;
  numeroMatricula: string;
}

interface PrivacyRequest {
  id: string;
  tipo: string;
  status: string;
  solicitadoEm: string;
  socio: { nomeCompleto: string; numeroMatricula: string };
}

export function PrivacyPage() {
  const { toast } = useToast();
  const [associates, setAssociates] = useState<AssociateOption[]>([]);
  const [requests, setRequests] = useState<PrivacyRequest[]>([]);
  const [selectedAssociate, setSelectedAssociate] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  async function loadData() {
    setLoading(true);
    try {
      const [associateResponse, requestResponse] = await Promise.all([
        api.get('/associates', { params: { page: 1, limit: 100 } }),
        api.get('/lgpd/solicitacoes', { params: { page: 1, limit: 100 } }),
      ]);
      const list = associateResponse.data.data;
      setAssociates(list);
      setRequests(requestResponse.data.data);
      setSelectedAssociate((current) => current || list[0]?.id || '');
    } catch (error: any) {
      toast({ title: error.response?.data?.message || 'Não foi possível carregar os dados LGPD', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  async function createRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedAssociate) return;
    const values = Object.fromEntries(new FormData(event.currentTarget).entries());
    setSaving(true);
    try {
      await api.post(`/lgpd/socios/${selectedAssociate}/solicitacoes`, {
        tipo: values.tipo,
        justificativa: values.justificativa || undefined,
      });
      event.currentTarget.reset();
      toast({ title: 'Solicitação registrada', variant: 'success' });
      await loadData();
    } catch (error: any) {
      toast({ title: error.response?.data?.message || 'Não foi possível registrar a solicitação', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  }

  async function recordConsent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedAssociate) return;
    const values = Object.fromEntries(new FormData(event.currentTarget).entries());
    setSaving(true);
    try {
      await api.post(`/lgpd/socios/${selectedAssociate}/consentimentos`, {
        finalidade: values.finalidade,
        concedido: values.concedido === 'true',
        versaoPolitica: values.versaoPolitica,
      });
      toast({ title: 'Consentimento atualizado', variant: 'success' });
    } catch (error: any) {
      toast({ title: error.response?.data?.message || 'Não foi possível registrar o consentimento', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  }

  async function exportData() {
    if (!selectedAssociate) return;
    try {
      const response = await api.get(`/lgpd/socios/${selectedAssociate}/export`);
      const url = URL.createObjectURL(new Blob([JSON.stringify(response.data, null, 2)], { type: 'application/json' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `dados-socio-${selectedAssociate}.json`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (error: any) {
      toast({ title: error.response?.data?.message || 'Não foi possível exportar os dados', variant: 'destructive' });
    }
  }

  async function updateRequestStatus(id: string, status: string) {
    try {
      await api.put(`/lgpd/solicitacoes/${id}/status`, { status });
      toast({ title: 'Andamento atualizado', variant: 'success' });
      await loadData();
    } catch (error: any) {
      toast({ title: error.response?.data?.message || 'Não foi possível atualizar a solicitação', variant: 'destructive' });
    }
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-secondary-900">LGPD</h1>
        <p className="mt-1 text-sm text-secondary-500">Consentimentos, solicitações de titulares e exportação.</p>
      </header>

      <label className="grid max-w-lg gap-1 text-sm text-secondary-700">
        Sócio
        <select value={selectedAssociate} onChange={(event) => setSelectedAssociate(event.target.value)} disabled={loading} className="h-10 rounded-lg border border-secondary-300 bg-white px-3 text-sm">
          {associates.map((associate) => <option key={associate.id} value={associate.id}>{associate.numeroMatricula} · {associate.nomeCompleto}</option>)}
        </select>
      </label>

      <div className="grid gap-8 lg:grid-cols-2">
        <section className="border-y border-secondary-200 py-4">
          <h2 className="font-semibold text-secondary-900">Registrar consentimento</h2>
          <form onSubmit={recordConsent} className="mt-4 grid gap-3">
            <label className="grid gap-1 text-sm text-secondary-700">Finalidade<Input name="finalidade" defaultValue="gestao_associativa" required minLength={2} /></label>
            <label className="grid gap-1 text-sm text-secondary-700">Versão da política<Input name="versaoPolitica" defaultValue="1.0" required /></label>
            <label className="grid gap-1 text-sm text-secondary-700">Decisão<select name="concedido" className="h-10 rounded-lg border border-secondary-300 bg-white px-3 text-sm"><option value="true">Concedido</option><option value="false">Revogado</option></select></label>
            <div><Button type="submit" loading={saving} disabled={!selectedAssociate}>Salvar consentimento</Button></div>
          </form>
          <Button type="button" variant="outline" className="mt-3" disabled={!selectedAssociate} onClick={() => void exportData()}><Download className="h-4 w-4" />Exportar dados JSON</Button>
        </section>

        <section className="border-y border-secondary-200 py-4">
          <h2 className="font-semibold text-secondary-900">Abrir solicitação</h2>
          <form onSubmit={createRequest} className="mt-4 grid gap-3">
            <label className="grid gap-1 text-sm text-secondary-700">Tipo<select name="tipo" className="h-10 rounded-lg border border-secondary-300 bg-white px-3 text-sm"><option value="ACESSO">Acesso</option><option value="RETIFICACAO">Retificação</option><option value="EXCLUSAO">Exclusão</option><option value="ANONIMIZACAO">Anonimização</option><option value="PORTABILIDADE">Portabilidade</option><option value="OPOSICAO">Oposição</option></select></label>
            <label className="grid gap-1 text-sm text-secondary-700">Justificativa<textarea name="justificativa" maxLength={2000} rows={3} className="rounded-lg border border-secondary-300 bg-white px-3 py-2 text-sm" /></label>
            <div><Button type="submit" loading={saving} disabled={!selectedAssociate}>Registrar solicitação</Button></div>
          </form>
        </section>
      </div>

      <section className="space-y-3">
        <h2 className="font-semibold text-secondary-900">Solicitações registradas</h2>
        <div className="overflow-x-auto border-y border-secondary-200">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="bg-secondary-50 text-xs uppercase text-secondary-500"><tr><th className="px-4 py-3 font-medium">Sócio</th><th className="px-4 py-3 font-medium">Tipo</th><th className="px-4 py-3 font-medium">Solicitada</th><th className="px-4 py-3 font-medium">Status</th><th className="px-4 py-3 font-medium">Andamento</th></tr></thead>
            <tbody className="divide-y divide-secondary-100 bg-white">
              {loading ? <tr><td colSpan={5} className="px-4 py-8 text-center text-secondary-500">Carregando solicitações...</td></tr> : requests.length === 0 ? <tr><td colSpan={5} className="px-4 py-8 text-center text-secondary-500">Nenhuma solicitação registrada.</td></tr> : requests.map((request) => (
                <tr key={request.id}><td className="px-4 py-3 text-secondary-700">{request.socio.numeroMatricula} · {request.socio.nomeCompleto}</td><td className="px-4 py-3 text-secondary-700">{request.tipo}</td><td className="px-4 py-3 text-secondary-600">{request.solicitadoEm.slice(0, 10)}</td><td className="px-4 py-3 text-secondary-700">{request.status}</td><td className="px-4 py-3"><select aria-label={`Atualizar solicitação ${request.id}`} value={request.status} onChange={(event) => void updateRequestStatus(request.id, event.target.value)} className="h-9 rounded border border-secondary-300 bg-white px-2 text-xs"><option value="SOLICITADA">Solicitada</option><option value="EM_ANALISE">Em análise</option><option value="APROVADA">Aprovada</option><option value="REJEITADA">Rejeitada</option><option value="CONCLUIDA">Concluída</option></select></td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}