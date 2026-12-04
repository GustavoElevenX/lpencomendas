'use client';
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main id="conteudo" className="container section">
      <h1>Vamos tentar de novo?</h1>
      <p>Não foi possível carregar esta etapa. Seu carrinho salvo continua no navegador.</p>
      <button className="button" onClick={reset}>
        Tentar novamente
      </button>
      <p>
        <a href="/">Voltar à campanha</a>
      </p>
    </main>
  );
}
