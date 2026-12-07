import type { Metadata, Viewport } from 'next';
import '@fontsource/dm-sans/400.css';
import '@fontsource/dm-sans/500.css';
import '@fontsource/dm-sans/600.css';
import '@fontsource/dm-sans/700.css';
import '@fontsource/fraunces/400.css';
import '@fontsource/fraunces/600.css';
import '@fontsource-variable/outfit';
import '@fontsource-variable/manrope';
import './globals.css';
import './public-type.css';
export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  title: {
    default: 'Dezembro Mix 2026 | Grandes momentos, grandes sabores',
    template: '%s | Dezembro Mix',
  },
  description:
    'Sucos naturais para celebrar em São Luís. Descubra a quantidade ideal, personalize sua encomenda e fale com a Casa de Sucos Mix.',
  openGraph: {
    title: 'Grandes momentos merecem grandes sabores.',
    description: 'Dezembro Mix 2026. Você cuida da celebração. A Mix cuida dos sabores.',
    locale: 'pt_BR',
    type: 'website',
    images: ['/opengraph-image'],
  },
};
export const viewport: Viewport = { themeColor: '#ad2535', width: 'device-width', initialScale: 1 };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" data-scroll-behavior="smooth">
      <body>
        <a className="skip-link" href="#conteudo">
          Pular para o conteúdo
        </a>
        {children}
      </body>
    </html>
  );
}
