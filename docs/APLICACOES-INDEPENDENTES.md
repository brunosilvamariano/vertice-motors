# Aplicações independentes · Clarideias Digital

## Estrutura

| Pasta | Responsabilidade | Desenvolvimento |
| --- | --- | --- |
| `apps/gestao` | Clarideias: login, revendas, usuários, clientes, estoque, financeiro, API e fotos | http://127.0.0.1:3001/admin |
| `apps/site-revenda` | Site público da revenda, catálogo, páginas dos veículos, formulários e privacidade | http://127.0.0.1:3000 |
| `packages/compartilhado` | Contratos públicos, máscara de telefone e seletor acessível | Sem servidor próprio |

Cada aplicação possui `package.json`, configurações Next/TypeScript, layout, arquivos
públicos e variáveis de ambiente próprios. O repositório e o lockfile são compartilhados
por npm workspaces. Não há importação do código privado da gestão pelo site.

## Executar no computador

Na raiz do repositório, com Node 22.12+:

```sh
npm ci
npm run dev
```

Esse comando inicia as duas aplicações. Também é possível usar dois terminais:

```sh
npm run dev:gestao
npm run dev:site
```

Em uma instalação nova, copie o `.env.example` de cada aplicação para seu respectivo
`.env.local`. O banco local usa `npm run db:up`, seguido de `npm run erp:setup`.
Crie os primeiros acessos com `npm run erp:bootstrap` na raiz; os dados são pedidos
no terminal. Esses comandos delegam à pasta da gestão automaticamente.

Nesta instalação existente, as credenciais locais foram movidas para `apps/gestao`,
o endereço local de autenticação passou a usar a porta 3001 e as fotos foram movidas
para `apps/gestao/.data`. O volume Docker `vertice-erp-dev-data` e as migrações
permaneceram os mesmos. Não execute reset do banco para concluir esta separação.

## Como o site recebe o estoque

O servidor do site consulta `GESTAO_API_URL/api/public/site?hostname=dominio`.
A gestão resolve a revenda pelo domínio cadastrado e entrega somente a identidade
pública e veículos disponíveis, publicados e com foto. A venda retira o anúncio
da próxima consulta. A resposta não inclui clientes, custos, compras ou faturamento.
As fotos públicas usam a URL absoluta da gestão e conferem publicação e revenda.
Não há encaminhamento dos cookies do visitante para a API pública.

`SITE_COMPANY_SLUG` pode fixar uma revenda para um projeto dedicado ou um preview.
Sem essa opção, domínios desconhecidos retornam 404. O identificador de um catálogo
público não concede acesso a dados privados. O contexto operacional continua vindo
do usuário autenticado e das políticas RLS no PostgreSQL.

`CATALOG_MODE=database` exige a integração. Indisponibilidade da API apresenta erro,
sem substituir os anúncios por exemplos. `CATALOG_MODE=demo` permite apresentar o
site sozinho com os arquivos locais, sem banco ou gestão. `/admin` e seus subcaminhos
no site redirecionam para o endereço configurado da gestão, sem hospedar login nele.

## GitHub e Vercel

Use **um repositório e dois projetos Vercel**, conectados ao mesmo repositório:

| Configuração | Projeto gestão | Projeto site |
| --- | --- | --- |
| Root Directory | `apps/gestao` | `apps/site-revenda` |
| Framework | Next.js | Next.js |
| Build Command | `npm run build` | `npm run build` |
| Output Directory | Padrão Next.js | Padrão Next.js |
| Include source files outside Root Directory | Ativado | Ativado |

Use instalação npm com o lockfile da raiz. Os workspaces são resolvidos pelo npm.
O pacote compartilhado é compilado por cada aplicação. Root Directory é configuração
do projeto na Vercel, não uma propriedade de `vercel.json`.

Variáveis **somente na gestão**:

- `DATABASE_URL` e, se necessário, `DIRECT_DATABASE_URL`: PostgreSQL de produção.
- `BETTER_AUTH_URL`: origem HTTPS oficial da gestão, por exemplo `https://gestao.seudominio.com.br`.
- `BETTER_AUTH_SECRET`: segredo privado e estável; não o substitua em uma migração.
- `BLOB_READ_WRITE_TOKEN`: armazenamento privado e persistente de fotos em produção.

Variáveis **somente no site**:

- `GESTAO_API_URL`: a mesma origem HTTPS oficial da gestão.
- `CATALOG_MODE=database`.
- `SITE_COMPANY_SLUG`: identificador da revenda, caso o projeto seja dedicado a ela;
  ou deixe vazio e cadastre todos os domínios de produção usados no painel.

Configure primeiro a gestão, depois o site. Um projeto de gestão atende várias
revendas; cada site pode ter projeto, domínio e alterações visuais independentes.
Não vincule o domínio público da revenda ao projeto de gestão.

O Git guarda o código. Banco, senhas, fotos enviadas e `.env.local` não são enviados
ao repositório. Vercel não acessa o PostgreSQL Docker do computador: para publicar os
dados atuais, faça backup e restauração em PostgreSQL acessível pela hospedagem,
preservando IDs, contas, segredo de autenticação e arquivos de fotos. Antes da troca
de domínio, prepare as fotos locais em armazenamento persistente e confirme todas
as referências. O script de separação não faz uma migração de infraestrutura.

Configure ambientes Preview e Production separadamente. Previews de gestão não
devem apontar por descuido para o banco operacional. Não faça deploy automático
de alterações de estrutura no projeto antigo antes de ajustar sua Root Directory.
Depois da configuração e validação dos dois projetos, faça a troca para a versão nova.

## Validação

```sh
npm run typecheck
npm run test:architecture
npm run test:site
npm run build:gestao
npm run build:site
```

Com as duas aplicações locais iniciadas, execute `npm run erp:test:companies`,
`npm run erp:test:http`, `npm run erp:test:security` e `npm run erp:test:team`.
Os testes operacionais usam registros sintéticos e não devem ser executados em
produção. Os testes `erp:test` e `erp:test:install` criam bancos temporários locais.
