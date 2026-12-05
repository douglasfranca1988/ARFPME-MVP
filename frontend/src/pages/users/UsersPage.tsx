import { FormEvent, useEffect, useState } from 'react';
import { UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { api } from '@/services/api';

interface AccessProfile {
  id: string;
  nome: string;
}

interface AppUser {
  id: string;
  nome: string;
  email: string;
  ativo: boolean;
  doisFatoresAtivo: boolean;
  perfis: Array<{ perfil: AccessProfile }>;
}

export function UsersPage() {
  const { toast } = useToast();
  const [users, setUsers] = useState<AppUser[]>([]);
  const [profiles, setProfiles] = useState<AccessProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  async function loadUsers() {
    setLoading(true);
    try {
      const [usersResponse, profilesResponse] = await Promise.all([
        api.get('/users', { params: { page: 1, limit: 100 } }),
        api.get<AccessProfile[]>('/users/profiles'),
      ]);
      setUsers(usersResponse.data.data);
      setProfiles(profilesResponse.data);
    } catch (error: any) {
      toast({ title: error.response?.data?.message || 'Não foi possível carregar usuários', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadUsers();
  }, []);

  async function createUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    setSaving(true);
    try {
      await api.post('/users', {
        nome: values.get('nome'),
        email: values.get('email'),
        password: values.get('password'),
        perfilIds: values.getAll('perfilIds'),
      });
      form.reset();
      toast({ title: 'Usuário criado', variant: 'success' });
      await loadUsers();
    } catch (error: any) {
      const message = error.response?.data?.message;
      toast({ title: Array.isArray(message) ? message.join(', ') : message || 'Não foi possível criar o usuário', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(user: AppUser) {
    try {
      await api.put(`/users/${user.id}`, { ativo: !user.ativo });
      toast({ title: user.ativo ? 'Usuário desativado' : 'Usuário ativado', variant: 'success' });
      await loadUsers();
    } catch (error: any) {
      toast({ title: error.response?.data?.message || 'Não foi possível atualizar o usuário', variant: 'destructive' });
    }
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-secondary-900">Usuários</h1>
        <p className="mt-1 text-sm text-secondary-500">Contas de acesso e perfis de permissão.</p>
      </header>

      <details className="border-y border-secondary-200 py-3">
        <summary className="flex cursor-pointer list-none items-center gap-2 py-2 text-sm font-medium text-secondary-800"><UserPlus className="h-4 w-4" />Criar usuário</summary>
        <form onSubmit={createUser} className="grid gap-3 pt-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="grid gap-1 text-sm text-secondary-700">Nome<Input name="nome" required minLength={2} maxLength={200} /></label>
          <label className="grid gap-1 text-sm text-secondary-700">E-mail<Input name="email" type="email" required /></label>
          <label className="grid gap-1 text-sm text-secondary-700">Senha inicial<Input name="password" type="password" required minLength={8} autoComplete="new-password" /></label>
          <label className="grid gap-1 text-sm text-secondary-700">Perfis
            <select name="perfilIds" multiple required size={Math.min(Math.max(profiles.length, 2), 4)} className="min-h-10 rounded-lg border border-secondary-300 bg-white px-3 py-2 text-sm">
              {profiles.map((profile) => <option key={profile.id} value={profile.id}>{profile.nome}</option>)}
            </select>
          </label>
          <div className="sm:col-span-2 lg:col-span-4"><Button type="submit" loading={saving}>Salvar usuário</Button></div>
        </form>
      </details>

      <div className="overflow-x-auto border-y border-secondary-200">
        <table className="w-full min-w-[700px] text-left text-sm">
          <thead className="bg-secondary-50 text-xs uppercase text-secondary-500"><tr><th className="px-4 py-3 font-medium">Nome</th><th className="px-4 py-3 font-medium">E-mail</th><th className="px-4 py-3 font-medium">Perfis</th><th className="px-4 py-3 font-medium">2FA</th><th className="px-4 py-3 font-medium">Status</th><th className="px-4 py-3" /></tr></thead>
          <tbody className="divide-y divide-secondary-100 bg-white">
            {loading ? <tr><td colSpan={6} className="px-4 py-10 text-center text-secondary-500">Carregando usuários...</td></tr> : users.length === 0 ? <tr><td colSpan={6} className="px-4 py-10 text-center text-secondary-500">Nenhum usuário cadastrado.</td></tr> : users.map((user) => (
              <tr key={user.id}><td className="px-4 py-3 font-medium text-secondary-900">{user.nome}</td><td className="px-4 py-3 text-secondary-600">{user.email}</td><td className="px-4 py-3 text-secondary-600">{user.perfis.map(({ perfil }) => perfil.nome).join(', ') || 'Sem perfil'}</td><td className="px-4 py-3 text-secondary-600">{user.doisFatoresAtivo ? 'Ativo' : 'Inativo'}</td><td className="px-4 py-3 text-secondary-600">{user.ativo ? 'Ativo' : 'Inativo'}</td><td className="px-4 py-3 text-right"><Button type="button" variant="outline" size="sm" disabled={user.email === 'admin@arfpme.org.br'} onClick={() => void toggleActive(user)}>{user.ativo ? 'Desativar' : 'Ativar'}</Button></td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}