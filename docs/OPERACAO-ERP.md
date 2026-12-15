# Gestão Vértice — instalação e operação

## Situação

Painel local com Prisma 7, PostgreSQL 17 em Docker Compose, Better Auth, equipe,
clientes, estoque e financeiro interno. Não há emissão fiscal nem integração bancária.
Cada instalação atende uma revenda; não é uma plataforma com várias lojas no mesmo banco.
Os serviços e usuários de produção ainda precisam ser configurados.

## Configuração local pelo terminal

Requer Node.js 22.12 ou superior e Docker Desktop iniciado.

```sh
npm install
npm run db:up
npm run erp:setup
npm run dev
```

`db:up` prepara o PostgreSQL na porta 55439, com acesso somente local. Em uma instalação
nova, cria segredos aleatórios em `.env.local` e `.erp-postgres.env`, ambos ignorados
pelo Git. Não sobrescreve configurações existentes. O volume persistente é
`vertice-erp-dev-data`; parar/recriar o contêiner não apaga o volume.
Nunca executar `docker compose down --volumes` para manutenção de rotina.

A configuração inicial usa http://127.0.0.1:3000. Caso altere a porta ou o domínio,
ajuste BETTER_AUTH_URL para corresponder exatamente ao endereço utilizado.

## Criar seu acesso e o do dono

Execute uma vez para cada pessoa:

```sh
npm run erp:bootstrap
```

O terminal pede nome, e-mail e perfil:
- 1: **administrador de acessos** — seu perfil para administrar a equipe.
- 2: **proprietário** — perfil do dono, com acesso à operação completa.

Depois pede senha e confirmação, com digitação oculta por asteriscos. Use de 12 a
128 caracteres. O acesso é criado e ativado ali; entre no painel com e-mail e senha.
O banco guarda somente o hash. Não há senha padrão nem senha no código.
Um cadastro que estava aguardando ativação pode ser concluído por esse comando,
informando o mesmo e-mail e perfil; seus links pendentes serão revogados.
Contas já ativadas não são alteradas nem têm sua senha substituída pelo comando inicial.

Opcionalmente, `npm run erp:bootstrap -- --invite` gera um link para o titular
definir a senha no navegador. Esse modo continua disponível para instalação remota.
O link é de uso único, válido por 48 horas. O banco guarda o hash do token e o link
usa fragmento para não integrar os endereços enviados nos acessos HTTP. Compartilhar
o convite não comprova titularidade do e-mail; entregue-o ao destinatário correto.
Para renovar convite inicial não utilizado, repita o modo --invite com o mesmo
e-mail e perfil. Não é necessário editar tabelas nem colocar senhas no código.
O comando legado `erp:user` permanece como procedimento técnico de recuperação,
com variáveis temporárias e revogação das sessões anteriores; não é o fluxo normal.

## Equipe e permissões

No menu **Equipe e permissões**, dono e administrador de acessos podem cadastrar
nome, e-mail e perfil do funcionário. Não há cadastro público.

| Perfil | Permissões |
| --- | --- |
| Administrador de acessos (`support`) | Equipe, convites e desativação de funcionários. Sem clientes, estoque interno, vendas, contas, recebimentos, auditoria financeira ou faturamento |
| Proprietário (`owner`) | Operação completa, clientes, anúncios, estoque, financeiro, relatórios, auditoria e aprovação de acessos financeiros |
| Vendedor (`sales`) | Estoque e fotos, cadastro de veículos com aquisição, seus clientes e suas próprias vendas. Sem financeiro consolidado ou pagamentos |
| Financeiro (`finance`) | Clientes, consulta de estoque, compras, vendas, devoluções, contas, pagamentos e relatórios. Sem edição de anúncios, fotos ou equipe |

- Cada funcionário define sua própria senha pelo link do convite. Não há envio
  automático de e-mail: o responsável copia e entrega o link por canal apropriado.
- O administrador pode convidar vendedores. Solicitações para financeiro ficam
  pendentes; somente o dono aprova e recebe o link financeiro.
- O administrador não altera perfis, não reativa financeiro e não renova seu link.
  Pode desativar o acesso financeiro, mas não concedê-lo novamente.
- Contas de dono e administrador de acessos não podem ser criadas nem rebaixadas
  pelo painel. O administrador não pode se promover nem criar convite para seu e-mail.
- Desativar ou alterar perfil encerra as sessões do funcionário.
- Convites podem ser revogados; gerar um novo link invalida o anterior.
- Restrições são verificadas no servidor, e os dados restritos não são enviados
  ao navegador do administrador de acessos. Ocultar um botão não é a proteção.

**Limite técnico:** alguém que detém credenciais completas do banco/servidor pode
consultar ou alterar os dados fora do painel. Para uma separação efetiva na operação
real, a revenda deve controlar a infraestrutura e restringir esse acesso técnico.
O perfil support restringe o aplicativo, não retira privilégios de quem administra o banco.

## Clientes e histórico

Na seção **Clientes**, cadastrar nome/razão social, tipo de pessoa e telefone.
E-mail, CPF/CNPJ, endereço e observações são opcionais. Preencher conforme a necessidade
da negociação; não há consulta automática à Receita Federal ou serviços de CEP.
A validação de documentos verifica formato e dígitos, não a identidade nem a situação fiscal.
CNPJ numérico e alfanumérico são aceitos. Referência técnica:
https://www.gov.br/receitafederal/pt-br/centrais-de-conteudo/publicacoes/documentos-tecnicos/cnpj

Vendas novas exigem um cliente cadastrado. O nome da negociação vem do cadastro,
e não de texto livre enviado pelo navegador. Uma cópia dos dados do cliente é
preservada na venda: alterar o endereço/telefone posteriormente não modifica a negociação.
A tela do cliente apresenta o histórico de veículos e devoluções vinculados.
Vendas antigas sem cadastro estruturado não são associadas por aproximação de nome.

Vendedores veem os clientes que cadastraram ou atenderam em suas vendas. Dono e
financeiro veem todos. O administrador de acessos não recebe esses dados.
Arquivar um cliente preserva o histórico e impede novas vendas para ele.

## Rotina de estoque e financeiro

1. Cadastrar a aquisição do veículo, custo, fornecedor, data e vencimento.
   A compra gera uma conta a pagar. Placa/chassi e observações internas não aparecem no site.
2. Adicionar fotos JPG/PNG/WebP de até 3 MB e 24 megapixels; até 20 por veículo.
   O servidor valida e recodifica para WebP, limitando a 1920 × 1440 e removendo metadados.
3. Selecionar capa, marcar disponível e publicar. Veículos sem foto não são publicados.
4. Vender selecionando o cliente, veículo, preço efetivo e parcelas. A soma deve
   corresponder ao total. O veículo deixa de aparecer como disponível no catálogo.
5. Registrar recebimentos/pagamentos após conferência externa. Admite pagamentos
   parciais sem ultrapassar o saldo. Não movimenta dinheiro nem confirma crédito bancário.
6. Vincular despesas ao veículo para compor custo direto ou lançar sem veículo para
   despesas gerais. As despesas geram contas a pagar.
7. Devolução integral preserva o original, cancela pendências e cria restituição
   somente para o valor efetivamente pago/recebido e não anulado. O carro devolvido
   pelo cliente volta para preparação, sem republicação automática.

Lançamentos de pagamento incorretos podem ser anulados com motivo e permanecem no
histórico. Havendo devolução vinculada, a correção exige conferência específica.
Devoluções parciais, consignação, troca com carro como pagamento, anexos privados de
documentos e correção de valores de operações encerradas ainda não possuem fluxo próprio.
Não registrar esses casos como operação comum para forçar o sistema.

## Trabalho simultâneo

Cada pessoa deve usar seu login. Todos compartilham a mesma base de estoque.
Transações e bloqueios impedem duas vendas da mesma unidade e pagamentos acima do saldo.
Edições de veículos e clientes usam revisão para recusar alterações desatualizadas.
Cadastros e lançamentos usam identificadores únicos para evitar duplicar o mesmo envio.

O painel consulta os dados a cada 30 segundos quando visível e sem formulário aberto,
além de atualizar ao recuperar foco e pelo botão Atualizar. A decisão final de qualquer
operação é feita com os dados do servidor; não depende do que ficou exibido na tela.

## Financeiro

Dinheiro é tratado em centavos. Compra, conta e pagamento são entidades diferentes.
Margem por veículo é venda menos aquisição e despesas diretas. Não equivale a lucro
líquido contábil. Caixa usa datas dos pagamentos registrados, desconsidera anulados e
não representa saldo bancário. Critérios são exibidos nos relatórios.
Relatórios/exportações financeiras permanecem restritos. CSV protege campos que
poderiam ser interpretados como fórmulas.

## Prisma, Docker e hospedagem real

**Prisma permanece no sistema em produção.** Ele descreve a estrutura e acessa o
banco; não é um banco de dados nem substitui o armazenamento. As migrações ficam
em `prisma/migrations`; executar `npm run erp:setup` aplica as migrações pendentes.
Não usar `prisma migrate reset` ou `db push --accept-data-loss` em dados reais.
O histórico SQL anterior está preservado no baseline, incluindo CHECKs e índices
parciais/de expressão. Consultas transacionais anteriores permanecem parametrizadas
na camada de serviços; Prisma gerencia autenticação, equipe, clientes e migrações.

O banco local existente deste projeto já teve o baseline reconhecido, sem recriação.
Ao atualizar outra instalação da versão SQL anterior, conferir previamente o esquema
e registrar `202612130001_baseline` como aplicado somente após essa conferência.
Não marcar migrações como aplicadas em um banco desconhecido ou vazio.

**Docker pode ser somente local.** Em produção é possível usar um PostgreSQL gerenciado
sem Docker ou hospedar a aplicação e o PostgreSQL em um VPS, com ou sem contêineres.
Um plano com MySQL incluso não substitui diretamente o PostgreSQL desta aplicação.

Na Vercel: PostgreSQL externo compatível, conexão apropriada a funções serverless e
armazenamento de fotos. A configuração atual de fotos de produção usa Vercel Blob
público, exclusivo para imagens dos anúncios. Não enviar documentos pessoais nesse campo.

Na Locaweb: confirmar **o plano específico** para executar Next.js/Node.js, acesso
compatível ao PostgreSQL, HTTPS e persistência de imagens. A política da hospedagem
compartilhada restringe o uso do banco por aplicações externas ao plano. Não presumir
que Vercel + banco incluso na hospedagem compartilhada funcionará ou será permitido.
Referência: https://www.locaweb.com.br/politicas/

As fotos não são gravadas como arquivos binários no banco. O banco guarda referências;
`src/server/photo-storage.ts` concentra a implementação de armazenamento. No desenvolvimento,
usa `.data/photos`; em produção, exige BLOB_READ_WRITE_TOKEN. Migrar para outro
armazenamento exige adaptar essa camada e copiar as imagens, preservando referências.

## Variáveis e produção

- DATABASE_URL: conexão PostgreSQL para execução.
- DIRECT_DATABASE_URL: conexão direta para migrações, se o provedor a exigir.
- CATALOG_MODE=database: falha sem banco em vez de mostrar anúncios fictícios.
- BETTER_AUTH_URL: endereço exato, com HTTPS em produção.
- BETTER_AUTH_SECRET: segredo aleatório exclusivo com pelo menos 32 caracteres.
- BLOB_READ_WRITE_TOKEN: token privado do armazenamento de fotos.

Gerar Prisma Client faz parte de postinstall e build. Credenciais não usam prefixo
NEXT_PUBLIC_. Separar banco/segredos de produção dos ambientes de preview.
Antes do uso real: criar usuários definitivos, retirar acessos de teste, configurar
serviços, atualizar dados empresariais/privacidade, definir retenção, ativar backups
e testar restauração do banco e das fotos em ambiente separado.
Os testes locais não equivalem a restauração dos serviços de produção.
