# Validação da apresentação

- `npm run build`: concluído, página inicial, 404 e oito páginas individuais geradas.
- `npm audit`: zero vulnerabilidades após atualização de Zod e resolvers.
- Conferência no Chrome da versão de produção, porta 3018.
- Desktop 1920 px: quatro colunas, oito anúncios, sem overflow horizontal.
- Celular 390 × 844: uma coluna, sem overflow horizontal, menu abre e navega.
- Busca por Onix retorna dois veículos; filtro Jeep retorna um Renegade.
- Favorito adicionado e filtro de favoritos mostra um carro.
- Contato a partir do card mostra o veículo e o preço corretos.
- Formulário vazio apresenta mensagens de validação; envio com dados de teste válidos apresenta confirmação de demonstração, sem envio externo.
- Página do Renegade abre a partir do catálogo; abas de opcionais e lightbox funcionam.

WhatsApp real não testado: não há número comercial configurado. Banco de dados e armazenamento de leads não fazem parte desta apresentação.

Temas: troca claro/escuro, persistência após recarregar, formulário e galeria conferidos no Chrome. Celular 390 px sem overflow na página ou no formulário; menu e alternância funcionam. Galeria restaurada para imagem principal e miniaturas.

Refinamentos: build aprovado. Testados os seletores por mouse e teclado; filtro de marca Jeep retorna um veículo; link Fiat no footer retorna dois. Fluxo de visita testado com data futura, horário selecionado e confirmação em modo de apresentação. Sexo usa o seletor personalizado dentro do dialog. Rodapé, cartão de endereço, ícone WhatsApp e alternância de tema conferidos no desktop e em 390 px, sem overflow horizontal. Console sem erros.

Privacidade/submenu: build aprovado incluindo /privacidade; submenu Jeep mostra um veículo e Ver todos retorna oito. Teclado ArrowDown abre e move o foco; Escape fecha. Em 390 px, submenu sem overflow horizontal. Primeiro contato validado com nome e telefone, sem CPF/idade/sexo, e confirmação de demonstração. Página de privacidade e links dos formulários disponíveis.

Revisão mobile ampliada em 13/12/2026: detalhes em docs/MOBILE-QA.md. Corrigidos transbordamentos reais no footer e nas oito páginas de veículos em 320 px, CTA do hero, controles de toque e cartão do mapa. Build e TypeScript aprovados; desktop continua com quatro colunas.

Preferências de privacidade em 13/12/2026: TypeScript e build aprovados. Aviso inicial e central conferidos no Chrome em viewport simulado de 320 × 568 e desktop de 1440 × 900, nos temas claro e escuro. Botões essenciais, configuração, autorização e revogação testados. Após recusa, tema e favorito temporários desaparecem ao recarregar; após autorização, ambos persistem; após revogação, são removidos no próximo carregamento. A escolha continua registrada sem repetir o aviso. O CTA flutuante fica oculto enquanto aviso ou central estão abertos para evitar sobreposição. Não houve teste em aparelho físico nem ativação de rastreadores externos.


Navegação e contato em 13/12/2026: configurado WhatsApp padrão 5547991597258. Os oito CTAs dos cards abriram veículo/preço corretos; atalhos do header, footer e flutuante abriram o formulário compartilhado. Contato geral e visita de teste abriram api.whatsapp.com com phone=5547991597258 e mensagens correspondentes; nenhuma mensagem foi enviada. Página do Renegade preserva contexto em interesse e agendamento. Header fixo verificado em desktop e viewport móvel 390 × 844; fundo ampliado ao rolar, conteúdo limitado a 1440 px. A seção Sobre para em 102 px no desktop e Estoque em aproximadamente 82 px no móvel, abaixo do header. Menu Jeep retorna um veículo. Logo volta a scrollY=0 tanto na home quanto a partir de veículo. Rodapé usa uma entrada Privacidade e cookies, com central de preferências disponível na página da política. TypeScript e build aprovados.

Reforço de consentimento em 13/12/2026: central informa dinamicamente o resultado antes de salvar. A remoção das preferências ocorre ao confirmar a revogação. Validada sincronização entre duas abas: autorização aparece na segunda aba; revogação retorna o controle da primeira a desativado. Persistência de tema e favoritos consulta também a validade atual do registro antes de gravar. Expiração é reavaliada com a página aberta e ao recuperar foco. Teste automatizado node scripts/privacy-storage.test.cjs cobre autorização, recusa, validade, versão incompatível, registros malformados, datas inválidas/futuras, limpeza dos dados opcionais preservando decisão e armazenamento indisponível. TypeScript e build aprovados. Não há categorias de publicidade ou analytics instaladas. O prazo de 180 dias é uma configuração do projeto, não apresentado como exigência legal. Orientação consultada: https://www.gov.br/anpd/pt-br/assuntos/noticias/anpd-emite-recomendacoes-para-adequacao-da-pratica-de-coleta-de-cookies-do-portal-gov.br . A futura operação deve identificar a revenda, canal de privacidade, fornecedores, prazos e práticas reais; futuras tags externas precisam de revisão e bloqueio conforme as finalidades aplicáveis.

Header e calendário em 13/12/2026: expansão com transição de largura e posição de 600 ms, sem troca abrupta de max-width; limiares de rolagem de 48/12 px evitam alternância repetida próxima ao topo. Calendário próprio em src/components/ui/DatePicker.tsx e CSS Module, com cores dos dois temas, datas anteriores desativadas, seleção, navegação mensal, Hoje e Escape. Teclado validado: seta direita move do dia 13 para 14; PageDown preserva dia ao avançar mês; Enter confirma a data. Formulário exige data e horário futuros. Conferido desktop e viewport móvel de 320 × 568 no Chrome: calendário sem transbordamento horizontal, modal com rolagem interna. Mensagem preparada no WhatsApp inclui corretamente 15/12/2026 às 14:00 e destino 5547991597258; nenhuma mensagem foi enviada. TypeScript e build aprovados. Sem teste em aparelho físico.
