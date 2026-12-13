# Revisão mobile — 13/12/2026

Validação em Chrome, com dimensões de viewport simuladas. Não equivale a teste em aparelhos físicos ou Safari/iOS.

## Formatos verificados

| Dimensões | Resultado |
|---|---|
| 320 × 568 | Inicial, oito veículos, privacidade, contato, visita e mapa sem rolagem horizontal |
| 360 × 800 | Inicial e página do Polo sem rolagem horizontal |
| 390 × 844 | Menu de marcas, filtros, mapa e tema escuro conferidos |
| 430 × 932 | Inicial e página do Polo sem rolagem horizontal |
| 768 × 1024 | Duas colunas de estoque, página do Polo sem transbordamento |
| 844 × 390 | Orientação horizontal, inicial e página do Polo sem transbordamento |
| 1920 × 1080 | Regressão desktop: quatro colunas e sem transbordamento |

As medidas usam `scrollWidth - clientWidth` do documento, descontando a barra de rolagem vertical. Após as correções, resultado zero nos casos acima.

## Problemas encontrados e corrigidos

- Largura mínima implícita no grid do footer alargava a página em telas pequenas. Colunas agora permitem encolhimento; marcas ficam em uma coluna até 360 px.
- CTA do hero podia ultrapassar sua área e ficar parcialmente oculto. Agora respeita a largura disponível, com espaçamento e tipografia proporcionais.
- Células da ficha técnica exigiam largura maior em veículos automáticos. Em telas pequenas, os ícones e dados são organizados verticalmente em duas colunas com largura mínima zero.
- Áreas de toque pequenas no menu, favoritos, filtros e fechamento de janelas foram ampliadas.
- Campos do agendamento usam fonte de 16 px para evitar o comportamento comum de zoom automático por fonte pequena em dispositivos móveis; comportamento em iOS físico ainda não foi testado.
- Mapa adapta a posição do marcador à proporção real do desenho. Em celular, o cartão fica contido no mapa, com instrução de toque e fechamento explícito.
- Adicionado nome acessível ao botão de filtros de preço, cujo texto fica oculto no mobile.

## Fluxos testados

- Abrir menu e submenu, selecionar Jeep e confirmar um veículo e alinhamento da seção.
- Filtrar por preço, limpar e selecionar câmbio automático: três veículos.
- Contato vazio apresenta erros; nome e telefone válidos com autorização chegam à confirmação de demonstração.
- Visita com nome, telefone, data futura e horário selecionado chega à confirmação de demonstração.
- Menu de horários permanece dentro da tela; formulários sem transbordamento horizontal.
- Galeria alterna visualização, amplia e fecha.
- Cartão do mapa abre e fecha por clique, inclusive com tema escuro.
- Página de privacidade carrega sem transbordamento em 320 px.
- Console sem erros na conferência final.

WhatsApp real, envio de leads e reservas externas não foram exercitados: o site permanece em apresentação, sem número comercial ou agenda conectada.
