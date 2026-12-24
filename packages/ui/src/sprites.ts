/// <reference types="vite/client" />
import catalogData from "../art/catalog.json";
import spriteManifest from "../art/sprites/manifest.json";

export type SpriteAnimName = "idle" | "walk" | "study";

export type SpriteAnimSpec = {
  row: number;
  frames: number;
  fps: number;
  bob: readonly number[];
};

export type CharacterModelSpec = {
  id: string;
  name: string;
  description: string;
  defaultSkin: string;
  hatAnchor: { x: number; y: number };
  animations: Record<SpriteAnimName, SpriteAnimSpec>;
};

export type SkinCatalogEntry = {
  id: string;
  name: string;
  from: number;
  note: string;
};

export type HatCatalogEntry = {
  id: string;
  name: string;
  from: number;
  tag: string;
  note: string;
  description: string;
};

export type CharacterModelId = "axolote" | (string & {});

export const ART_CATALOG = catalogData;
export const CHARACTER_MODELS: readonly CharacterModelSpec[] = catalogData.models as readonly CharacterModelSpec[];
export const SKIN_CATALOG: readonly SkinCatalogEntry[] = catalogData.skins;
export const HAT_CATALOG: readonly HatCatalogEntry[] = catalogData.hats;
export const SPRITE_SIZE = spriteManifest.spriteSize;

// Auto-descoberta de spritesheets, retratos 16x16 e chapéus pixel art.
const spriteUrls = import.meta.glob<string>("../art/sprites/**/*.png", {
  eager: true,
  query: "?url",
  import: "default",
});

type ManifestModel = {
  skins: Record<string, string>;
  faces: Record<string, string>;
  hatAnchor: { x: number; y: number };
  animations: Record<SpriteAnimName, SpriteAnimSpec>;
};

const manifestModels = spriteManifest.models as Record<string, ManifestModel>;
const manifestHats = spriteManifest.hats as Record<string, string>;

export function getCharacterModel(modelId: CharacterModelId = "axolote"): CharacterModelSpec {
  return CHARACTER_MODELS.find((m) => m.id === modelId) ?? CHARACTER_MODELS[0];
}

export function getCharacterSpriteUrl(modelId: CharacterModelId, skinId: string): string {
  const model = manifestModels[modelId] ?? manifestModels.axolote;
  const rel = model?.skins[skinId] ?? model?.skins.rosa ?? Object.values(model?.skins ?? {})[0];
  return rel ? (spriteUrls[`../art/sprites/${rel}`] ?? "") : "";
}

export function getCharacterFaceUrl(modelId: CharacterModelId, skinId: string): string {
  const model = manifestModels[modelId] ?? manifestModels.axolote;
  const rel = model?.faces[skinId] ?? model?.faces.rosa ?? Object.values(model?.faces ?? {})[0];
  return rel ? (spriteUrls[`../art/sprites/${rel}`] ?? "") : "";
}

export function getHatSpriteUrl(hatId: string): string {
  const rel = manifestHats[hatId] ?? manifestHats.capelo;
  return rel ? (spriteUrls[`../art/sprites/${rel}`] ?? "") : "";
}
