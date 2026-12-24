/// <reference types="vite/client" />
import type { CosmeticTier, RGB } from "./themes";

export type SceneIconKind = "tree" | "moon" | "rain" | "castle" | "pond" | "book" | "star";

export type SceneRect = {
  x: number;
  y: number;
  w: number;
  h: number;
};

export type SceneLayerSpec = {
  id: string;
  file: string;
  url: string;
  parallax: number;
  behind_timer?: boolean;
  foreground?: boolean;
  frames?: number;
  fps?: number;
};

export type SceneContract = {
  id: string;
  order: number;
  code: string;
  name: string;
  short: string;
  description: string;
  mood: "day" | "sunset" | "night" | "rainy";
  weather: "day" | "night" | "rain" | "boss";
  tier: CosmeticTier;
  tag: string;
  unlockLevel?: number;
  tileBg: string;
  icon: SceneIconKind;
  canvas: { width: number; height: number };
  timer_safe_zone: SceneRect;
  timer_style: { fg: string; shadow: string; accent: string };
  character_anchor: {
    x: number;
    y: number;
    behavior: "walk" | "rest";
    safe_zone: SceneRect;
  };
  preview_palette_4: readonly [RGB, RGB, RGB, RGB];
  palette: readonly string[];
  layers: readonly SceneLayerSpec[];
};

type RawSceneJson = Omit<SceneContract, "layers"> & {
  layers: readonly Omit<SceneLayerSpec, "url">[];
};

// Auto-descoberta: basta criar `packages/ui/art/scenes/<id>/scene.json` + `layers/*.png`.
const sceneModules = import.meta.glob<RawSceneJson>("../art/scenes/*/scene.json", {
  eager: true,
  import: "default",
});

const layerUrls = import.meta.glob<string>("../art/scenes/*/layers/*.png", {
  eager: true,
  query: "?url",
  import: "default",
});

export const SCENE_REGISTRY: readonly SceneContract[] = Object.entries(sceneModules)
  .map(([path, raw]) => {
    const baseDir = path.replace(/\/scene\.json$/, "");
    const layers: SceneLayerSpec[] = raw.layers.map((layer) => ({
      ...layer,
      url: layerUrls[`${baseDir}/layers/${layer.file}`] ?? "",
    }));
    return {
      ...raw,
      layers,
    };
  })
  .sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));

const byId = new Map(SCENE_REGISTRY.map((scene) => [scene.id, scene]));

export function getSceneContract(id: string): SceneContract {
  return byId.get(id) ?? SCENE_REGISTRY[0];
}
