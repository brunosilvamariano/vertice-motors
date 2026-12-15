# Clarideias Digital · gestão de revendas

> Estrutura atual: [aplicações independentes](APLICACOES-INDEPENDENTES.md).
> Comandos são executados na raiz; configurações do ERP ficam em apps/gestao.

O painel usa a marca Clarideias Digital. Cada revenda possui uma identidade pública
separada, catálogo, contatos e dados operacionais. A instalação existente foi vinculada
à empresa Vértice Motors, sem importar registros para novas revendas e sem alterar
senhas, configurações de 2FA ou o histórico comercial existente.

## Fluxo para uma nova revenda

1. Entrar como administrador de acessos e abrir **Revendas**.
2. Cadastrar nome, identificador permanente, WhatsApp com 55 + DDD + número, contatos,
   logo, cores de destaque por tema e domínios do site. As cores dos textos sobre os
   destaques são escolhidas automaticamente para contraste.
3. Preparar o dono no terminal com `npm run erp:bootstrap`: perfil 2, revenda correta,
   e-mail e senha digitada de forma oculta. `ERP_COMPANY_ID` pode informar a escolha
   previamente. O modo `--invite` continua disponível para ativação pelo titular.
4. O dono configura seu autenticador e convida vendedor/financeiro pelo painel.
5. Funcionários e proprietário trabalham somente na revenda vinculada ao login.
   Nesta versão cada conta operacional pertence a uma revenda; um dono com empresas
   diferentes precisa de contas/e-mails distintos. O suporte tem escopo global técnico,
   sem consulta a clientes, estoque interno ou financeiro de nenhuma revenda.

O administrador cria a empresa; não recebe pelo painel uma senha ou link de acesso
do proprietário. O provisionamento inicial permanece no terminal, conforme o fluxo
adotado no projeto. Não há envio automático de e-mails nem cadastro público.

## Sites e domínios

A tabela de domínios resolve a revenda pelo `Host`. Domínios desconhecidos não recebem
o catálogo de outra empresa. O domínio de gestão, definido em `BETTER_AUTH_URL`, é
o endereço canônico de autenticação. A área `/admin` em domínios diferentes redireciona
para esse endereço; formulários administrativos mantêm validação de origem.

Os hosts locais e o host existente da Vértice são preservados na migração. Vincular
um domínio no painel **não configura DNS nem o provedor**. Adicione o domínio no
projeto de hospedagem e configure o DNS/HTTPS conforme o provedor antes de divulgar.
`siteUrl` identifica o endereço público para o botão “Ver site” do dono.

O site integrado recebe nome, logo, destaques claro/escuro, contatos, endereço e
catálogo da revenda resolvida. O modelo visual e o conteúdo editorial são compartilhados;
não há editor visual de páginas nesta entrega. Revise os textos legais, dados empresariais,
fotos e a localização de cada cliente antes do uso comercial. O mapa decorativo não
faz geocodificação de novos endereços.

## Integração com sites externos

`GET /api/public/dealerships/{identificador}/vehicles`

Retorna `company` com informações públicas e `vehicles` com os anúncios disponíveis,
publicados e com foto. Os endereços das fotos são absolutos e usam a rota pública da
mesma revenda. É uma API de leitura anônima, com CORS sem credenciais; nenhum segredo
precisa ser colocado no navegador de um site externo. Não entrega cadastros de clientes,
placa interna, chassi, custo de aquisição, compras, pagamentos ou dados financeiros.

```js
const response = await fetch(
  `${enderecoDaGestao}/api/public/dealerships/${identificador}/vehicles`
);
if (!response.ok) throw new Error('Catálogo temporariamente indisponível');
const { company, vehicles } = await response.json();
```

`GET /api/public/dealerships/{identificador}/media/{id}`

Somente imagens de veículos publicados/disponíveis daquela empresa. Uma foto de outra
revenda ou de veículo indisponível recebe 404. A API não aceita escrita nem usa cookies
administrativos. O site externo precisa implementar a exibição dos dados; um site já
existente de outra agência não se conecta automaticamente apenas pelo cadastro.

A integração atual usa consulta ao catálogo, sem cache compartilhado de dados privados.
Registrar uma venda remove o anúncio do catálogo da empresa correspondente. Sites
externos que adicionem cache próprio devem definir uma política de atualização.

## Limite de isolamento no banco

- `company_id` obrigatório em clientes, veículos, operações, contas, pagamentos, fotos
  e configurações. Placa, chassi, CPF/CNPJ e slug são exclusivos dentro da revenda.
- Chaves estrangeiras compostas impedem relacionar veículo, cliente, operação, conta
  ou foto com empresa diferente, mesmo em uma escrita incorreta.
- `clarideias_tenant` é NOLOGIN, sem SUPERUSER/BYPASSRLS. Transações privadas resolvem
  empresa pelo usuário ativo no servidor, aplicam contexto local e assumem esse papel.
  Políticas RLS forçadas filtram leituras e escritas; sem contexto, não há dados privados.
- `clarideias_catalog` só lê anúncios disponíveis/publicados e suas fotos. Não tem
  permissão para consultar clientes ou financeiro.
- `clarideias_platform` só acessa auditoria técnica e metadados limitados de identificação.
  Proprietários recebem equipe e convites filtrados pela própria empresa no servidor.
- Contexto é local à transação e removido ao finalizar/abortar, inclusive em conexões
  reutilizadas. IDs, filtros ou cabeçalhos enviados pelo navegador não autorizam trocar
  de empresa. Nenhum usuário operacional pode escolher livremente outro `company_id`.

Os helpers ficam em `apps/gestao/src/features/companies/scope.ts`. Toda nova consulta operacional
deve usar esses helpers e preservar RLS, chaves compostas e testes de referência cruzada.
Prisma inclui campos e unicidades; as políticas e restrições SQL adicionais estão nas
migrações e não podem ser removidas por uma geração automática de migração.

## Instalação e produção

Executar `npm run erp:setup` antes de subir esta versão em outra instalação; são cinco
migrações. O responsável por migrações precisa poder criar os três papéis NOLOGIN e
concedê-los à conexão de execução. Se migração e execução usam usuários distintos,
conceder os papéis ao usuário da aplicação explicitamente. Não remover RLS para
contornar permissões do provedor. Produção deve usar usuário PostgreSQL sem SUPERUSER
nem BYPASSRLS; não usar a credencial administrativa do provedor na aplicação.

As credenciais de infraestrutura continuam capazes de administrar o banco. O perfil
de suporte limita o aplicativo e não transforma uma credencial root em acesso restrito.
Separar e proteger credenciais de migração, execução, backup e ambientes de preview.

Novas fotos usam `companies/{empresa}/vehicles/{foto}.webp`, com Blob **privado** em
produção e leitura autorizada pelo servidor. Configure token de store privado. A leitura
do formato local antigo e de URLs públicas legadas continua disponível para preservar
anúncios existentes; objetos já publicados em um store público precisam ser copiados
e substituídos por armazenamento privado antes de depender de revogação de acesso.
Não armazene documentos pessoais no campo de fotos do anúncio.

Backups compartilhados contêm dados de várias empresas: restaure primeiro em ambiente
isolado. Uma restauração por revenda precisa selecionar dados e vínculos daquela empresa;
não substituir o banco compartilhado para restaurar somente um cliente. Esta entrega
não automatiza recuperação por revenda, cobrança, emissão fiscal, banco ou provisionamento DNS.

## Validação

`npm run erp:test:companies` cria duas empresas locais fictícias, testa RLS efetivo,
consultas sem filtro/contexto, referências cruzadas, identidade por domínio, mídia,
unicidade por empresa, catálogo, venda e suspensão, e remove os registros ao terminar.
Os testes locais não substituem pentest independente, teste de carga, configuração
de produção, backup/restauração nem integração efetiva com um site externo de cliente.
