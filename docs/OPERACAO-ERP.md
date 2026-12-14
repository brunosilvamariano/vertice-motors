# Gestão Vértice — instalação e operação

## Estado da entrega

Implementação local com PostgreSQL, autenticação Better Auth e fotos otimizadas.
Ainda não é uma instalação operacional em produção. É necessário provisionar os
serviços, criar os usuários reais e validar restauração de backup antes do uso real.
Não há emissão fiscal, conexão bancária, movimentação automática de dinheiro ou 3D.

## Hospedagem

Na Vercel, usar um PostgreSQL gerenciado com URL de conexão apropriada a funções
serverless e um Vercel Blob Store **público**, exclusivo para fotos dos anúncios.
Não salvar arquivos em `public/` durante a execução nem depender do disco da função.
O diretório `.data/photos` funciona somente no desenvolvimento local; em produção,
uploads sem token de armazenamento são recusados.

Uma migração para outro provedor requer suporte a Next.js/Node.js, PostgreSQL,
HTTPS e armazenamento persistente de imagens. Hospedagem compartilhada com banco
MySQL incluso não é substituição direta. O banco PostgreSQL pode ser exportado e
importado; a camada `src/server/photo-storage.ts` concentra a adaptação das fotos.

Referências consultadas:
- https://vercel.com/docs/storage
- https://vercel.com/docs/postgres
- https://vercel.com/docs/vercel-blob
- https://www.hostinger.com/support/which-databases-and-data-tools-are-supported-at-hostinger/
- https://suporte.hostgator.com.br/hc/pt-br/articles/30811116692115
- https://www.locaweb.com.br/politicas/

## Configuração

Usar Node.js 22 e copiar `.env.example` para `.env.local` apenas no ambiente local.
Na Vercel, configurar as variáveis pelo painel do projeto, com escopo de produção
ou de preview conforme o ambiente. Nunca compartilhar banco de produção com previews.

- `DATABASE_URL`: conexão PostgreSQL. TLS conforme a configuração oficial do provedor;
  não desabilitar a verificação de certificados.
- `CATALOG_MODE=database`: impede substituir estoque real por anúncios de demonstração
  se a variável do banco estiver ausente. Com banco configurado, a fonte já é o banco.
- `BETTER_AUTH_URL`: URL exata da aplicação, com HTTPS em produção, sem caminho.
  No ambiente local de validação foi usada `http://127.0.0.1:3000`.
- `BETTER_AUTH_SECRET`: segredo aleatório exclusivo de pelo menos 32 caracteres.
- `BLOB_READ_WRITE_TOKEN`: token do armazenamento de fotos.

Executar a preparação do banco com as credenciais do ambiente desejado:

```sh
npm run erp:setup
```

Isso prepara as tabelas de autenticação e aplica `database/001-erp.sql` em transação.
Não importa nenhum dos anúncios fictícios. Não executar migrações de autenticação
automaticamente em cada requisição ou build. Futuras mudanças de esquema precisam
de migrações versionadas e revisão antes de serem aplicadas a dados reais.

## Usuários

Criar um login por pessoa. Todos compartilham o estoque da mesma revenda; cada
alteração e operação ficam vinculadas ao usuário que as executou. Uma conta
compartilhada não permite identificar qual vendedor realizou a ação.

Provisionamento pelo terminal administrativo, sem cadastro público:

1. Configurar temporariamente `ERP_USER_EMAIL`, `ERP_USER_NAME`,
   `ERP_USER_PASSWORD` (mínimo 12 caracteres) e `ERP_USER_ROLE`.
2. Executar `npm run erp:user`.
3. Remover essas variáveis temporárias e entregar o acesso por canal apropriado.

Se o e-mail já existir, o procedimento troca a senha e encerra as sessões daquele
usuário. O segredo não é exibido pelo script. Recuperação de acesso ainda é feita
por esse procedimento técnico; não há recuperação automática por e-mail configurada.

| Perfil | Acesso |
| --- | --- |
| `owner` | Todas as áreas, fotos, estoque, compras, vendas, financeiro, relatórios e auditoria |
| `sales` | Estoque e fotos compartilhados; cadastro de veículos com aquisição; registro e consulta das próprias vendas. Sem contas, pagamentos ou custos históricos das operações |
| `finance` | Consulta de estoque, operações, contas, pagamentos e relatórios. Não edita anúncios, fotos ou parâmetros administrativos |

O acesso é conferido no servidor em cada requisição; ocultar botões não é a barreira
de segurança. Alterar `erp_members.active=false` revoga o acesso daquele membro em
novas consultas, mesmo que seu cookie de sessão ainda exista. A interface de gestão
de usuários e autenticação em dois fatores são evoluções ainda não implementadas.

## Rotina

1. **Cadastrar veículo**: informações públicas, identificação interna, custo,
   fornecedor, data da compra e vencimento. A aquisição cria uma conta a pagar.
2. **Fotos**: adicionar JPG, PNG ou WebP de até 3 MB e 24 megapixels. O servidor
   valida o conteúdo, remove metadados ao recodificar e limita a foto a 1920 × 1440.
   Até 20 fotos por veículo; escolher a capa ou excluir uma foto. Não enviar
   documentos pessoais, fotos de documentos ou material sigiloso para esse campo.
3. **Publicar**: marcar anúncio publicado e situação disponível. Preparação,
   reservado, vendido e devolvido não aparecem como anúncios disponíveis.
4. **Vender**: informar cliente, preço efetivo, descrição e parcelas. A soma precisa
   coincidir com o total. A venda retira a unidade do catálogo automaticamente.
5. **Financeiro**: registrar cada recebimento ou pagamento após conferência externa.
   Pagamentos parciais são permitidos, sem ultrapassar o saldo. Lançamento incorreto
   pode ser anulado com motivo; permanece no histórico. Havendo uma devolução já
   vinculada, não se altera o pagamento original sem revisão específica do responsável.
6. **Despesas**: vincular ao veículo para compor custo direto ou deixar sem veículo
   para despesas gerais da empresa. O valor gera uma conta a pagar.
7. **Devolução integral**: selecionar a operação original e informar o motivo.
   Cancela as parcelas pendentes e cria uma conta de restituição somente para o
   valor efetivamente pago/recebido e não anulado. O retorno de venda coloca o carro
   em preparação e não republica o anúncio automaticamente.

Não há exclusão de compras ou vendas para esconder histórico. Devoluções parciais,
troca com carro como parte do pagamento, consignação, correção de valores de uma
operação encerrada e clientes estruturados com documentos/anexos não estão
implementados. Não lançar esses casos como compra/venda comum sem o fluxo próprio.

## Quatro vendedores simultâneos

PostgreSQL serializa as operações que disputam o mesmo veículo. Dois usuários
tentando vender a mesma unidade não conseguem confirmar duas vendas. Edições de
cadastro usam revisão: uma versão desatualizada é recusada, evitando sobrescrever
silenciosamente a alteração de outro usuário. Pagamentos bloqueiam a operação e
a parcela antes de conferir o saldo. Solicitações repetidas de vendas, despesas e
pagamentos usam identificador único para evitar duplicação do mesmo envio.

O painel atualiza os dados a cada 30 segundos quando visível e sem formulário
aberto, também ao recuperar foco; oferece botão Atualizar. A decisão sobre uma
operação sempre usa o banco, mesmo que a tela esteja desatualizada. Não há canal
de atualização instantânea por WebSocket.

## Critérios financeiros

- Dinheiro em centavos inteiros. Compra, conta e pagamento são registros diferentes.
- Capital em estoque: aquisição + despesas diretas registradas das unidades que
  ainda não estão vendidas nem devolvidas ao fornecedor.
- Margem: venda − aquisição − despesas diretas da unidade. Exclui vendas integralmente
  devolvidas; não equivale a lucro líquido contábil.
- Despesas gerais: operações sem veículo, filtradas pela data da operação.
- Movimentação de caixa: recebimentos menos pagamentos, pela data registrada de
  pagamento, ignorando lançamentos anulados. Inclui pagamentos históricos de contas
  depois canceladas, pois houve movimentação antes da devolução. Não é saldo bancário.
- Relatórios e indicadores têm critérios explícitos; não substituirão a contabilidade.
- Exportação CSV protege campos que poderiam ser interpretados como fórmulas.

## Backup e início do uso real

Antes de alimentar dados reais:

- Escolher região, limites e retenção dos serviços contratados.
- Ativar backups automatizados do PostgreSQL e proteção/backup das imagens.
- Restaurar uma cópia do banco em ambiente separado e conferir usuários, veículos,
  operações, pagamentos e referências de fotos; validar também recuperação das fotos.
- Criar usuários individuais, conferir os perfis e encerrar os acessos temporários.
- Configurar HTTPS, URL oficial e segredos por ambiente.
- Preencher dados reais da empresa, endereço, privacidade e fornecedores na política.

Os testes locais não comprovam restauração dos serviços de produção. Esses serviços
e suas credenciais ainda não foram fornecidos. A interface de backup agendado,
importação de planilhas e conciliação de dados legados não estão implementadas.

## Validação

```sh
npm run erp:test
npm run erp:test:http
npm run typecheck
npm run build
```

Os testes transacionais criam e removem apenas um esquema temporário no PostgreSQL
local. Os testes HTTP exigem servidor local em execução e criam usuários/veículos
temporários, removendo esses registros ao final. Nunca apontar os testes para produção.
O teste de upload usa armazenamento local de desenvolvimento, sem token de Blob.
