import clsx from "clsx";
import { useEffect, useRef } from "react";
import { getSceneContract, type SceneContract, type SceneLayerSpec } from "../scenes";
import {
  type CharacterModelId,
  getCharacterFaceUrl,
  getCharacterModel,
  getCharacterSpriteUrl,
  getHatSpriteUrl,
  SPRITE_SIZE,
  type SpriteAnimName,
} from "../sprites";
import type { GameStageId } from "../themes";
import type { Hat, Skin } from "./Mascot";

const W = 320;
const H = 180;

const FONT_5X7: Record<string, readonly string[]> = {
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["01110", "10001", "00001", "00110", "00001", "10001", "01110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["01110", "10000", "11110", "10001", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  ":": ["00000", "00100", "00100", "00000", "00100", "00100", "00000"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
};

// Cache global de imagens nativas para troca instantânea de bioma/skin sem piscar.
const imageCache = new Map<string, HTMLImageElement>();

function getLoadedImage(url: string, onLoad?: () => void): HTMLImageElement | null {
  if (!url) return null;
  let img = imageCache.get(url);
  if (!img) {
    img = new Image();
    img.decoding = "async";
    img.addEventListener("error", () => {
      if (imageCache.get(url) === img) imageCache.delete(url);
    }, { once: true });
    img.src = url;
    imageCache.set(url, img);
  }
  if (img.complete && img.naturalWidth > 0) return img;
  if (onLoad) {
    img.addEventListener("load", onLoad, { once: true });
  }
  return null;
}

type CounterSprite = {
  canvas: HTMLCanvasElement;
  x: number;
  y: number;
};

function buildPixelCounterSprite(text: string, scene: SceneContract): CounterSprite {
  const zone = scene.timer_safe_zone;
  const scale = text.length > 5 ? 4 : 5;
  const step = 5 * scale + scale;
  const totalW = Math.max(1, text.length * step - scale);
  const totalH = 7 * scale;
  const startX = Math.floor(zone.x + (zone.w - totalW) / 2);
  const topY = Math.floor(zone.y + (zone.h - totalH) / 2);

  const off = document.createElement("canvas");
  off.width = totalW + 4;
  off.height = totalH + 4;
  const octx = off.getContext("2d");
  if (octx) {
    const drawPass = (dx: number, dy: number, fill: string) => {
      octx.fillStyle = fill;
      for (let i = 0; i < text.length; i += 1) {
        const glyph = FONT_5X7[text[i]] ?? FONT_5X7[" "];
        const x0 = 1 + i * step + dx;
        for (let r = 0; r < 7; r += 1) {
          const row = glyph[r];
          for (let c = 0; c < 5; c += 1) {
            if (row[c] === "1") {
              octx.fillRect(x0 + c * scale, 1 + r * scale + dy, scale, scale);
            }
          }
        }
      }
    };
    drawPass(2, 2, scene.timer_style.shadow);
    drawPass(-1, 0, scene.timer_style.shadow);
    drawPass(1, 0, scene.timer_style.shadow);
    drawPass(0, -1, scene.timer_style.shadow);
    drawPass(0, 1, scene.timer_style.shadow);
    drawPass(0, 0, scene.timer_style.fg);
  }
  return { canvas: off, x: startX - 1, y: topY - 1 };
}

function drawWrappedLayer(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  layer: SceneLayerSpec,
  scrollDist: number,
  fxElapsed: number,
  reducedMotion: boolean,
) {
  const frames = Math.max(1, layer.frames ?? 1);
  const frameW = Math.floor(img.naturalWidth / frames);
  const frameH = img.naturalHeight;
  const frameIdx =
    frames > 1 && !reducedMotion ? Math.floor(fxElapsed * (layer.fps ?? 4)) % frames : 0;
  const sx = frameIdx * frameW;

  const shift = layer.parallax > 0 ? Math.floor((scrollDist * layer.parallax) % W) : 0;
  const dx = -((shift + W) % W);

  ctx.drawImage(img, sx, 0, frameW, frameH, dx, 0, W, H);
  if (dx !== 0) {
    ctx.drawImage(img, sx, 0, frameW, frameH, dx + W, 0, W, H);
  }
}

export type PixelWorldProps = {
  stageId: GameStageId;
  playing?: boolean;
  /** Quando verdadeiro, congela o loop de animação (ex.: fundo coberto pelo menu RPG). */
  paused?: boolean;
  /** Modelo de personagem (padrão `axolote`, extensível via `packages/ui/art/catalog.json`). */
  character?: CharacterModelId;
  skin?: Skin;
  hat?: Hat;
  /** Quando definido, desenha o contador integrado diretamente no céu atrás de nuvens/meio-plano/fx. */
  counterText?: string;
  className?: string;
};

const ACTIVE_FRAME_MS = 1000 / 30;
const IDLE_FRAME_MS = 1000 / 4;

/**
 * Mundo pixel art 320x180 em camadas nativas PNG + spritesheet de personagem/chapéu +
 * contador integrado em profundidade na zona segura do céu.
 * Todos os cenários são auto-descobertos em `packages/ui/art/scenes/<id>/scene.json`.
 */
export function PixelWorldCanvas({
  stageId,
  playing = false,
  paused = false,
  character = "axolote",
  skin = "rosa",
  hat = "capelo",
  counterText,
  className,
}: PixelWorldProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const propsRef = useRef({ stageId, playing, paused, character, skin, hat, counterText });
  propsRef.current = { stageId, playing, paused, character, skin, hat, counterText };
  const wakeupRef = useRef<(() => void) | null>(null);

  // Mantém um único loop contínuo (sem resetar scrollDist/elapsed quando o contador muda a cada segundo).
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    let scrollDist = 0;
    let currentSpeed = 0;
    let idleElapsed = 0;
    let playElapsed = 0;
    let last = performance.now();
    let lastRender = 0;
    let rafId = 0;
    let disposed = false;
    let inView = true;
    let pageVisible = typeof document === "undefined" ? true : !document.hidden;
    let cachedCounterKey = "";
    let cachedCounter: CounterSprite | null = null;

    const shouldLoop = () => !disposed && !reducedMotion && !propsRef.current.paused && inView && pageVisible;

    const scheduleFrame = (forceDraw = false) => {
      if (disposed) return;
      if (forceDraw) lastRender = 0;
      if (!rafId) {
        last = performance.now();
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    const requestOnce = () => {
      if (disposed) return;
      scheduleFrame(true);
    };
    wakeupRef.current = requestOnce;

    const drawFrame = (now: number) => {
      rafId = 0;
      if (disposed) return;

      const cur = propsRef.current;
      const isIdle = !cur.playing && currentSpeed === 0;
      const minInterval = isIdle ? IDLE_FRAME_MS : ACTIVE_FRAME_MS;
      if (lastRender > 0 && now - lastRender < minInterval) {
        if (shouldLoop()) rafId = requestAnimationFrame(drawFrame);
        return;
      }

      const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = now;
      lastRender = now;

      const scene = getSceneContract(cur.stageId);
      const model = getCharacterModel(cur.character);
      const isWalkScene = scene.character_anchor.behavior === "walk";

      if (!reducedMotion && !cur.paused) {
        idleElapsed += dt;
        // Quando pausado, o cenário desacelera suavemente até 0 e fica completamente parado.
        const targetSpeed = cur.playing ? (isWalkScene ? 22 : 6) : 0;
        currentSpeed += (targetSpeed - currentSpeed) * Math.min(1, dt * 6);
        if (Math.abs(currentSpeed) < 0.05 && targetSpeed === 0) {
          currentSpeed = 0;
        }
        scrollDist += currentSpeed * dt;
        if (cur.playing) {
          playElapsed += dt;
        }
      }

      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = scene.palette[0] ?? "#1e1a24";
      ctx.fillRect(0, 0, W, H);

      // 1. Camada 0 (céu atrás do contador)
      for (const layer of scene.layers) {
        if (!layer.behind_timer) continue;
        const img = getLoadedImage(layer.url, requestOnce);
        if (img) drawWrappedLayer(ctx, img, layer, scrollDist, playElapsed, reducedMotion);
      }

      // 2. Contador integrado na zona segura do céu (pré-renderizado em offscreen só quando o texto muda)
      if (cur.counterText) {
        const key = `${cur.stageId}:${cur.counterText}`;
        if (key !== cachedCounterKey) {
          cachedCounterKey = key;
          cachedCounter = buildPixelCounterSprite(cur.counterText, scene);
        }
        if (cachedCounter) {
          const breatheY =
            reducedMotion || !cur.playing ? 0 : Math.round(Math.sin(playElapsed * 0.9) * 1);
          ctx.drawImage(cachedCounter.canvas, cachedCounter.x, cachedCounter.y + breatheY);
        }
      }

      // 3. Camadas de cena (plano distante, meio-plano, terreno/água e props)
      for (const layer of scene.layers) {
        if (layer.behind_timer || layer.foreground) continue;
        const img = getLoadedImage(layer.url, requestOnce);
        if (img) drawWrappedLayer(ctx, img, layer, scrollDist, playElapsed, reducedMotion);
      }

      // 4. Personagem pixel art 32x32 + sombra de contato + chapéu em camada separada
      const anchor = scene.character_anchor;
      const animName: SpriteAnimName = cur.playing
        ? isWalkScene
          ? "walk"
          : "study"
        : "idle";
      const animSpec = model.animations[animName] ?? model.animations.idle;
      const animClock = cur.playing ? playElapsed : idleElapsed;
      const charFrame = reducedMotion
        ? 0
        : Math.floor(animClock * animSpec.fps) % Math.max(1, animSpec.frames);
      const hatBob = animSpec.bob[charFrame] ?? 0;

      // Sombra de contato suave em pixel-grid no chão
      ctx.fillStyle = "rgba(18, 14, 22, 0.42)";
      ctx.fillRect(anchor.x - 8, anchor.y - 1, 16, 2);
      ctx.fillRect(anchor.x - 6, anchor.y + 1, 12, 1);

      const drawX = Math.floor(anchor.x - SPRITE_SIZE / 2);
      const drawY = Math.floor(anchor.y - (SPRITE_SIZE - 2));

      const spriteImg = getLoadedImage(getCharacterSpriteUrl(cur.character, cur.skin), requestOnce);
      if (spriteImg) {
        ctx.drawImage(
          spriteImg,
          charFrame * SPRITE_SIZE,
          animSpec.row * SPRITE_SIZE,
          SPRITE_SIZE,
          SPRITE_SIZE,
          drawX,
          drawY,
          SPRITE_SIZE,
          SPRITE_SIZE,
        );
      }

      const hatImg = getLoadedImage(getHatSpriteUrl(cur.hat), requestOnce);
      if (hatImg) {
        ctx.drawImage(
          hatImg,
          0,
          0,
          SPRITE_SIZE,
          SPRITE_SIZE,
          drawX,
          drawY + hatBob,
          SPRITE_SIZE,
          SPRITE_SIZE,
        );
      }

      // 5. Camadas de partículas / clima em primeiro plano (05_ambient_fx.png)
      for (const layer of scene.layers) {
        if (!layer.foreground) continue;
        const img = getLoadedImage(layer.url, requestOnce);
        if (img) drawWrappedLayer(ctx, img, layer, scrollDist, playElapsed, reducedMotion);
      }

      if (shouldLoop()) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    const onVisibility = () => {
      pageVisible = !document.hidden;
      if (pageVisible && shouldLoop()) scheduleFrame(true);
    };
    document.addEventListener("visibilitychange", onVisibility);

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          const visible = entries.some((e) => e.isIntersecting);
          if (visible !== inView) {
            inView = visible;
            if (inView && shouldLoop()) scheduleFrame(true);
          }
        },
        { threshold: 0.01 },
      );
      observer.observe(canvas);
    }

    scheduleFrame(true);
    return () => {
      disposed = true;
      wakeupRef.current = null;
      document.removeEventListener("visibilitychange", onVisibility);
      observer?.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  // Redesenha quadro estático (ou retoma loop ao sair de `paused`) quando props mudam.
  useEffect(() => {
    wakeupRef.current?.();
  }, [stageId, playing, paused, character, skin, hat, counterText]);

  return (
    <canvas
      ref={canvasRef}
      width={W}
      height={H}
      aria-hidden="true"
      className={clsx("pixel-canvas block h-full w-full object-cover", className)}
    />
  );
}

/** Mini rosto pixel art 16x16 do personagem para o emblema do HUD de jogo. */
export function PixelHeroFace({
  stageId: _stageId,
  character = "axolote",
  skin = "rosa",
  hat = "capelo",
  className,
}: {
  stageId?: GameStageId;
  character?: CharacterModelId;
  skin?: Skin;
  hat?: Hat;
  className?: string;
}) {
  const faceUrl = getCharacterFaceUrl(character, skin);
  const hatUrl = getHatSpriteUrl(hat);

  return (
    <span className={clsx("relative inline-block overflow-hidden", className)} aria-hidden="true">
      {faceUrl && (
        <img
          src={faceUrl}
          alt=""
          width={16}
          height={16}
          className="pixel-canvas absolute inset-0 size-full object-contain"
        />
      )}
      {hatUrl && (
        <img
          src={hatUrl}
          alt=""
          width={32}
          height={32}
          className="pixel-canvas pointer-events-none absolute -top-[18%] left-1/2 w-[115%] -translate-x-1/2 object-contain"
        />
      )}
    </span>
  );
}
