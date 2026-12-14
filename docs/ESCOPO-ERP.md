# Painel de gestão — Vértice Motors

Documento de escopo inicial. A implementação e seus limites atuais estão em
`docs/OPERACAO-ERP.md`; esta lista não equivale à conclusão de todas as evoluções.

## Definições confirmadas pelo responsável

- Uso real desde o início, com persistência no servidor e acesso protegido.
- A equipe alimentará os cadastros e movimentações manualmente.
- A primeira versão será planejada para gestão interna; emissão fiscal e conexão
  bancária foram objeto de esclarecimento e não estão autorizadas como integrações.
- Registrar um recebimento manual não movimenta dinheiro nem confirma seu crédito
  no banco. A confirmação será de responsabilidade do operador, com histórico.
- Permitir registrar referência e anexo de documento emitido externamente não
  equivale a emitir ou autorizar uma nota fiscal.

## Situação atual

O modo de apresentação utiliza anúncios estáticos em `src/data/vehicles.ts`.
A área de gestão implementada adiciona autenticação, PostgreSQL, fotos e operações
financeiras internas. Os serviços de produção ainda precisam ser configurados.

## Arquitetura proposta

Manter Next.js e TypeScript. Criar área `/admin`, banco PostgreSQL e armazenamento
de imagens separado do código. Escolher os serviços de autenticação, banco e
arquivos conforme o ambiente de hospedagem e o uso confirmado pelo responsável.

Separar as funcionalidades em autenticação, estoque, compras, vendas, financeiro,
relatórios e auditoria. O catálogo público consulta somente os campos publicados;
custos, documentos, clientes e resultados ficam restritos ao administrativo.
Separar o layout administrativo do header, footer e CTAs do site público.

## Módulos

| Módulo | Escopo inicial |
| --- | --- |
| Visão geral | Disponíveis, reservados, vendidos no período, capital em estoque, vencimentos e alertas |
| Veículos | Cadastro por unidade, marca, modelo, versão, ano, quilometragem, opcionais, preço, publicação e histórico |
| Fotos | Upload, validação de conteúdo e tamanho, capa, ordenação, substituição e exclusão controlada |
| Compras | Fornecedor, veículo, data de aquisição, custo, despesas de entrada, parcelas e pagamentos |
| Vendas | Cliente, veículo, preço efetivo, desconto, comissão, parcelas, recebimentos e situação |
| Devoluções | Motivo, vínculo com venda ou compra original, valores devolvidos e destino do veículo |
| Financeiro | Contas a pagar e receber, despesas por categoria, pagamentos parciais, vencimentos e fluxo de caixa |
| Relatórios | Vendas por período, resultado por veículo, giro, dias em estoque e valores pendentes |
| Administração | Usuários, permissões, parâmetros, trilha de alterações e recuperação de acesso |

## Regras de estoque

- Cada veículo tem identificador próprio; carros do mesmo modelo são unidades diferentes.
- Situações: em preparação, disponível, reservado, vendido e devolvido ao fornecedor.
- Publicação é um controle separado da situação. Um veículo só aparece como disponível
  quando estiver publicado e apto à venda.
- Uma venda confirmada impede a venda simultânea da mesma unidade. A confirmação
  da venda e a mudança de estoque ocorrem na mesma transação.
- Cancelamentos e devoluções preservam o histórico, registrando reversões vinculadas.
- Devolução do cliente não republica o carro automaticamente: passa por preparação.
- Limite mínimo de disponíveis configurável para a loja e, opcionalmente, por marca
  ou categoria. Considerar disponíveis, excluindo reservas e carros em preparação.

## Regras financeiras

- Valores monetários em centavos inteiros ou decimal exato, sem cálculo com ponto flutuante.
- Separar compra, obrigação de pagamento e pagamento realizado.
- Separar venda, parcela a receber e recebimento realizado.
- Aquisição compõe o custo do veículo; não deve ser descontada novamente como
  despesa operacional ao calcular o resultado da venda.
- Resultado por veículo: valor líquido da venda menos aquisição, custos diretos
  e despesas de venda. Apresentar a composição e os valores efetivamente registrados.
- Resultado gerencial do período deve distinguir despesas operacionais, resultado
  das vendas e movimentação de caixa. Não chamar margem por veículo de lucro líquido.
- Devoluções, estornos e descontos posteriores têm vínculo com a operação original.
- Carro recebido na troca gera entrada própria no estoque, ligada à negociação,
  sem tratar seu valor como dinheiro recebido.
- Datas operacionais no fuso America/Sao_Paulo; relatórios com filtros explícitos.

## Acesso e operação

- Dono: administração e visão completa. Vendas: anúncios e operações permitidas.
  Financeiro: lançamentos e relatórios permitidos. Aplicar permissões no servidor.
- Não oferecer cadastro público de administradores nem senha padrão no código.
- Sessões protegidas, recuperação de acesso, proteção contra tentativas repetidas
  e autenticação adicional para o proprietário quando suportada pelo serviço escolhido.
- Registrar usuário, data e ação nas mudanças de preço, estoque e financeiro.
- Validar uploads no servidor, incluindo tipo real, tamanho, quantidade e permissão.
- Prever backup do banco e das imagens, com teste de restauração antes do uso real.
- Dados de demonstração separados dos dados operacionais.

## Entregas sugeridas

1. Acesso protegido, cadastro de veículos, fotos e sincronização com o catálogo público.
2. Compras, reservas, vendas, devoluções e histórico de estoque.
3. Contas a pagar/receber, despesas, recebimentos e relatórios gerenciais.
4. Validação das permissões, concorrência de vendas, cálculos, restauração de backup
   e experiência em celular antes de iniciar operação real.

## Definições pendentes

- Confirmar eventual inclusão futura de emissão fiscal e integração bancária,
  que exigem escopo e fornecedores próprios.
- Hospedagem e serviços de banco, autenticação e armazenamento, com custos explícitos.
- Regras de parcelamento, consignação, troca e permissões da equipe.

## Referências técnicas

- https://nextjs.org/docs/app/guides/authentication
- https://nextjs.org/docs/app/guides/data-security
- https://www.postgresql.org/docs/current/sql-begin.html
