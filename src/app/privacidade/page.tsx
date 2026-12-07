import { Brand } from '@/components/brand';
export const metadata = { title: 'Privacidade', alternates: { canonical: '/privacidade' } };
export default function Privacy() {
  return (
    <>
      <header className="site-header">
        <div className="container nav">
          <Brand />
          <a href="/">Voltar à campanha</a>
        </div>
      </header>
      <main id="conteudo" className="container prose section">
        <h1>Seus dados, com cuidado.</h1>
        <p>
          Esta central recebe solicitações de encomendas da Casa de Sucos Mix, em São Luís.
          Coletamos nome, WhatsApp, unidade e agendamento de retirada, preferência de pagamento e,
          quando aplicável, empresa e documento solicitado pela equipe.
        </p>
        <h2>Para que usamos os dados</h2>
        <p>
          Para atender à sua solicitação, elaborar orçamento, combinar a retirada e organizar
          produção. A solicitação não confirma uma venda nem reserva automaticamente a data.
        </p>
        <h2>O que fica no seu navegador</h2>
        <p>
          O carrinho guarda somente sabores, quantidades e preferências para que você possa retomar
          a montagem. Não guardamos nome, telefone, documento ou endereço no armazenamento local. A
          escolha sobre métricas também é lembrada.
        </p>
        <h2>Métricas e campanhas</h2>
        <p>
          Com sua permissão, registramos navegação e etapas da encomenda usando identificadores
          aleatórios, origem de campanha e tipo de dispositivo. Não enviamos nome, telefone,
          documento ou endereço em eventos comuns de analytics. Ferramentas da Meta e Google só são
          carregadas quando configuradas e autorizadas.
        </p>
        <h2>WhatsApp e fornecedores</h2>
        <p>
          Ao abrir o WhatsApp, você acessa um serviço externo. Revise o resumo e envie a mensagem
          para continuar. A aplicação pode usar provedores de hospedagem, banco de dados e
          armazenamento para operar o atendimento.
        </p>
        <h2>Seus direitos e retenção</h2>
        <p>
          Você pode pedir acesso, correção ou exclusão pelos canais oficiais da Casa de Sucos Mix,
          informando o código da solicitação. Os dados devem permanecer apenas pelo período
          necessário ao atendimento e às obrigações aplicáveis. O responsável e o canal específico
          de privacidade serão validados pela empresa antes da publicação.
        </p>
        <p>
          Você pode revisar o consentimento pelo controle “Preferências de privacidade” presente na
          campanha e no montador.
        </p>
        <a className="button" href="/">
          Voltar ao Dezembro Mix
        </a>
      </main>
    </>
  );
}
