import clsx from "clsx";
import { useEffect, useRef } from "react";
import { type GameStageId, getGameStage, type RGB } from "../themes";
import type { Hat, Skin } from "./Mascot";

const W = 320;
const H = 180;
const GROUND_Y = 138;

const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16 - 0.5);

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

const HAT_SPRITES: Record<Hat, readonly string[]> = {
  capelo: ["...00000...", "..0333330..", ".000000000.", "........2.."],
  mago: [".....0.....", "....030....", "...03230...", ".000000000."],
  coroa: ["...........", "..0.0.0.0..", "..0333330..", "..0000000.."],
};

const AXO_WALK: readonly (readonly string[])[] = [
  [
    ".2.3333333.2.",
    "2233333333322",
    ".23333033032.",
    "..333333333..",
    "..22333333...",
    "...33...33...",
    "..33.....33..",
  ],
  [
    ".2.3333333.2.",
    "2233333333322",
    ".23333033032.",
    "..333333333..",
    ".223333333...",
    "....33.33....",
    "....33.33....",
  ],
];

const SKIN_LUM: Record<Skin, { body: number; gill: number }> = {
  rosa: { body: 0.99, gill: 0.62 },
  dourado: { body: 0.97, gill: 0.85 },
  selvagem: { body: 0.72, gill: 0.42 },
  melanoide: { body: 0.36, gill: 0.96 },
};

const STARS = Array.from({ length: 56 }, (_, i) => ({
  x: (i * 67 + 11) % W,
  y: (i * 29 + 5) % 86,
  ph: i * 1.3,
}));
const RAIN = Array.from({ length: 48 }, (_, i) => ({
  x: (i * 27) % (W + 40),
  y: (i * 43) % GROUND_Y,
  len: 5 + (i % 5),
  spd: 1.5 + (i % 4) * 0.25,
}));
const SPARKS = Array.from({ length: 24 }, (_, i) => ({
  x: (i * 41) % W,
  y: 20 + ((i * 31) % 115),
  ph: i * 0.9,
}));

function packRGBA(c: RGB): number {
  return (255 << 24) | ((Math.round(c[2]) & 255) << 16) | ((Math.round(c[1]) & 255) << 8) | (Math.round(c[0]) & 255);
}

function stampCounterIntoLum(
  lum: Float32Array,
  text: string,
  cx: number,
  topY: number,
  scale: number,
  isNight: boolean,
  isRain: boolean,
) {
  const step = 5 * scale + scale;
  const totalW = text.length * step - scale;
  const startX = Math.floor(cx - totalW / 2);

  for (let dy = -6; dy < 7 * scale + 6; dy += 1) {
    const py = topY + dy;
    if (py < 2 || py >= GROUND_Y - 8) continue;
    for (let dx = -10; dx < totalW + 10; dx += 1) {
      const px = startX + dx;
      if (px < 0 || px >= W) continue;
      const nx = (dx - totalW / 2) / (totalW * 0.62);
      const ny = (dy - 3.5 * scale) / (5.2 * scale);
      const d2 = nx * nx + ny * ny;
      if (d2 < 1) {
        const boost = (1 - d2) * (isNight ? 0.16 : isRain ? 0.12 : 0.18);
        lum[py * W + px] = Math.min(0.95, lum[py * W + px] + boost);
      }
    }
  }

  const fgLum = isNight ? 0.96 : isRain ? 0.9 : 0.98;
  const shLum = isNight ? 0.08 : 0.22;
  for (let i = 0; i < text.length; i += 1) {
    const glyph = FONT_5X7[text[i]] ?? FONT_5X7[" "];
    const x0 = startX + i * step;
    for (let r = 0; r < 7; r += 1) {
      for (let c = 0; c < 5; c += 1) {
        if (glyph[r][c] !== "1") continue;
        for (let sy = 0; sy < scale; sy += 1) {
          for (let sx = 0; sx < scale; sx += 1) {
            const spx = x0 + c * scale + sx + 2;
            const spy = topY + r * scale + sy + 2;
            if (spx >= 0 && spx < W && spy >= 0 && spy < GROUND_Y) {
              lum[spy * W + spx] = Math.min(lum[spy * W + spx], shLum);
            }
          }
        }
      }
    }
    for (let r = 0; r < 7; r += 1) {
      for (let c = 0; c < 5; c += 1) {
        if (glyph[r][c] !== "1") continue;
        for (let sy = 0; sy < scale; sy += 1) {
          for (let sx = 0; sx < scale; sx += 1) {
            const px = x0 + c * scale + sx;
            const py = topY + r * scale + sy;
            if (px >= 0 && px < W && py >= 0 && py < GROUND_Y) {
              lum[py * W + px] = fgLum;
            }
          }
        }
      }
    }
  }
}

export type PixelWorldProps = {
  stageId: GameStageId;
  playing?: boolean;
  skin?: Skin;
  hat?: Hat;
  /** Quando definido, desenha o contador integrado diretamente no céu atrás de nuvens/montanhas/chuva. */
  counterText?: string;
  className?: string;
};

/**
 * Mundo pixel art side-scrolling com Ordered Bayer Dithering 4x4, 4 terrenos/fases,
 * Axolote caminhando e contador opcional integrado em profundidade na cena.
 */
export function PixelWorldCanvas({
  stageId,
  playing = false,
  skin = "rosa",
  hat = "capelo",
  counterText,
  className,
}: PixelWorldProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const propsRef = useRef({ stageId, playing, skin, hat, counterText });
  propsRef.current = { stageId, playing, skin, hat, counterText };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    const img = ctx.createImageData(W, H);
    const px = new Uint32Array(img.data.buffer);
    const lum = new Float32Array(W * H);

    const initPal = getGameStage(propsRef.current.stageId).pixel;
    const livePal: [number, number, number][] = initPal.map((c) => [c[0], c[1], c[2]]);

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    let scrollDist = 0;
    let elapsed = 0;
    let last = performance.now();
    let rafId = 0;

    const drawFrame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;

      const cur = propsRef.current;
      const st = getGameStage(cur.stageId);
      const isNight = st.weather === "night" || st.weather === "boss";
      const isRain = st.weather === "rain";
      const isBoss = st.weather === "boss";

      const k = reducedMotion ? 1 : Math.min(1, dt * 7.5);
      for (let i = 0; i < 4; i += 1) {
        for (let ch = 0; ch < 3; ch += 1) {
          livePal[i][ch] += (st.pixel[i][ch] - livePal[i][ch]) * k;
        }
      }

      if (!reducedMotion) {
        elapsed += dt;
        scrollDist += (cur.playing ? 24 : 4) * dt;
      }

      const celX = isBoss ? 244 : isNight ? 68 : 254;
      const celY = isBoss ? 40 : 34;
      const celR = isBoss ? 15 : 12;

      // Camada 0: céu + sol/lua/eclipse
      for (let y = 0; y < GROUND_Y; y += 1) {
        const yn = y / GROUND_Y;
        const skyBase = isNight
          ? 0.04 + yn * 0.24 + (isBoss ? yn * 0.22 : 0)
          : 0.24 + yn ** 1.35 * 0.5 - (isRain ? 0.16 : 0);
        const row = y * W;
        for (let x = 0; x < W; x += 1) {
          let l = skyBase;
          const d = Math.hypot(x - celX, y - celY);
          if (d < celR) l = isBoss ? (d > celR - 2.8 ? 0.99 : 0.08) : 0.99;
          else if (d < celR * 3.2) l += (1 - (d - celR) / (celR * 2.2)) ** 2 * (isNight ? 0.36 : 0.42);
          lum[row + x] = Math.max(0, Math.min(1, l));
        }
      }

      if (isNight) {
        for (const s of STARS) {
          const sx = Math.floor((((s.x - scrollDist * 0.05) % W) + W) % W);
          if (s.y < 84 && lum[s.y * W + sx] < 0.28 && Math.sin(elapsed * 2.5 + s.ph) > -0.3) {
            lum[s.y * W + sx] = 0.96;
          }
        }
      }

      // Camada 0.5: contador integrado ao céu (atrás de nuvens, montanhas, árvores e chuva)
      if (cur.counterText) {
        const breatheY = reducedMotion ? 0 : Math.round(Math.sin(elapsed * 0.9) * 1.2);
        const scale = cur.counterText.length > 5 ? 4 : 6;
        stampCounterIntoLum(lum, cur.counterText, W * 0.5, 40 + breatheY, scale, isNight, isRain);
      }

      // Camadas 1 e 2: nuvens, montanhas, lago lunar (com reflexo) e meio-plano
      for (let y = 0; y < GROUND_Y; y += 1) {
        const row = y * W;
        for (let x = 0; x < W; x += 1) {
          let l = lum[row + x];

          if (y > 14 && y < 86) {
            const cx = (x + scrollDist * 0.16) * 0.045;
            const n = Math.sin(cx) * Math.cos(y * 0.13) + 0.5 * Math.sin(cx * 2.1 + y * 0.1);
            const band = Math.exp(-(((y - 46) / 16) ** 2));
            if (n * band > (isRain ? 0.3 : 0.66)) {
              l = isRain ? l * 0.55 + 0.24 : Math.min(0.95, l * 0.72 + (isNight ? 0.12 : 0.28));
            }
          }

          const mx = x + scrollDist * 0.32;
          let farY: number;
          if (isBoss) {
            const blk = Math.floor(mx / 28);
            farY = GROUND_Y - (blk % 3 === 0 ? 54 : 34) - (Math.floor(mx / 4) % 2 === 0 ? 3 : 0);
          } else if (st.id === "luar") {
            farY = GROUND_Y - 28 - Math.max(0, 24 + Math.sin(mx * 0.025) * 15 + Math.cos(mx * 0.06) * 6);
          } else {
            farY = GROUND_Y - Math.max(16, 40 + Math.sin(mx * 0.022) * 19 + Math.cos(mx * 0.053) * 10);
          }

          if (st.id === "luar" && y >= GROUND_Y - 28) {
            const dy = y - (GROUND_Y - 28);
            const refY = Math.max(0, Math.min(GROUND_Y - 29, Math.floor(GROUND_Y - 29 - dy * 2.1)));
            const waveX = Math.max(
              0,
              Math.min(W - 1, x + Math.round(Math.sin(dy * 0.7 + elapsed * 2.6) * (1 + dy * 0.08))),
            );
            l = lum[refY * W + waveX] * 0.68 + 0.06;
            const spread = 6 + dy * 0.55;
            if (Math.abs(x - celX) < spread && Math.sin(dy * 1.5 - elapsed * 4.5 + x * 0.2) > -0.15) {
              l = Math.max(l, 0.85);
            }
          } else if (y >= farY) {
            l = (isNight ? 0.14 : 0.26) + ((y - farY) / Math.max(1, GROUND_Y - farY)) ** 1.8 * (isNight ? 0.08 : 0.22);
          }

          const midX = x + scrollDist * 0.72;
          const cell = Math.floor(midX / 52);
          const lx = (((midX % 52) + 52) % 52) - 26;
          if (st.id === "floresta") {
            if (cell % 4 === 2) {
              const cy = GROUND_Y - 22;
              if (Math.abs(lx) < 12 && y >= cy) {
                const roof = y < cy + 8 && Math.abs(lx) <= (y - cy) * 1.5 + 2;
                const wall = y >= cy + 8 && Math.abs(lx) < 10;
                if (roof) l = 0.08;
                else if (wall) {
                  l = 0.52;
                  if (y >= cy + 12 && y <= cy + 16 && (Math.abs(lx - 4) <= 1 || Math.abs(lx + 4) <= 1)) l = 0.99;
                }
              }
            } else {
              const top = GROUND_Y - (38 + ((cell * 17) % 18));
              if (y >= top && Math.abs(lx) < (y - top) * 0.34) l = (y - top) % 6 < 2 ? 0.12 : 0.06;
            }
          } else if (st.id === "ruinas") {
            const colH = 42 + ((cell * 13) % 28);
            if (Math.abs(lx) < 6 && y >= GROUND_Y - colH) l = Math.abs(lx) < 2 ? 0.42 : 0.16;
          } else if (st.id === "luar") {
            if (Math.abs(lx) <= 1 && y >= GROUND_Y - 34) l = 0.05;
            const dl = Math.hypot(lx, y - (GROUND_Y - 35));
            if (dl < 3) l = 0.99;
            else if (dl < 18) l = Math.max(l, (1 - dl / 18) ** 2 * 0.65);
          } else if (isBoss) {
            if (Math.abs(lx) <= 3 && y >= GROUND_Y - 32) l = 0.09;
            const dtc = Math.hypot(lx, y - (GROUND_Y - 35));
            if (dtc < 3.5) l = 0.99;
            else if (dtc < 20) l = Math.max(l, (1 - dtc / 20) ** 2 * (0.72 + Math.sin(elapsed * 10 + cell) * 0.08));
          }
          lum[row + x] = Math.max(0, Math.min(1, l));
        }
      }

      if (isRain) {
        for (const r of RAIN) {
          const rx = ((((r.x - elapsed * 65 * r.spd) % (W + 30)) + (W + 30)) % (W + 30)) - 15;
          const ry = (r.y + elapsed * 145 * r.spd) % GROUND_Y;
          for (let k = 0; k < r.len; k += 1) {
            const px0 = Math.round(rx - k * 0.35);
            const py0 = Math.round(ry + k);
            if (px0 >= 0 && px0 < W && py0 >= 0 && py0 < GROUND_Y) lum[py0 * W + px0] = 0.92;
          }
        }
      }

      for (const sp of SPARKS) {
        const px0 = Math.round((((sp.x - scrollDist * 0.5 + Math.sin(elapsed * 1.4 + sp.ph) * 6) % W) + W) % W);
        const py0 = Math.round(
          isBoss
            ? (((sp.y - elapsed * 18) % GROUND_Y) + GROUND_Y) % GROUND_Y
            : sp.y + Math.cos(elapsed * 1.6 + sp.ph) * 5,
        );
        if (py0 > 12 && py0 < GROUND_Y - 4 && Math.sin(elapsed * 3 + sp.ph) > 0.38) {
          lum[py0 * W + px0] = 0.99;
        }
      }

      // Estrada / terreno
      for (let y = GROUND_Y; y < H; y += 1) {
        const dy = y - GROUND_Y;
        const row = y * W;
        for (let x = 0; x < W; x += 1) {
          const gx = Math.floor(x + scrollDist);
          const l =
            dy === 0
              ? 0.04
              : dy < 6
                ? st.id === "luar"
                  ? gx % 10 === 0
                    ? 0.08
                    : 0.52
                  : 0.56 - dy * 0.05
                : dy < 20
                  ? (gx + Math.floor(dy / 5) * 9) % 18 === 0 || dy % 5 === 0
                    ? 0.15
                    : 0.32
                  : Math.max(0.03, 0.16 - (dy - 20) * 0.006);
          lum[row + x] = l;
        }
      }

      // Axolote herói + espírito luminoso de foco
      const heroX = 112;
      const stepFrame = cur.playing && !reducedMotion ? Math.floor(elapsed * 6.5) % 2 : 0;
      const bob = cur.playing && !reducedMotion ? (stepFrame === 0 ? -1 : 0) : Math.round(Math.sin(elapsed * 2.2) * 0.5);
      const heroTopY = GROUND_Y - 7 + bob;

      for (let dx = -6; dx <= 6; dx += 1) lum[(GROUND_Y + 1) * W + (heroX + dx)] = 0.02;
      if (cur.playing && !reducedMotion) {
        for (let d = 0; d < 3; d += 1) {
          const p = (elapsed * 2.4 + d * 0.33) % 1;
          const dx = Math.round(heroX - 8 - p * 16);
          const dy = Math.round(GROUND_Y - 1 - Math.sin(p * Math.PI) * 4);
          if (dx > 0 && dy > 0) lum[dy * W + dx] = 0.85 * (1 - p);
        }
      }

      const compX = Math.round(heroX - 18 + Math.sin(elapsed * 2.6) * 3);
      const compY = Math.round(heroTopY - 6 + Math.cos(elapsed * 3.4) * 2.5);
      for (let dy = -4; dy <= 4; dy += 1) {
        for (let dx = -4; dx <= 4; dx += 1) {
          const dd = Math.hypot(dx, dy);
          if (dd < 4.5 && compX + dx >= 0 && compX + dx < W && compY + dy >= 0 && compY + dy < GROUND_Y) {
            lum[(compY + dy) * W + (compX + dx)] = Math.max(
              lum[(compY + dy) * W + (compX + dx)],
              dd < 1.5 ? 1.0 : (1 - dd / 4.5) * 0.65,
            );
          }
        }
      }

      const body = AXO_WALK[stepFrame];
      const hatSprite = HAT_SPRITES[cur.hat] ?? HAT_SPRITES.capelo;
      const skinL = SKIN_LUM[cur.skin] ?? SKIN_LUM.rosa;
      const plot = (x: number, y: number, v: number, outline: boolean) => {
        if (x < 0 || x >= W || y < 0 || y >= H) return;
        if (outline) {
          for (const [ox, oy] of [
            [-1, 0],
            [1, 0],
            [0, -1],
            [0, 1],
          ] as const) {
            const nx = x + ox;
            const ny = y + oy;
            if (nx >= 0 && nx < W && ny >= 0 && ny < H) lum[ny * W + nx] = 0.0;
          }
        }
        lum[y * W + x] = v;
      };
      for (let r = 0; r < hatSprite.length; r += 1)
        for (let c = 0; c < hatSprite[r].length; c += 1)
          if (hatSprite[r][c] !== ".") plot(heroX - 5 + c, heroTopY - 3 + r, 0, true);
      for (let r = 0; r < body.length; r += 1)
        for (let c = 0; c < body[r].length; c += 1)
          if (body[r][c] !== ".") plot(heroX - 6 + c, heroTopY + r, 0, true);
      for (let r = 0; r < body.length; r += 1)
        for (let c = 0; c < body[r].length; c += 1) {
          const ch = body[r][c];
          if (ch !== ".") plot(heroX - 6 + c, heroTopY + r, ch === "3" ? skinL.body : ch === "2" ? skinL.gill : 0.02, false);
        }
      for (let r = 0; r < hatSprite.length; r += 1)
        for (let c = 0; c < hatSprite[r].length; c += 1) {
          const ch = hatSprite[r][c];
          if (ch !== ".") plot(heroX - 5 + c, heroTopY - 3 + r, ch === "3" ? 0.96 : ch === "2" ? 0.62 : 0.04, false);
        }

      // Passe final Ordered Bayer 4x4 -> 4 cores da fase
      const p32 = [
        packRGBA(livePal[0]),
        packRGBA(livePal[1]),
        packRGBA(livePal[2]),
        packRGBA(livePal[3]),
      ];
      for (let y = 0; y < H; y += 1) {
        const row = y * W;
        const by = (y & 3) << 2;
        for (let x = 0; x < W; x += 1) {
          const q = Math.max(0, Math.min(3, Math.round((lum[row + x] + BAYER4[by | (x & 3)] * 0.34) * 3)));
          px[row + x] = p32[q];
        }
      }
      ctx.putImageData(img, 0, 0);

      if (!reducedMotion) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => cancelAnimationFrame(rafId);
  }, []);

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

/** Mini rosto pixel art do Axolote para o emblema do HUD de jogo. */
export function PixelHeroFace({
  stageId,
  skin = "rosa",
  hat = "capelo",
  className,
}: {
  stageId: GameStageId;
  skin?: Skin;
  hat?: Hat;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ctx = el.getContext("2d");
    if (!ctx) return;
    const img = ctx.createImageData(15, 12);
    const px = new Uint32Array(img.data.buffer);
    const p32 = getGameStage(stageId).pixel.map(packRGBA);
    const hatSprite = HAT_SPRITES[hat] ?? HAT_SPRITES.capelo;
    const skinQ = skin === "melanoide" ? 1 : skin === "selvagem" ? 2 : 3;
    const gillQ = skin === "melanoide" ? 3 : 2;
    const put = (x: number, y: number, q: number) => {
      if (x >= 0 && x < 15 && y >= 0 && y < 12) px[y * 15 + x] = p32[q];
    };
    for (let r = 0; r < 5; r += 1) {
      for (let c = 0; c < AXO_WALK[0][r].length; c += 1) {
        const ch = AXO_WALK[0][r][c];
        if (ch !== ".") put(1 + c, 4 + r, ch === "3" ? skinQ : ch === "2" ? gillQ : 0);
      }
    }
    for (let r = 0; r < hatSprite.length; r += 1) {
      for (let c = 0; c < hatSprite[r].length; c += 1) {
        const ch = hatSprite[r][c];
        if (ch !== ".") put(2 + c, 1 + r, ch === "3" ? 3 : ch === "2" ? 2 : 0);
      }
    }
    ctx.putImageData(img, 0, 0);
  }, [stageId, skin, hat]);

  return <canvas ref={ref} width={15} height={12} aria-hidden="true" className={clsx("pixel-canvas", className)} />;
}
