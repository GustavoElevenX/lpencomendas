'use client';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import type { Attribution, EventName } from '@/lib/types';
import { cleanAttribution } from '@/lib/analytics';
import { local as localStorage, session as sessionStorage } from '@/lib/storage';
function gtag(..._args: unknown[]) {
  window.dataLayer ??= [];
  window.dataLayer.push(arguments);
}
type TrackingContext = {
  consent: boolean;
  visitorId?: string;
  sessionId?: string;
  attribution: Attribution;
  track: (name: EventName, data?: Record<string, string | number | boolean>) => void;
};
const Context = createContext<TrackingContext>({
  consent: false,
  attribution: {},
  track: () => {},
});
declare global {
  interface Window {
    dataLayer?: unknown[];
    fbq?: ((...args: unknown[]) => void) & {
      push?: (...args: unknown[]) => void;
      queue?: unknown[];
      callMethod?: (...args: unknown[]) => void;
      loaded?: boolean;
      version?: string;
    };
    _fbq?: Window['fbq'];
  }
}
export function TrackingProvider({
  children,
  config,
}: {
  children: React.ReactNode;
  config: { ga4: string; metaPixel: string };
}) {
  const [decision, setDecision] = useState<string | null>('loading');
  const [identity, setIdentity] = useState<{
    visitorId: string;
    sessionId: string;
    attribution: Attribution;
  } | null>(null);
  const path = usePathname();
  const lastPage = useRef('');
  useEffect(() => {
    setDecision(localStorage.getItem('mix-consent'));
  }, []);
  useEffect(() => {
    if (decision !== 'yes') return;
    let visitorId = localStorage.getItem('mix-visitor');
    if (!visitorId) {
      visitorId = crypto.randomUUID();
      localStorage.setItem('mix-visitor', visitorId);
    }
    let sessionId = sessionStorage.getItem('mix-session');
    if (!sessionId) {
      sessionId = crypto.randomUUID();
      sessionStorage.setItem('mix-session', sessionId);
    }
    const params = new URLSearchParams(location.search);
    const saved = sessionStorage.getItem('mix-attribution');
    let previous: Attribution | null = null;
    try {
      if (saved) previous = JSON.parse(saved);
    } catch {}
    const attribution: Attribution = cleanAttribution(
      previous || {
        ...Object.fromEntries(
          ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].flatMap((k) =>
            params.get(k) ? [[k, params.get(k)!.slice(0, 100)]] : [],
          ),
        ),
        referrer: document.referrer ? new URL(document.referrer).origin : '',
        device: window.innerWidth < 768 ? 'mobile' : 'desktop',
        entryPage: path,
      },
    );
    sessionStorage.setItem('mix-attribution', JSON.stringify(attribution));
    setIdentity({ visitorId, sessionId, attribution });
    if (config.ga4 && !document.getElementById('mix-ga')) {
      window.dataLayer ??= [];
      gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'granted' });
      gtag('js', new Date());
      gtag('config', config.ga4, {
        send_page_view: false,
        page_location: location.origin + path,
        page_referrer: attribution.referrer || '',
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
      });
      const script = document.createElement('script');
      script.id = 'mix-ga';
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${config.ga4}`;
      document.head.appendChild(script);
    }
    if (config.metaPixel && !window.fbq) {
      const fbq = ((...args: unknown[]) => {
        if (fbq.callMethod) fbq.callMethod(...args);
        else fbq.queue!.push(args);
      }) as NonNullable<Window['fbq']>;
      fbq.queue = [];
      fbq.loaded = true;
      fbq.version = '2.0';
      fbq.push = fbq;
      window.fbq = fbq;
      window._fbq ??= fbq;
      fbq('set', 'autoConfig', false, config.metaPixel);
      fbq('init', config.metaPixel, { external_id: visitorId });
      const script = document.createElement('script');
      script.id = 'mix-meta';
      script.async = true;
      script.src = 'https://connect.facebook.net/en_US/fbevents.js';
      document.head.appendChild(script);
    }
    if (config.ga4)
      gtag('consent', 'update', { analytics_storage: 'granted', ad_storage: 'granted' });
    if (config.metaPixel) window.fbq?.('consent', 'grant');
  }, [decision, config.ga4, config.metaPixel, path]);
  const track = useCallback(
    (name: EventName, data: Record<string, string | number | boolean> = {}) => {
      if (!identity || decision !== 'yes') return;
      const id = crypto.randomUUID();
      void fetch('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, name, ...identity, data }),
        keepalive: true,
      }).catch(() => {});
      if (config.ga4)
        gtag('event', name, {
          ...data,
          page_location: location.origin + path,
          page_referrer: identity.attribution.referrer || '',
        });
      if (config.metaPixel)
        window.fbq?.(
          name === 'page_view' ? 'track' : 'trackCustom',
          name === 'page_view' ? 'PageView' : name,
          data,
          { eventID: id },
        );
    },
    [identity, decision, config.ga4, config.metaPixel, path],
  );
  useEffect(() => {
    if (identity && lastPage.current !== path) {
      lastPage.current = path;
      track('page_view');
    }
  }, [identity, path, track]);
  function choose(value: string) {
    localStorage.setItem('mix-consent', value);
    setDecision(value);
    if (value === 'no') {
      localStorage.removeItem('mix-visitor');
      sessionStorage.removeItem('mix-session');
      sessionStorage.removeItem('mix-attribution');
      setIdentity(null);
      lastPage.current = '';
      if (window.fbq) window.fbq('consent', 'revoke');
      if (config.ga4)
        gtag('consent', 'update', { analytics_storage: 'denied', ad_storage: 'denied' });
    }
  }
  return (
    <Context.Provider
      value={{
        consent: decision === 'yes',
        ...identity,
        attribution: identity?.attribution || {},
        track,
      }}
    >
      {children}
      {decision === null ? (
        <aside className="consent" aria-label="Preferências de privacidade">
          <div>
            <strong>Sua privacidade faz parte do cuidado.</strong>
            <p>
              Com sua permissão, usamos métricas para melhorar a experiência e medir campanhas.{' '}
              <a href="/privacidade">Saiba mais</a>.
            </p>
          </div>
          <button className="button outline" onClick={() => choose('no')}>
            Só essenciais
          </button>
          <button className="button" onClick={() => choose('yes')}>
            Permitir métricas
          </button>
        </aside>
      ) : null}
      <button className="privacy-control" onClick={() => setDecision(null)}>
        Preferências de privacidade
      </button>
    </Context.Provider>
  );
}
export const useTracking = () => useContext(Context);
