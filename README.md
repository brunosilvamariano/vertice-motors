# Clarideias Digital · plataforma de revendas

Duas aplicações Next.js independentes em um monorepo npm:

- **apps/gestao**: sistema Clarideias, multiempresa, com login individual, equipe, clientes, estoque, compras, vendas, despesas, pagamentos, devoluções e relatórios. Sem emissão fiscal ou integração bancária.
- **apps/site-revenda**: site público, catálogo, páginas de veículos, formulários WhatsApp e privacidade. Identidade própria de cada revenda; Vértice Motors é a apresentação inicial.
- **packages/compartilhado**: contratos públicos e componentes comuns, sem acesso a banco ou módulos privados.

## Desenvolvimento

Requer Node 22.12+ e PostgreSQL. O ambiente local da gestão usa Docker Desktop.

```sh
npm ci
npm run dev
```

Site: http://127.0.0.1:3000 · Gestão: http://127.0.0.1:3001/admin

A configuração fica no .env.local de cada aplicação. Consulte os respectivos arquivos .env.example. Banco, credenciais e fotos ficam na gestão. Comandos individuais: npm run dev:gestao e npm run dev:site.

## Documentação

- [Aplicações independentes e publicação na Vercel](docs/APLICACOES-INDEPENDENTES.md)
- [Revendas, domínios e isolamento de dados](docs/MULTIEMPRESA.md)
- [Instalação e operação do ERP](docs/OPERACAO-ERP.md)

## Validação

```sh
npm run typecheck
npm run test:architecture
npm run test:site
npm run build
```

As verificações operacionais locais continuam disponíveis nos comandos erp:test:*.
Use dois projetos Vercel, com Root Directory apps/gestao e apps/site-revenda. O site consome somente a API pública da gestão. A hospedagem e o banco de produção exigem configuração própria; publicar o código não envia o banco Docker nem as fotos locais.
