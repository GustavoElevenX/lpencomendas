'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/client-api';
export function ConversionDispatcher() {
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    api('/api/admin/conversions')
      .then(setCounts)
      .catch(() => {});
  }, []);
  return (
    <div className="admin-panel">
      <h2>Conversões confirmadas · Meta CAPI</h2>
      <p>
        Envio explícito das conversões autorizadas e enfileiradas na confirmação administrativa.
        Cada venda usa um event_id estável; a integração recebe somente um identificador
        pseudonimizado e o valor confirmado.
      </p>
      <p>
        Pendentes: {counts.pending || 0} · Enviadas: {counts.sent || 0} · Com falha:{' '}
        {counts.failed || 0} · Ignoradas: {counts.skipped || 0}
      </p>
      <button
        className="button outline small"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setMessage('');
          try {
            const result = await api('/api/admin/conversions', {});
            setMessage(
              `${result.sent} enviadas, ${result.failed} com falha, ${result.skipped} ignoradas.`,
            );
            setCounts(await api('/api/admin/conversions'));
          } catch (e) {
            setMessage((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? 'Enviando…' : 'Enviar conversões pendentes'}
      </button>
      <p role="status">{message}</p>
    </div>
  );
}
