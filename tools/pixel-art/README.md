# Pipeline Pixel Art do Icle (`tools/pixel-art`)

Gerador procedural em grade nativa `1:1` (`320×180`, zero anti-aliasing, paleta travada verificada via `numpy`) para os cenários em camadas e spritesheets de personagens/skins/chapéus do Icle.

Os scripts usam metadados PEP 723 (`pillow`, `numpy`) e rodam direto com `uv run` da raiz do repositório.

## Comandos principais

```bash
# 1) Gerar um bioma específico ou todos (exporta layers/ + scene.json + previews)
uv run tools/pixel-art/generate_scene.py --scene floresta
uv run tools/pixel-art/generate_scene.py --all

# 2) Gerar spritesheets pixel art (32x32 idle/walk/study + face 16x16 + chapéus)
uv run tools/pixel-art/generate_sprites.py

# 3) Verificar estritamente via numpy que 100% dos pixels respeitam a paleta travada
uv run tools/pixel-art/verify_assets.py

# 4) Pipeline completo (cenários + sprites pixel art + SVGs de retrato + verificação)
bun run art:build
```

## Renderizar previews & upscale 4× com ImageMagick (`magick`)

```bash
# Compor todas as camadas a partir de packages/ui/art/scenes/floresta/layers/
magick \
  packages/ui/art/scenes/floresta/layers/00_sky.png \
  packages/ui/art/scenes/floresta/layers/01_far_bg.png -composite \
  packages/ui/art/scenes/floresta/layers/02_mid_bg.png -composite \
  packages/ui/art/scenes/floresta/layers/03_ground_water.png -composite \
  packages/ui/art/scenes/floresta/layers/04_props.png -composite \
  \( packages/ui/art/scenes/floresta/layers/05_ambient_fx.png -crop 320x180+0+0 +repage \) -composite \
  tools/pixel-art/out/floresta/preview.png

# Upscale 4x nearest-neighbor (zero blur)
magick tools/pixel-art/out/floresta/preview.png -filter point -resize 400% tools/pixel-art/out/floresta/preview_4x.png
magick tools/pixel-art/out/floresta/preview_guides.png -filter point -resize 400% tools/pixel-art/out/floresta/preview_guides_4x.png
```

---

## Como adicionar novos conteúdos no Icle (zero boilerplate)

### 1. Novo bioma / cenário
1. Crie `tools/pixel-art/scenes/<id>.py` (pode copiar `floresta.py` ou `luar.py` como molde) seguindo o contrato:
   - Canvas `320×180`, paleta travada de 16–32 cores hex
   - `timer_safe_zone`: `{ x: 64, y: 18, w: 192, h: 46 }` (céu calmo e legível)
   - `character_anchor`: `{ x: 112 | 160, y: 138, behavior: "walk" | "rest" }`
2. Registre o builder em `tools/pixel-art/scenes/__init__.py` e rode `uv run tools/pixel-art/generate_scene.py --scene <id>`.
3. **Pronto:** `@icle/ui` descobre automaticamente `packages/ui/art/scenes/<id>/scene.json` via `import.meta.glob` — a nova fase aparece na Home, `StudyArena`, `Mochila` e na tecla `T` sem editar TypeScript.

> **Polimento manual no Pixelorama / Tiled (`.tmj`):**
> Você pode abrir qualquer PNG em `packages/ui/art/scenes/<id>/layers/` no Pixelorama (usando a paleta de `scene.json`) ou exportar camadas do Tiled no mesmo tamanho `320×180`, salvar por cima e rodar `uv run tools/pixel-art/verify_assets.py` para garantir zero pixel fora da paleta e zero anti-aliasing.

### 2. Nova skin
1. Adicione a nova entrada em `packages/ui/art/catalog.json` (array `skins`, com blocos `svg` e `pixel`).
2. Se for desbloqueável no domínio/sync, adicione o mesmo `{ id, name, from }` em `packages/domain/src/game/constants.ts` (`SKINS`).
3. Rode `bun run art:build` — gera automaticamente o spritesheet animado `32×32`, a face `16×16` do HUD e os 4 SVGs de retrato!

### 3. Novo modelo de personagem (ex.: gato, coruja, sapo)
1. Adicione o modelo em `packages/ui/art/catalog.json` (`models`, definindo `hatAnchor` e `animations`).
2. Adicione sua função de desenho em `tools/pixel-art/generate_sprites.py` (ou salve seus PNGs `128×96` em `packages/ui/art/sprites/characters/<modelo>/<skin>.png` e faces `16×16` em `faces/<modelo>/<skin>.png`).
3. Passe `character="<modelo>"` em `<PixelWorldCanvas />` e `<PixelHeroFace />`.

### 4. Novo chapéu
1. Adicione a entrada em `packages/ui/art/catalog.json` (`hats`).
2. Adicione o desenho pixel art (`32×32` ancorado em `(16, 10)`) em `draw_hat()` de `tools/pixel-art/generate_sprites.py` e o SVG em `packages/ui/art/gerar.mjs`.
3. Rode `bun run art:build`.
