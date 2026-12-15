# Vértice Motors

O site público permanece como apresentação da revenda. A gestão agora é **Clarideias
Digital**, com cadastro de várias revendas, dados separados por empresa, identidade
pública por domínio e API de catálogo para integração. Consulte [Multiempresa](docs/MULTIEMPRESA.md).

Apresentação de uma revenda brasileira, desenvolvida em Next.js, React e TypeScript. Identidade em marfim mineral, azul profundo, cobre e champanhe, com tema claro padrão e tema escuro opcional; Chakra Petch nos títulos e Poppins nos demais textos, ambas locais.

## Executar

Requer Node.js 22.12 ou superior. Para o painel local, Docker Desktop iniciado.

```sh
npm install
npm run dev
```

Abra o endereço informado pelo terminal. Para escolher a porta: `npm run dev -- --port 3001`.

```sh
npm run build
npm start
npm run typecheck
```

## Organização

- `src/app`: rotas, layout, metadados e página 404.
- `src/features/hero`: hero da página inicial.
- `src/features/brands`: marquee de marcas, derivado do estoque.
- `src/features/about`: apresentação da revenda.
- `src/features/inventory`: busca, filtros, favoritos e cards.
- `src/features/vehicle`: página individual, galeria e opcionais.
- `src/features/contact`: modal compartilhado, máscaras e validação.
- `src/features/privacy`: aviso, central de preferências e controle do armazenamento opcional.
- `src/components/layout`: header e footer.
- `src/components/ui`: componentes compartilhados.
- `src/data/vehicles.ts`: cadastro dos oito veículos, preços, características e WhatsApp individual opcional.
- `src/data/site.ts`: dados gerais da marca.
- `src/styles/globals.css`: tokens visuais e estilos globais; cada seção usa seu próprio CSS Module.
- `public`: logo SVG, imagens, logos reais e fontes locais.
- `docs/ASSETS.md`: origem e instruções dos recursos visuais.

## WhatsApp

O contato padrão é +55 (47) 99159-7258. Para substituir, copie `.env.example` para `.env.local` e configure `NEXT_PUBLIC_WHATSAPP_NUMBER` com DDI + DDD + número, somente dígitos. Reinicie o servidor após alterar. Cada veículo também aceita `whatsapp` próprio em `vehicles.ts`, que tem prioridade sobre o número geral.

Sem número configurado, o formulário valida e exibe uma confirmação de apresentação; nada é enviado. Com o número, abre o WhatsApp com nome, telefone e veículo. O primeiro contato solicita somente nome e telefone. CPF, idade e sexo não são solicitados nesse formulário público. Esses formulários não capturam leads no banco; os campos são limpos ao fechar o modal. Separadamente, o painel mantém o cadastro interno de clientes e suas vendas. Favoritos usam somente os identificadores dos carros no localStorage.

## Manutenção do estoque

Com o banco de gestão configurado, o estoque é mantido em `/admin`: cadastro,
fotos, preço e publicação. Os arquivos de demonstração abaixo continuam sendo
usados somente quando não há banco configurado e o modo operacional não foi exigido.

Adicione ou altere um item em `src/data/vehicles.ts`. O slug cria a página individual automaticamente. Coloque a imagem WebP em `public/images/vehicles/` e preencha `image` com o nome sem extensão. Para uma nova montadora, adicione seu logo em `public/brands/{brandId}.png`. O marquee acompanha as marcas do estoque automaticamente.

Fotos recomendadas: 1440 × 1080 ou 1920 × 1440 (4:3). Hero: pelo menos 1920 × 800. Mantenha espaço ao redor dos veículos. A galeria usa uma imagem principal e miniaturas, com ampliação e navegação por toque. Reutiliza o arquivo principal para exibir a foto inteira e detalhes.

## Estado da apresentação

Os oito anúncios estáticos, preços e especificações são dados de demonstração. O painel administrativo com PostgreSQL está implementado para validação local, mas seus serviços de produção ainda precisam ser provisionados. Não há processamento de financiamento conectado. O atendimento via WhatsApp está configurado com o número fornecido pelo responsável: +55 (47) 99159-7258. Não há selos de inspeção, avaliações ou garantias inventadas. A indexação por buscadores está desativada até que os dados reais sejam configurados.

Imagens de demonstração, fontes e logos são servidos localmente. Fotos cadastradas pelo painel são otimizadas no servidor e, na configuração de produção prevista, armazenadas no Vercel Blob. As animações respeitam a preferência de movimento reduzido. O formulário usa dialog nativo, foco controlado, fechamento por Escape e erros de campo acessíveis.

## Painel administrativo e gestão interna

Acesse `/admin`. Login individual, estoque compartilhado, cadastro e publicação de
veículos, múltiplas fotos, compras, vendas parceladas, despesas, devoluções integrais,
pagamentos parciais, relatórios e auditoria. Perfil vendedor acessa estoque e suas
vendas; proprietário e financeiro têm permissões próprias, conferidas no servidor.
Não há integração bancária nem emissão fiscal.

Prisma gerencia esquema, migrações, autenticação, equipe e clientes. O desenvolvimento
usa PostgreSQL 17 no Docker Compose, com volume persistente. Execute no terminal:

```sh
npm run db:up
npm run erp:setup
npm run erp:bootstrap
```

O último comando pede nome, e-mail, perfil, senha e confirmação da senha, com
digitação oculta. O acesso já fica ativado no terminal. Execute para seu
administrador de acessos e, novamente, para o dono. O modo opcional
`npm run erp:bootstrap -- --invite` gera somente um convite.
Funcionários são convidados no painel em **Equipe e permissões**. Seu perfil
`support` não recebe clientes, vendas, faturamento ou financeiro. Liberação de
acesso financeiro por solicitação do administrador exige aprovação do dono.
Na seção **Clientes**, cadastros e histórico ficam vinculados às vendas; alterações
posteriores do cadastro não alteram os dados preservados na negociação.

Consulte [Instalação e operação do ERP](docs/OPERACAO-ERP.md) para configurar
PostgreSQL, armazenamento de fotos, usuários e ambiente da Vercel. Não existe senha
padrão. O painel requer serviços reais e validação de backup antes de operar com
dados da empresa. O documento também lista os fluxos ainda não implementados.


## Temas

As cores dos temas ficam em src/styles/themes.css. O botão fora do header alterna os temas. A preferência só é salva na chave vertice-theme do localStorage quando o visitante permite lembrar tema e favoritos. O padrão é claro. A foto do hero mantém tratamento fotográfico escuro nos dois temas.


## Controles, visita e rodapé

Os seletores personalizados estão em src/components/ui/Select.tsx, com suporte a teclado e estilos para os dois temas. O seletor de tema flutua fora do header, à direita.

Tenho interesse abre o cadastro comercial. Agendar uma visita abre VisitModal.tsx, com nome, telefone, data e horário. Data/horário devem ser futuros; a solicitação segue ao WhatsApp para confirmação da equipe quando houver número configurado. Sem número, apenas uma confirmação de demonstração é exibida. Não há reserva automática de agenda ou armazenamento desses dados.

O footer explora as marcas do estoque e usa /?marca=identificador#estoque para filtrar os veículos. O mapa local em SVG mostra o cartão do endereço por hover, foco ou toque. A URL de rotas fica em src/data/site.ts. O endereço do Shopping Mueller é provisório para a apresentação.

O seletor de tema é um único ícone na margem direita, posicionado no início da página; desaparece naturalmente da tela ao rolar. No footer, a coluna de atalhos segue WhatsApp, Facebook, Instagram e localização. Os perfis sociais podem ser configurados em NEXT_PUBLIC_FACEBOOK_URL e NEXT_PUBLIC_INSTAGRAM_URL; sem configuração, abrem a página inicial de cada rede.


## Privacidade e navegação

A página /privacidade descreve a apresentação e sinaliza os dados empresariais e operacionais pendentes para uso comercial. Links disponíveis no footer e nos dois formulários. O submenu Nosso estoque permite ver todas as marcas ou o estoque completo; A Vértice permanece um link direto, sem indicador de submenu. Navegação conferida por mouse, teclado e celular.

O aviso inicial permite escolher Somente essenciais, Permitir preferências ou Configurar preferências. A central pode ser reaberta pelo botão Gerenciar preferências na página /privacidade, acessível pela entrada única Privacidade e cookies no footer. Tema e favoritos funcionam temporariamente sem permissão; sua persistência depende da escolha opcional. Revogar a permissão remove as chaves vertice-theme e vertice-favorites. O registro necessário vertice-privacy guarda versão, escolha e datas, com validade de 180 dias. Ao alterar as categorias ou finalidades, atualize PRIVACY_VERSION em storage.ts e a verificação inicial de tema em layout.tsx. Não há rastreadores de publicidade ou análise de audiência instalados; futuras integrações precisam respeitar as categorias e o bloqueio antes da autorização.

