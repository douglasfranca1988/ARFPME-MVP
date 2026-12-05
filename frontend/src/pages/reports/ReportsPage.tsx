import { FormEvent, useEffect, useState } from 'react';
import { Download, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { api } from '@/services/api';
import { formatCurrency } from '@/utils/formatters';

interface ReceiptsReport {
  competencia: { ano: number; mes: number };
  quantidade: number;
  valorLiquido: number;
  porFormaPagamento: Array<{ formaPagamento: string; quantidade: number; valorLiquido: number }>;
}

export function ReportsPage() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [report, setReport] = useState<ReceiptsReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function loadReport(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    setLoading(true);
    setError('');
    try {
      const response = await api.get<ReceiptsReport>('/reports/recebimentos', { params: { ano: year, mes: month } });
      setReport(response.data);
    } catch (requestError: any) {
      setError(requestError.response?.data?.message || 'Não foi possível carregar o relatório.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadReport();
  }, []);

  function exportCsv() {
    if (!report) return;
    const rows = [
      ['Forma de pagamento', 'Quantidade', 'Valor líquido'],
      ...report.porFormaPagamento.map((row) => [row.formaPagamento, String(row.quantidade), row.valorLiquido.toFixed(2)]),
    ];
    const csv = rows.map((row) => row.map((field) => `"${field.replace(/"/g, '""')}"`).join(';')).join('\n');
    const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `recebimentos-${year}-${String(month).padStart(2, '0')}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-secondary-900">Relatórios</h1>
        <p className="mt-1 text-sm text-secondary-500">Recebimentos confirmados por competência e forma de pagamento.</p>
      </header>

      <form onSubmit={loadReport} className="flex flex-wrap items-end gap-3 border-y border-secondary-200 py-4">
        <label className="grid gap-1 text-sm text-secondary-700">
          Ano
          <Input type="number" min="2000" max="2100" value={year} onChange={(event) => setYear(Number(event.target.value))} className="w-28" />
        </label>
        <label className="grid gap-1 text-sm text-secondary-700">
          Mês
          <Input type="number" min="1" max="12" value={month} onChange={(event) => setMonth(Number(event.target.value))} className="w-24" />
        </label>
        <Button type="submit" loading={loading}><Search className="h-4 w-4" />Consultar</Button>
        <Button type="button" variant="outline" disabled={!report} onClick={exportCsv}><Download className="h-4 w-4" />Exportar CSV</Button>
      </form>

      {error && <div role="alert" className="rounded border border-danger-200 bg-danger-50 p-3 text-sm text-danger-700">{error}</div>}

      {report && (
        <>
          <section className="grid gap-4 sm:grid-cols-2">
            <div className="border-y border-secondary-200 py-4">
              <p className="text-sm text-secondary-500">Valor recebido</p>
              <p className="mt-1 text-2xl font-semibold text-secondary-900">{formatCurrency(report.valorLiquido)}</p>
            </div>
            <div className="border-y border-secondary-200 py-4">
              <p className="text-sm text-secondary-500">Pagamentos confirmados</p>
              <p className="mt-1 text-2xl font-semibold text-secondary-900">{report.quantidade}</p>
            </div>
          </section>

          <div className="overflow-x-auto border-y border-secondary-200">
            <table className="w-full text-left text-sm">
              <thead className="bg-secondary-50 text-xs uppercase text-secondary-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Forma de pagamento</th>
                  <th className="px-4 py-3 text-right font-medium">Pagamentos</th>
                  <th className="px-4 py-3 text-right font-medium">Valor líquido</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-secondary-100 bg-white">
                {report.porFormaPagamento.map((row) => (
                  <tr key={row.formaPagamento}>
                    <td className="px-4 py-3 text-secondary-800">{row.formaPagamento}</td>
                    <td className="px-4 py-3 text-right text-secondary-700">{row.quantidade}</td>
                    <td className="px-4 py-3 text-right font-medium text-secondary-900">{formatCurrency(row.valorLiquido)}</td>
                  </tr>
                ))}
                {report.porFormaPagamento.length === 0 && (
                  <tr><td colSpan={3} className="px-4 py-10 text-center text-secondary-500">Nenhum recebimento confirmado nesta competência.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}