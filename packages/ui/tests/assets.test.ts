import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const artDir = fileURLToPath(new URL("../art", import.meta.url));
const scenesDir = join(artDir, "scenes");
const spritesDir = join(artDir, "sprites");

const catalog = JSON.parse(readFileSync(join(artDir, "catalog.json"), "utf8")) as {
  models: { id: string }[];
  skins: { id: string }[];
  hats: { id: string }[];
};
const svgManifest = JSON.parse(readFileSync(join(artDir, "manifesto.json"), "utf8")) as Record<string, string>;
const spriteManifest = JSON.parse(readFileSync(join(spritesDir, "manifest.json"), "utf8")) as {
  models: Record<string, { skins: Record<string, string>; faces: Record<string, string> }>;
  hats: Record<string, string>;
};

const HEX_RE = /^#[0-9a-f]{6}$/i;

describe("contrato de cenários pixel art (packages/ui/art/scenes)", () => {
  const dirs = readdirSync(scenesDir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();

  it("descobre todos os 6 biomas registrados", () => {
    expect(dirs).toEqual(
      expect.arrayContaining(["floresta", "luar", "ruinas", "castelo", "lagoa", "biblioteca"]),
    );
  });

  it.each(dirs)("cenário %s cumpre contrato de 320x180, paleta travada e camadas existentes", (dirName) => {
    const metaPath = join(scenesDir, dirName, "scene.json");
    expect(existsSync(metaPath)).toBe(true);
    const meta = JSON.parse(readFileSync(metaPath, "utf8"));

    expect(meta.id).toBe(dirName);
    expect(meta.canvas).toEqual({ width: 320, height: 180 });
    expect(meta.timer_safe_zone.w).toBeGreaterThanOrEqual(160);
    expect(meta.timer_safe_zone.h).toBeGreaterThanOrEqual(36);
    expect(meta.character_anchor.y).toBe(138);
    expect(["walk", "rest"]).toContain(meta.character_anchor.behavior);

    expect(meta.palette.length).toBeGreaterThanOrEqual(16);
    expect(meta.palette.length).toBeLessThanOrEqual(32);
    for (const color of meta.palette) {
      expect(color).toMatch(HEX_RE);
    }

    expect(meta.layers.length).toBeGreaterThanOrEqual(4);
    for (const layer of meta.layers) {
      expect(existsSync(join(scenesDir, dirName, "layers", layer.file))).toBe(true);
    }
  });
});

describe("catálogo unificado de personagens, skins e chapéus", () => {
  it("cada skin do catalog.json possui SVGs e spritesheets pixel art", () => {
    for (const skin of catalog.skins) {
      expect(svgManifest[`mascote.${skin.id}.parado`]).toBeDefined();
      expect(svgManifest[`mascote.${skin.id}.estudando`]).toBeDefined();
      for (const model of catalog.models) {
        const sheetRel = spriteManifest.models[model.id]?.skins[skin.id];
        const faceRel = spriteManifest.models[model.id]?.faces[skin.id];
        expect(sheetRel).toBeDefined();
        expect(faceRel).toBeDefined();
        expect(existsSync(join(spritesDir, sheetRel))).toBe(true);
        expect(existsSync(join(spritesDir, faceRel))).toBe(true);
      }
    }
  });

  it("cada chapéu do catalog.json possui SVG e overlay pixel art", () => {
    for (const hat of catalog.hats) {
      expect(svgManifest[`chapeu.${hat.id}`]).toBeDefined();
      const hatRel = spriteManifest.hats[hat.id];
      expect(hatRel).toBeDefined();
      expect(existsSync(join(spritesDir, hatRel))).toBe(true);
    }
  });
});
