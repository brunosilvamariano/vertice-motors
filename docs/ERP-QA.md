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

## Limites desta validação

Não houve teste de carga, auditoria independente de segurança, teste de e-mail de
recuperação (não configurado), upload em Vercel Blob real ou restauração dos futuros
serviços de produção. O acesso local não substitui o provisionamento e a validação
operacional descritos em `OPERACAO-ERP.md`.
