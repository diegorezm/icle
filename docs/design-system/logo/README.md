# Icle — Guia Rápido de Uso da Logo

## 1. A marca
- **Ideia:** O axolote do Icle em silhueta geométrica limpa dentro do brasão da guilda (mesma linguagem do componente `Crest`), coroado pela faísca dourada de estudo — caloroso, reconhecível e universal para qualquer tipo de estudo.
- **Versões disponíveis nesta pasta (`docs/design-system/logo/`):**
  - **Horizontal (principal):** `icle-lockup-horizontal-color.svg` (fundos claros) · `icle-lockup-horizontal-on-dark.svg` (viga de madeira / fundos escuros)
  - **Empilhada:** `icle-lockup-stacked-color.svg` · `icle-lockup-stacked-on-dark.svg`
  - **Símbolo puro:** `icle-symbol-color.svg` · `icle-symbol-small-color.svg` (tamanhos ≤ 24 px, sem a faísca)
  - **Wordmark puro:** `icle-wordmark-color.svg` · `icle-wordmark-white.svg`
  - **Monocromáticas:** `*-black.svg`, `*-white.svg` (com compensação óptica de irradiação), `icle-symbol-mono-ink.svg` e `icle-symbol-mono-teal.svg`
- **Onde estão os derivados web/PWA:**
  - `apps/web/public/` — `favicon.ico`, `favicon.svg`, `apple-touch-icon.png`, `icone-192.png`, `icone-512.png`, `icone-maskable-512.png`.
  - `apps/site/public/` — `favicon.ico`, `favicon.svg`, `apple-touch-icon.png`, `icone-192.png`, `icone-512.png`.

## 2. Área de proteção (respiro)
Mantenha ao redor de todos os lados da logo uma zona livre mínima de **1 × `I`**, onde **`I`** é a largura da haste vertical do `I` no wordmark (equivalente a `~10 %` da altura do brasão). Nunca encoste textos, bordas ou botões dentro dessa margem.

## 3. Tamanhos mínimos
| Versão | Tela | Impresso | Observação |
| --- | --- | --- | --- |
| Lockup horizontal | 96 px de largura | 24 mm | Abaixo disso, use só o brasão |
| Lockup empilhado | 64 px de largura | 18 mm | Ideal para avatar quadrado grande e splash |
| Símbolo padrão | 24 px de altura | 8 mm | Inclui a faísca dourada |
| Favicon / mini | **16 px** | 6 mm | Usar obrigatoriamente `icle-symbol-small-color.svg` |

## 4. Paleta oficial
Alinhada aos tokens de `@icle/ui` (`packages/ui/src/theme.css`):

| Nome / Token | HEX | RGB | CMYK (aprox.) | Pantone (aprox.) | Papel |
| --- | --- | --- | --- | --- | --- |
| Verde-azulado (`--teal-strong`) | `#3F7379` | 63, 115, 121 | 74, 30, 34, 15 | 5473 C | Brasão, versão mono |
| Axolote Rosa (`mascote.rosa`) | `#F5C6CE` | 245, 198, 206 | 0, 24, 10, 0 | 706 C | Silhueta do mascote |
| Ouro (`--gold`) | `#E3B04B` | 227, 176, 75 | 8, 30, 82, 0 | 7555 C | Faísca de progresso |
| Tinta (`--ink`) | `#5B3B33` | 91, 59, 51 | 41, 66, 67, 50 | 4975 C | Olhos, sorriso, wordmark e versão mono |
| Pergaminho (`--paper`) | `#F1E3CC` | 241, 227, 204 | 5, 10, 21, 0 | 7506 C | Fundo preferencial / tile do ícone de app |
| Pergaminho Claro (`--paper-raised`) | `#F8EEDB` | 248, 238, 219 | 2, 6, 14, 0 | 7500 C | Wordmark sobre fundos escuros (`--wood`) |

*(Equivalências Pantone/CMYK são aproximadas — confira em escala física antes de impressão offset/serigrafia.)*

**Combinações aprovadas:**
- **Fundos claros (`--paper`, `--paper-raised`, branco):** versão colorida (`*-color.svg`) ou monocromática em `--ink` / preto.
- **Fundos escuros (`--wood`, `--ink`, modo escuro):** versão `*-on-dark.svg` (wordmark em `#F8EEDB` + brasão colorido) ou versão branca pura (`*-white.svg`).
- **Fotos ou fundos com textura:** usar o ícone dentro do tile `--paper` (`apps/web/public/icone-512.png`) ou a versão branca/preta em área limpa.

## 5. Tipografia do sistema
- **Wordmark:** desenhado sob medida em vetores geométrico-humanistas — nunca recrie digitando uma fonte.
- **Interface e site:** `Alegreya Sans` (500/700/800) para corpo e UI; `Amatic SC` (700) para títulos grandes de faixa (servidas localmente via Fontsource, licença SIL OFL).

## 6. O que evitar
- Não esticar, achatar ou girar o brasão ou o lockup.
- Não aplicar degradês, sombras desfocadas, brilho neon ou contornos extras fora do design system.
- Não recolorir o axolote ou o brasão fora da paleta aprovada (salvo skins cosméticas internas do app, que não substituem a marca oficial).
- Não usar o símbolo com faísca abaixo de 24 px (use `icle-symbol-small-color.svg`).
- Não reorganizar a proporção nem o espaçamento entre o brasão e o wordmark `Icle`.

## 7. Notas de entrega e testes
- **Auditoria vetorial (`svg_audit.py`):** todos os 17 arquivos master em `docs/design-system/logo/` auditados sem `FAIL`, sem `<text>`, sem rasters e sem falsos recortes brancos.
- **Ajustes ópticos aplicados:** compensação de irradiação na versão branca invertida (brasão levemente mais enxuto e olhos mais abertos); versão dedicada para 16 px sem faísca e com axolote +14 % maior centrado na parte larga do escudo; overshoot de 3 u em `c` e `e` e travessa óptica em `e`.
- **Pendência legal:** este kit não substitui busca formal de anterioridade — recomenda-se consulta no INPI e busca reversa de imagem antes de registro ou lançamento comercial pago.
