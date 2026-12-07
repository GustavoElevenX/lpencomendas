import type { CSSProperties } from 'react';
import { readCatalog, readSettings } from '@/server/repository';
import { publicCatalog, publicSettings } from '@/server/public-data';
import { Brand } from '@/components/brand';
import { Media } from '@/components/media';
import { QuickOrder } from '@/components/quick-order';
import { TrackingProvider } from '@/components/tracking';
import './quick-order.css';

export const dynamic = 'force-dynamic';
export const metadata = { alternates: { canonical: '/' } };

export default async function Home() {
  const [c, s] = await Promise.all([readCatalog(), readSettings()]);
  const catalog = publicCatalog(c);
  const settings = publicSettings(s);
  const { brand } = settings;
  return (
    <TrackingProvider config={settings.tracking}>
      <div
        className="quick-store"
        style={
          {
            '--primary': brand.primary,
            '--accent': brand.accent,
            '--heading': 'Outfit Variable, sans-serif',
            '--body': 'Manrope Variable, sans-serif',
          } as CSSProperties
        }
      >
        <header className="quick-header container">
          <Brand logo={brand.logo} />
          <span>São Luís · Encomendas para retirada</span>
          <a href="/campanha-completa">Ver a campanha completa</a>
        </header>
        <main id="conteudo" className="container quick-main">
          <div className="quick-intro">
            <div>
              <h1>
                Pacotes prontos
                <br /> para o seu encontro.
              </h1>
              <p>
                Escolha uma das nossas quatro combinações. Se preferir, monte um combo
                personalizado.
              </p>
            </div>
            <Media
              src={brand.hero}
              alt="Garrafas de sucos naturais da Casa de Sucos Mix"
              className="quick-welcome-photo"
              sizes="(max-width: 650px) 90px, 210px"
              priority
            />
          </div>
          <ol className="quick-journey" aria-label="Como montar sua encomenda">
            <li>
              <span>1</span> Escolha seu pacote
            </li>
            <li>
              <span>2</span> Confira a encomenda
            </li>
            <li>
              <span>3</span> Combine a retirada
            </li>
          </ol>
          <QuickOrder catalog={catalog} settings={settings} />
        </main>
        <footer className="container quick-footer">
          <span>Casa de Sucos Mix · São Luís, MA</span>
          <a href="/privacidade">Privacidade</a>
          <a href="/admin">Área da equipe</a>
        </footer>
      </div>
    </TrackingProvider>
  );
}
