# Validação local do painel de gestão

Ambiente: Node.js 22.22.2, Next.js 16.5.1, PostgreSQL 17 em Docker isolado na
porta local 55439. Nenhuma credencial ou serviço de produção foi utilizado.

## Automação

- 22 verificações transacionais passaram: valores em centavos, criação de compra
  e conta, publicação sem foto recusada, revisão de cadastro, soma de parcelas,
  duas vendas simultâneas da mesma unidade, dois pagamentos concorrentes acima do
  saldo, correção de pagamento, devolução integral, cancelamento de pendências,
  restituição, envio duplicado, capital em estoque, caixa e proteção do CSV.
- 30 verificações HTTP passaram: login, quatro sessões válidas da mesma conta,
  autorização por perfil, origem externa recusada, cadastro público bloqueado,
  upload local, foto não publicada protegida, publicação no site, exclusão dos
  dados internos do catálogo público, venda pelo vendedor, retirada do catálogo
  após venda e encerramento de sessão.
- Testes existentes de mensagens WhatsApp e preferências de privacidade passaram.
- Compilação de produção e TypeScript passaram.
- A dependência transitiva vulnerável de validação foi atualizada por override;
  a instalação resultante não reportou vulnerabilidades no npm audit.

Os testes de banco usam esquema descartável. Os testes HTTP removem seus usuários,
veículos e arquivos temporários. Há um cadastro de validação visual separado no
banco local; não corresponde a um veículo real e não deve ser migrado para produção.

## Interface

Chrome desktop e viewports de 390 × 844 e 320 × 740:

- Login, cadastro completo, upload de WebP, escolha de publicação e conta da compra
  foram exercitados pelo navegador.
- Estoque e financeiro usam cartões no celular, com ações disponíveis sem rolagem
  horizontal da página. Tabelas analíticas podem rolar dentro do próprio quadro.
- Formulário com dialog nativo, fechamento acessível e foco restaurado.
- Sem transbordamento horizontal da página nas larguras conferidas.
- Campos com fonte de 16 px no mobile. Não houve teste em aparelho iOS físico.

## Separação de acessos e segurança

- 72 verificações HTTP de equipe/clientes: proprietário recebe somente funcionários,
  conta técnica omitida, bloqueio/reativação exclusivo do suporte (inclusive do dono),
  sessão revogada e nova entrada de conta bloqueada recusada. Suporte continua sem
  dados comerciais ou financeiros e não recebe links de ativação de funcionários.
- 47 verificações de segurança com conta fictícia local: ativação TOTP confirmada por
  código, senha insuficiente quando 2FA está ativa, entrada só após o segundo fator,
  código de recuperação de uso único, chaves cifradas, auditoria sem sessão provisória,
  rejeição por origem e limite de tentativas exercitado até HTTP 429.
- Migração aditiva: campo de 2FA, tabela de segredos cifrados e índice de auditoria.
  Nenhuma senha ou configuração de 2FA de usuário real foi alterada nos testes.
- Cabeçalhos de iframe, referrer e indexação administrativa conferidos via HTTP.
- Compilação de produção e TypeScript passaram. Mais 31 verificações de regressão
  HTTP passaram com autenticação, permissões, upload, publicação e venda. Instalação
  das três migrações validada em banco vazio temporário. `npm audit --omit=dev`
  não apontou vulnerabilidades conhecidas no momento da conferência.
- Tela do proprietário sem conta técnica na equipe e segurança individual conferidas
  no Chrome desktop e viewport 390 × 844, sem transbordamento horizontal. 2FA de
  usuários reais não foi iniciada nem desativada pela validação.

## Limites desta validação

### Evolução: Clarideias e múltiplas revendas

- 59 verificações com duas revendas fictícias: RLS efetivo, consulta sem filtro e sem
  contexto, chaves estrangeiras entre empresas, bloqueio de IDs cruzados, placa/CPF/slug
  por empresa, convites, fotos privadas, domínios, catálogo público, venda e suspensão.
- 72 verificações de equipe/clientes, 47 de segurança e 31 de regressão HTTP passaram
  com vínculo à revenda. Os 22 testes transacionais passaram em banco temporário com
  as migrações atuais. Bootstrap de dono e suporte validado com escolha da revenda.
- Cinco migrações aplicadas em banco vazio temporário, com papéis NOLOGIN, RLS forçado,
  restrições compostas e preservação dos registros existentes no banco local.
- Nenhuma senha ou proteção 2FA real foi alterada. Empresas e registros de teste foram
  removidos. A validação de domínio usa HTTP com Host explícito; DNS real não foi alterado.
- Compilação de produção e TypeScript passaram. A marca Clarideias e o painel do dono
  foram conferidos em desktop e 390 × 844, com o site mantendo a marca Vértice. A tela
  de cadastro central foi validada por compilação e API; não houve troca da sessão do
  proprietário já aberta no navegador para testar outro perfil pela interface.
- Não houve configuração de DNS, domínio de cliente real, store privado real, recuperação
  por empresa, teste de carga ou pentest independente. Ver `MULTIEMPRESA.md` para produção.

### Evolução: Prisma, equipe e clientes

- PostgreSQL passou a ser gerenciado pelo Docker Compose, preservando o volume local.
- Baseline e migração incremental do Prisma aplicados sem apagar registros existentes.
- Instalação das duas migrações testada também em um banco vazio temporário, incluindo
  CHECKs, índices parciais, índices de identificação e parâmetros iniciais.
- 22 verificações transacionais anteriores continuaram passando com clientes vinculados.
- 31 verificações HTTP passaram com autenticação via adaptador Prisma, inclusive o
  encerramento correto e a remoção dos clientes/usuários temporários dos testes.
- 62 verificações de equipe/clientes passaram: suporte sem dados financeiros, promoção
  bloqueada, aprovação financeira pelo dono, convite com hash e uso único, consumo
  concorrente, expiração, renovação, revogação e encerramento de sessões.
- Snapshot de nome/telefone da venda preservado após alteração do cadastro do cliente.
- Comando de terminal testado para `owner` e `support`, sem senha padrão e com renovação
  invalidando o link antigo. Contas iniciais só ficam ativas após o titular definir a senha.
- Fluxo padrão atualizado para pedir senha e confirmação no terminal. Entrada com
  asteriscos exercitada em PTY com usuário temporário; hash da senha verificado e
  usuário de teste removido. Ativação de cadastro pendente revoga links anteriores.
- Testes confirmam que o fluxo inicial não redefine senha nem promove contas existentes.
- Equipe e formulário de cliente revisados no Chrome desktop e viewport 390 × 844,
  sem transbordamento horizontal da página ou do dialog. Não houve teste em iOS físico.
- Dados e contas definitivos do usuário/dono não foram inventados: devem ser informados
  pelo terminal no comando `npm run erp:bootstrap`.

Não houve teste de carga, auditoria independente de segurança, teste de e-mail de
recuperação (não configurado), upload em Vercel Blob real ou restauração dos futuros
serviços de produção. O acesso local não substitui o provisionamento e a validação
operacional descritos em `OPERACAO-ERP.md`.
