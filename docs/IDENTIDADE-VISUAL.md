# Paleta Vértice Motors

A identidade combina a presença do azul profundo com a base quente do marfim. Cobre orienta ações e preços; champanhe destaca o hero e os controles do tema escuro. As fotografias mantêm suas cores para apresentar os veículos.

| Cor | Código | Aplicação |
| --- | --- | --- |
| Azul profundo | #15283F | Faixa de marcas, detalhes e atalhos sociais |
| Marfim mineral | #F8F6F1 | Fundo do tema claro |
| Cobre | #A34C29 | Preços, links, estados selecionados e ações no tema claro |
| Champanhe | #E8C79F | Destaques sobre a fotografia e a faixa azul |
| Azul noturno | #0E1724 | Fundo do tema escuro |

Os tokens completos estão em `src/styles/themes.css`. No tema escuro, o destaque passa a #E8B782 para preservar o contraste. Evitar reutilizar o cobre escuro como texto sobre superfícies escuras. O gradiente dos CTAs é discreto e seus extremos foram verificados com a cor do texto.

Os textos principais usam azul sobre marfim no tema claro e marfim sobre azul no escuro. Bordas e sombras derivam dessas bases. O WhatsApp preserva o verde de identificação do serviço; a logo Clarideias e as fotografias conservam suas cores próprias.

## Verificação em 13/12/2026

Contraste calculado nos pares definidos pelos tokens: texto principal/fundo 13,27:1 no claro e 16,01:1 no escuro; texto secundário/superfície suave 5,14:1 e 8,15:1; texto auxiliar/superfície suave 4,63:1 e 6,54:1; destaque/superfície 5,80:1 e 8,56:1. Os extremos dos gradientes dos CTAs têm pelo menos 5,13:1 com seu texto. Isso verifica esses pares; não constitui uma auditoria completa de acessibilidade do site.

Hero, estoque, faixa de marcas e formulário conferidos no Chrome em desktop e viewport móvel de 390 × 844. O formulário móvel no tema escuro não apresentou transbordamento horizontal. Layout e comportamento de atendimento preservados. Build e TypeScript aprovados.
