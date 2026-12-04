'use client';
import { useState } from 'react';
import { LockKeyhole } from 'lucide-react';
import { api } from '@/lib/client-api';
import { Brand } from './brand';
export function AdminLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  return (
    <main id="conteudo" className="admin-login">
      <Brand />
      <LockKeyhole size={32} />
      <h1>Central da equipe</h1>
      <p>Atendimento, inteligência comercial e produção.</p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError('');
          try {
            await api('/api/admin/login', { email, password });
            location.assign('/admin');
          } catch (err) {
            setError((err as Error).message);
            setBusy(false);
          }
        }}
      >
        <label className="field">
          E-mail (se usar Supabase Auth)
          <input
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label className="field">
          Senha
          <input
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        {error ? (
          <p className="error" role="alert">
            {error}
          </p>
        ) : null}
        <button className="button" disabled={busy}>
          {busy ? 'Entrando…' : 'Entrar na central'}
        </button>
      </form>
      <small>Acesso restrito. A configuração inicial está documentada no projeto.</small>
    </main>
  );
}
