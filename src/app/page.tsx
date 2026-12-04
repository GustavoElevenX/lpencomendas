import type { CSSProperties } from 'react';
import { readCatalog, readSettings } from '@/server/repository';
import { publicCatalog, publicSettings } from '@/server/public-data';
import { Brand } from '@/components/brand';
import { Media } from '@/components/media';
import { Calculator } from '@/components/calculator';
import { FlavorGallery } from '@/components/flavor-gallery';
import { TrackingProvider } from '@/components/tracking';
import { occasions, formatVolume } from '@/lib/types';
import { orderVolume } from '@/lib/recommendation';
import { campaignImages } from '@/lib/media-assets';
export const dynamic = 'force-dynamic';
export const metadata = { alternates: { canonical: '/' } };
const faq = [
  [
    'Como faço uma encomenda?',
    'Escolha um pacote ou monte sua combinação, informe o agendamento e seus dados. Salve a solicitação e envie a mensagem pelo WhatsApp para continuar com a equipe.',
  ],
  [
    'Como saber a quantidade ideal de suco?',
    'Nossa referência é de dois copos de 200 ml por pessoa. A calculadora sugere 400 ml por convidado e permite personalização.',
  ],
  [
    'Posso escolher diferentes sabores?',
    'Sim. Combine os sabores e tamanhos disponíveis como preferir.',
  ],
  [
    'Posso alterar os pacotes sugeridos?',
    'Sim. Ao personalizar, sua encomenda passa a ter um orçamento próprio, calculado pela equipe com base nos produtos escolhidos.',
  ],
  [
    'Existe pedido mínimo?',
    'Não existe pedido mínimo. Você escolhe a quantidade que faz sentido para a sua celebração.',
  ],
  [
    'Qual a antecedência necessária?',
    'Pelo menos 48 horas corridas. Data, horário e disponibilidade dependem da confirmação da equipe.',
  ],
  [
    'Posso solicitar entrega?',
    'Sim. Informe o endereço; a equipe confirmará a região atendida e a taxa de entrega.',
  ],
  [
    'Posso retirar em uma loja?',
    'Sim, nas unidades disponibilizadas e validadas pela equipe durante o agendamento.',
  ],
  [
    'Empresas podem encomendar?',
    'Sim. Atendemos pessoas físicas e jurídicas, inclusive confraternizações empresariais.',
  ],
  [
    'Existem opções sem açúcar?',
    'As opções com e sem açúcar aparecem conforme a disponibilidade configurada para cada produto e tamanho. Quando não informada, confirme com a equipe.',
  ],
  [
    'Como funciona o pagamento?',
    'Os valores e o pagamento são combinados diretamente com a equipe pelo WhatsApp, após a análise da solicitação.',
  ],
];
export default async function Home() {
  const [rawCatalog, rawSettings] = await Promise.all([readCatalog(), readSettings()]);
  const catalog = publicCatalog(rawCatalog);
  const settings = publicSettings(rawSettings);
  const brand = settings.brand;
  return (
    <TrackingProvider config={settings.tracking}>
      <div
        style={
          {
            '--primary': brand.primary,
            '--accent': brand.accent,
            '--heading':
              brand.headingFont === 'sans' ? 'DM Sans, sans-serif' : 'Fraunces, Georgia, serif',
          } as CSSProperties
        }
      >
        <header className="site-header">
          <div className="container nav">
            <Brand logo={brand.logo} />
            <nav aria-label="Menu principal">
              <a href="#ocasioes">Ocasiões</a>
              <a href="#pacotes">Pacotes</a>
              <a href="#sabores">Sabores</a>
              <a href="#como-funciona">Como funciona</a>
            </nav>
            <a href="/encomenda" className="button small">
              Montar encomenda
            </a>
          </div>
        </header>
        <main id="conteudo">
          <section className="hero">
            <div className="container hero-grid">
              <div className="hero-copy">
                {brand.campaignLogo ? (
                  <img src={brand.campaignLogo} alt="Dezembro Mix" className="campaign-logo" />
                ) : null}
                <p className="campaign-label">DEZEMBRO MIX — TEMPORADA DE CELEBRAÇÕES</p>
                <h1>{brand.headline}</h1>
                <p className="hero-description">{brand.subtitle}</p>
                <div className="hero-actions">
                  <a className="button yellow" href="/encomenda">
                    Montar minha encomenda
                  </a>
                  <a className="hero-secondary" href="#calculadora">
                    Descobrir a quantidade ideal
                  </a>
                </div>
              </div>
              <div className="hero-media">
                <Media
                  src={brand.hero}
                  alt="Sucos Mix de cajá, caju, maracujá e graviola"
                  className="hero-photo"
                  sizes="(max-width: 650px) 85vw, 480px"
                  priority
                />
                <div className="media-caption">
                  <span>Você cuida da celebração.</span>
                  <strong>A Mix cuida dos sabores.</strong>
                </div>
              </div>
            </div>
          </section>
          <div className="promise-band">
            <div className="container">
              <span>Encomendas personalizadas</span>
              <span>Para pessoas e empresas</span>
              <span>Entrega ou retirada</span>
              <span>48h de antecedência</span>
            </div>
          </div>
          <section id="ocasioes" className="section container">
            <div className="section-heading">
              <h2>
                Qual momento
                <br /> vamos celebrar?
              </h2>
              <p>
                Cada encontro tem seu jeito.
                <br /> A sua encomenda também pode ter.
              </p>
            </div>
            <div className="occasion-list">
              {occasions.map((occasion, i) => (
                <a key={occasion} href={`/encomenda?occasion=${encodeURIComponent(occasion)}`}>
                  <span>{occasion}</span>
                  <span className="occasion-action">Escolher</span>
                </a>
              ))}
            </div>
          </section>
          <section className="journeys container">
            <div>
              <h2>
                Uma celebração.
                <br /> Do seu jeito.
              </h2>
            </div>
            <article>
              <h3>Encontre o pacote ideal</h3>
              <p>
                Informe quantas pessoas estarão presentes e receba uma sugestão personalizada de
                sucos.
              </p>
              <a className="text-link" href="#calculadora">
                Encontrar meu pacote
              </a>
            </article>
            <article>
              <h3>Monte do seu jeito</h3>
              <p>
                Escolha seus sabores favoritos, combine diferentes tamanhos e personalize cada
                detalhe.
              </p>
              <a className="text-link" href="/encomenda?manual=1">
                Personalizar encomenda
              </a>
            </article>
          </section>
          <section id="calculadora" className="calculator-section">
            <div className="container calculator-grid">
              <div>
                <h2>
                  Não sabe quanto pedir?
                  <br /> <em>A Mix te ajuda.</em>
                </h2>
                <p>
                  Conte quantas pessoas participarão da sua celebração e descubra a quantidade
                  recomendada de sucos.
                </p>
                <p className="subtle">
                  Dois copos de 200 ml por pessoa como referência. Sem pedido mínimo, sem
                  complicação.
                </p>
              </div>
              <Calculator max={settings.maxGuests} consumption={settings.consumptionMl} />
            </div>
          </section>
          <section id="pacotes" className="section container">
            <div className="section-heading wide">
              <h2>
                A combinação perfeita
                <br /> para cada celebração.
              </h2>
              <p>
                Quatro sugestões para começar.
                <br /> Liberdade para deixar tudo com a sua cara.
              </p>
            </div>
            <div className="package-grid">
              {catalog.packages.map((p) => {
                const volume = orderVolume(p.items, catalog.skus);
                return (
                  <article
                    className={`package${p.image ? '' : ' package-without-photo'}`}
                    key={p.id}
                  >
                    {p.image ? (
                      <Media src={p.image} alt={`Pacote de sucos para ${p.guests} pessoas`} />
                    ) : null}
                    <div className="package-content">
                      <p className="package-volume">
                        {formatVolume(volume)} · {Math.floor(volume / 200)} copos
                      </p>
                      <h3>
                        {p.guests}
                        <span> pessoas</span>
                      </h3>
                      <ul>
                        {p.items.map((i) => {
                          const s = catalog.skus.find((s) => s.id === i.skuId);
                          return (
                            <li key={i.skuId}>
                              {i.quantity} ×{' '}
                              {catalog.products.find((x) => x.id === s?.productId)?.name} —{' '}
                              {formatVolume(s?.volumeMl || 0)}
                            </li>
                          );
                        })}
                      </ul>
                      {p.available ? (
                        <>
                          <a className="button" href={`/encomenda?package=${p.id}`}>
                            Escolher este pacote
                          </a>
                          <a className="text-link" href={`/encomenda?package=${p.id}&customize=1`}>
                            Personalizar pacote
                          </a>
                        </>
                      ) : (
                        <>
                          <p className="subtle">Algum sabor está indisponível.</p>
                          <a className="button outline" href={`/encomenda?guests=${p.guests}`}>
                            Encontrar alternativas
                          </a>
                        </>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
          <section id="sabores" className="section container flavors-section">
            <div className="section-heading wide">
              <h2>
                Uma celebração
                <br /> cheia de sabores.
              </h2>
              <p>
                Dos clássicos aos seus favoritos.
                <br /> Escolha os sabores que vão à sua mesa.
              </p>
            </div>
            <FlavorGallery catalog={catalog} />
            <div className="sizes-showcase">
              <Media
                src={campaignImages.sizes}
                alt="Suco Mix de maracujá nas embalagens de 200 ml, 300 ml, 1 L, 2 L e 5 L"
                sizes="(max-width: 650px) 90vw, 420px"
              />
              <div>
                <h3>Seu sabor favorito, no tamanho da sua celebração.</h3>
                <p>
                  Combine os tamanhos disponíveis e escolha a quantidade que faz sentido para o seu
                  encontro.
                </p>
                <a className="text-link" href="/encomenda?manual=1">
                  Escolher sabores e tamanhos
                </a>
              </div>
            </div>
          </section>
          <section className="corporate">
            <div className="container corporate-grid">
              <Media src={brand.corporate} alt="Garrafas de sucos Mix em diferentes sabores" />
              <div>
                <h2>O sucesso da sua empresa também merece ser celebrado.</h2>
                <p>
                  Reúna sua equipe, celebre as conquistas do ano e surpreenda seus colaboradores com
                  uma encomenda personalizada de sucos naturais.
                </p>
                <a
                  className="button yellow"
                  href={`/encomenda?type=pj&occasion=${encodeURIComponent(occasions[0])}`}
                >
                  Montar encomenda empresarial
                </a>
              </div>
            </div>
          </section>
          <section id="como-funciona" className="section container">
            <div className="section-heading">
              <h2>
                Da sua ideia
                <br /> à sua celebração.
              </h2>
              <p>
                Encomendar é simples.
                <br /> A gente cuida de cada etapa com você.
              </p>
            </div>
            <ol className="how-steps">
              {[
                'Descubra a quantidade ideal ou escolha seus produtos.',
                'Personalize os sabores da encomenda.',
                'Escolha a data e a modalidade de recebimento.',
                'Finalize com nossa equipe pelo WhatsApp.',
              ].map((s, i) => (
                <li key={s}>
                  <span>{i + 1}</span>
                  <p>{s}</p>
                </li>
              ))}
            </ol>
            <p className="info-note">
              Planeje com pelo menos 48 horas de antecedência. Toda solicitação está sujeita à
              confirmação da equipe comercial.
            </p>
          </section>
          <section className="faq-section">
            <div className="container faq-grid">
              <div>
                <h2>
                  Ainda tem
                  <br /> alguma dúvida?
                </h2>
                <p>
                  A gente te ajuda a preparar
                  <br /> o próximo encontro.
                </p>
              </div>
              <div>
                {faq.map(([q, a]) => (
                  <details key={q}>
                    <summary>{q}</summary>
                    <p>{a}</p>
                  </details>
                ))}
              </div>
            </div>
          </section>
          <section className="final-cta">
            <div className="container">
              <h2>{brand.finalHeadline}</h2>
              <p>Planeje sua celebração com antecedência e deixe os sabores por nossa conta.</p>
              <a className="button yellow" href="/encomenda">
                Montar minha encomenda agora
              </a>
            </div>
          </section>
        </main>
        <footer className="site-footer container">
          <Brand logo={brand.logo} />
          <span>
            São Luís, Maranhão.
            <br /> Bons encontros, grandes sabores.
          </span>
          <a href="/privacidade">Privacidade</a>
          <a href="/admin">Área da equipe</a>
        </footer>
      </div>
    </TrackingProvider>
  );
}
