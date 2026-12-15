import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck, CarFront } from "lucide-react";
import { PrivacyControls } from "@/features/privacy/PrivacyControls";
import styles from "./page.module.css";
import { getPublicCompany } from "@/server/public-company";
export async function generateMetadata(): Promise<Metadata> {
  const company = await getPublicCompany();
  return {
    title: "Política de Privacidade",
    description: `Entenda o uso de dados, as preferências do navegador e o atendimento da ${company.name}.`,
  };
}
export default async function PrivacyPage() {
  const company = await getPublicCompany();
  return (
    <main id="conteudo" className={`${styles.page} container`}>
      <p className="eyebrow">Transparência em cada etapa</p>
      <h1>
        POLÍTICA DE
        <br />
        <span>PRIVACIDADE.</span>
      </h1>
      <p className={styles.date}>Última atualização: 13 de dezembro de 2026.</p>
      <PrivacyControls />
      <div className={styles.notice}>
        <ShieldCheck size={28} />
        <p>
          Esta página descreve o site da {company.name}. A identificação da
          empresa responsável, seu contato de privacidade e os detalhes dos
          fornecedores deverão ser preenchidos antes da operação comercial.
        </p>
      </div>
      <div className={styles.content}>
        <section>
          <h2>1. Quem é responsável</h2>
          <p>
            {company.name}: ainda é necessário conferir os dados empresariais.
            Não há razão social, CNPJ ou canal empresarial de privacidade
            configurados. Um local citado como referência de endereço não assume
            responsabilidade por este site.
          </p>
          <p>
            Na versão comercial, a revenda que decidir as finalidades e os meios
            de uso dos dados deverá ser identificada aqui, junto de um canal
            para solicitações sobre privacidade.
          </p>
        </section>
        <section>
          <h2>2. Quais dados são utilizados</h2>
          <p>
            O formulário de interesse solicita nome e telefone. O veículo
            escolhido acompanha o atendimento. O formulário de visita solicita
            também a data e o horário desejados. Não solicitamos CPF, idade ou
            sexo no primeiro contato.
          </p>
          <p>
            Esses campos ficam temporariamente na memória da página e são
            descartados ao fechar o formulário ou sair da página. Os formulários
            públicos de interesse e visita não gravam esses dados no banco de
            gestão; preparam a mensagem de WhatsApp. Separadamente, usuários
            autorizados do painel podem registrar manualmente nomes, telefone e
            e-mail de clientes; documento e endereço, quando necessários à
            negociação; dados de fornecedores, negociações e referências de
            pagamentos. Os registros ficam no banco da revenda, com acesso
            conforme o perfil. A venda preserva os dados do cliente registrados
            na negociação, mesmo que o cadastro seja atualizado posteriormente.
          </p>
        </section>
        <section>
          <h2>3. Para que os dados servem</h2>
          <p>
            As informações são utilizadas para preparar o atendimento solicitado
            sobre um veículo ou uma visita. Não são utilizadas por esta
            aplicação para publicidade, análise de crédito ou envio de
            campanhas.
          </p>
          <p>
            O formulário pede uma autorização específica para o contato
            solicitado. Antes da operação comercial, a revenda deverá documentar
            a base legal adequada para cada finalidade real, sem presumir que
            uma única autorização permite qualquer utilização dos dados.
          </p>
        </section>
        <section>
          <h2>4. Como funciona o WhatsApp</h2>
          <p>
            O contato desta apresentação está configurado para o WhatsApp +55
            (47) 99159-7258.
          </p>
          <p>
            Ao continuar pelo formulário, o botão abre o WhatsApp com uma
            mensagem preparada contendo nome, telefone e veículo de interesse;
            na solicitação de visita, também incluirá data e horário. A abertura
            do serviço pode disponibilizar essas informações ao WhatsApp. O
            visitante revisa a mensagem e decide se deseja enviá-la ao
            destinatário.
          </p>
          <p>
            O WhatsApp e os demais serviços externos possuem suas próprias
            regras de privacidade. Eventuais mensagens enviadas poderão
            permanecer no serviço e nos registros da equipe destinatária,
            conforme as configurações e práticas que deverão ser informadas pela
            revenda.
          </p>
        </section>
        <section>
          <h2>5. Preferências salvas no navegador</h2>
          <p>
            Somente com sua permissão, usamos o armazenamento local do navegador
            (localStorage) para guardar o tema escolhido na chave{" "}
            <code>vertice-theme</code> e os identificadores dos veículos
            favoritos em <code>vertice-favorites</code>. Essas preferências não
            contêm os dados preenchidos nos formulários e permanecem no
            dispositivo até serem alteradas ou removidas. Sem autorização, tema
            e favoritos funcionam temporariamente na página, sem persistência
            para a próxima visita.
          </p>
          <p>
            Você pode permitir, recusar ou alterar essa escolha no botão
            “Gerenciar preferências” desta página, acessível por “Privacidade e
            cookies” no rodapé. Ao recusar ou revogar a permissão, os dados
            locais de tema e favoritos são removidos. Guardamos apenas o
            registro da decisão na chave vertice-privacy, com sua data, versão e
            validade de 180 dias; ao expirar, a escolha será solicitada
            novamente. Também é possível apagar essas informações nas
            configurações de dados do site no navegador. Na apresentação atual,
            não instalamos ferramentas de publicidade, rastreadores de marketing
            ou análise de audiência. A inclusão desses recursos exigirá revisar
            esta política e os controles de preferência aplicáveis.
          </p>
        </section>
        <section>
          <h2>6. Acesso administrativo e fornecedores</h2>
          <p>
            Na área administrativa, cookies de sessão necessários mantêm o
            usuário autenticado. Esses cookies são separados das preferências
            opcionais de tema e favoritos. O serviço de autenticação também pode
            tratar o endereço IP para limitar tentativas de acesso. As sessões
            possuem validade limitada e podem ser encerradas pelo usuário.
          </p>
          <p>
            Na configuração prevista para a Vercel, o banco PostgreSQL e o
            armazenamento de fotos são serviços externos contratados pela
            revenda. Suas identificações, regiões de armazenamento e condições
            de tratamento deverão ser preenchidas nesta política antes da
            operação real. Fotos publicadas nos anúncios são acessíveis ao
            público; não devem conter documentos pessoais ou informações
            sigilosas.
          </p>
          <h2>Links externos e dados técnicos</h2>
          <p>
            O mapa pontilhado e sua visualização de endereço são arquivos e
            componentes locais. Google Maps, Facebook e Instagram são acessados
            somente quando o visitante segue os respectivos links. Ao sair do
            site, esses serviços poderão tratar dados segundo suas próprias
            políticas.
          </p>
          <p>
            O servidor que entrega o site pode processar informações técnicas,
            como endereço IP e registros de acesso. O provedor de hospedagem, as
            finalidades desses registros e sua retenção ainda precisam ser
            definidos para a publicação comercial.
          </p>
        </section>
        <section>
          <h2>7. Segurança e retenção</h2>
          <p>
            As preferências do visitante permanecem no navegador e os campos dos
            formulários públicos são temporários. O painel administrativo mantém
            registros operacionais no servidor, com acesso por usuário e perfil
            e histórico de alterações. A revenda deverá definir a retenção
            desses registros, dos backups e dos dados pessoais neles contidos
            antes de iniciar o uso real. Isso não significa que serviços
            externos ou a hospedagem nunca processem dados.
          </p>
          <p>
            Para a operação comercial, a revenda deverá definir controles de
            acesso, proteção das comunicações, fornecedores autorizados e prazos
            de retenção para os registros que efetivamente mantiver. Nenhum
            sistema pode prometer segurança absoluta.
          </p>
        </section>
        <section>
          <h2>8. Seus direitos e como solicitar atendimento</h2>
          <p>
            Nos termos aplicáveis da LGPD, o titular pode solicitar confirmação
            de tratamento, acesso, correção e informações sobre
            compartilhamento, além de exclusão, bloqueio, anonimização e
            revogação de consentimento quando cabíveis. Algumas solicitações
            dependem da base legal e de obrigações de conservação.
          </p>
          <p>
            O canal da empresa responsável deverá constar nesta página antes da
            operação comercial. Na apresentação, para remover tema e favoritos,
            apague os dados locais deste site no navegador. Para mensagens
            enviadas pelo WhatsApp, a solicitação deve ser dirigida também à
            empresa destinatária.
          </p>
          <p>
            Consulte as orientações oficiais sobre{" "}
            <a
              href="https://www.gov.br/anpd/pt-br/assuntos/titular-de-dados-1/direito-dos-titulares"
              target="_blank"
              rel="noreferrer"
            >
              direitos dos titulares na ANPD
            </a>
            .
          </p>
        </section>
        <section>
          <h2>9. Atualizações desta política</h2>
          <p>
            Esta política deverá acompanhar qualquer alteração nos formulários,
            no armazenamento, no atendimento, nos fornecedores e nas finalidades
            de uso. A data de revisão será atualizada no início da página.
          </p>
        </section>
      </div>
      <Link href="/#estoque" className="button">
        <CarFront size={22} />
        Voltar ao estoque
      </Link>
    </main>
  );
}
