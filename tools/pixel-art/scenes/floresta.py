"""
Biome 1-1: Floresta da Guilda (Day / Cozy Sage & Warm Timber)

Locked 24-color palette matching Step 1 contract.
Native grid: 320x180, GROUND_Y = 138, seamless horizontal parallax.
"""

from __future__ import annotations

import math
import numpy as np

from contract import (
    BAYER2,
    CANVAS_H,
    CANVAS_W,
    GROUND_Y,
    TIMER_SAFE_ZONE,
    PixelCanvas,
    hex_to_rgb,
)

PALETTE: dict[str, str] = {
    # Ink & deep shadow (3)
    "ink_deep": "#1e1a24",
    "ink_soft": "#2d2633",
    "slate_shadow": "#403647",
    # Calm sky & clouds — timer zone (5)
    "sky_top": "#6f9ca8",
    "sky_mid": "#8bb3b8",
    "sky_horizon": "#b0ccc5",
    "cloud_shade": "#c7d6cb",
    "cloud_lit": "#dde6d5",
    # Far mountains & pine ridges (3)
    "far_base": "#3a5557",
    "far_pine": "#48666a",
    "far_ridge": "#597a7e",
    # Midground foliage (4)
    "foliage_dark": "#2f4a3c",
    "foliage_mid": "#496b4a",
    "foliage_lit": "#6f9157",
    "foliage_hi": "#98b36d",
    # Timber, guild cottage & stone road (5)
    "wood_dark": "#523a31",
    "wood_mid": "#7a5847",
    "earth_mid": "#a37c63",
    "stone_mid": "#8f887d",
    "stone_lit": "#c9a982",
    # Cozy accents, lanterns & brook (4)
    "warm_cream": "#f0e1c2",
    "warm_gold": "#e6b84c",
    "cozy_rose": "#cc7a7c",
    "brook_teal": "#659ea3",
}


def _draw_cloud(c: PixelCanvas, cx: int, cy: int, scale: int = 1) -> None:
    puffs = [
        (-12 * scale, 2, 7 * scale, 4 * scale),
        (-4 * scale, -2 * scale, 9 * scale, 6 * scale),
        (6 * scale, -1 * scale, 8 * scale, 5 * scale),
        (14 * scale, 2, 6 * scale, 4 * scale),
    ]
    for dx, dy, rx, ry in puffs:
        c.ellipse(cx + dx, cy + dy + 2, rx, ry, "cloud_shade")
    for dx, dy, rx, ry in puffs:
        c.ellipse(cx + dx, cy + dy, rx, max(2, ry - 1), "cloud_lit")
    # Crisp flat cloud underside
    c.rect(cx - 18 * scale, cy + 4 * scale, 36 * scale, 2, "cloud_shade")


def _draw_pine(c: PixelCanvas, cx: int, base_y: int, height: int, width: int) -> None:
    # Trunk
    tw = max(3, width // 5)
    th = max(6, height // 4)
    c.rect(cx - tw // 2, base_y - th, tw, th, "wood_dark")
    c.vline(cx - tw // 2, base_y - th, base_y - 1, "ink_soft")
    if tw >= 4:
        c.vline(cx + tw // 2 - 1, base_y - th + 1, base_y - 2, "wood_mid")

    # 4 tiered pine boughs with crisp directional lighting (sun from upper-right)
    tiers = 4
    canopy_top = base_y - height
    canopy_h = height - th + 4
    for t in range(tiers):
        t_top = canopy_top + int(t * canopy_h * 0.22)
        t_bot = canopy_top + int((t + 1.45) * canopy_h * 0.24)
        half_w = int(width * (0.28 + t * 0.19))
        for y in range(t_top, min(base_y - 2, t_bot + 1)):
            frac = (y - t_top) / max(1, t_bot - t_top)
            span = max(1, int(half_w * frac))
            for dx in range(-span, span + 1):
                # Subtle serrated edge
                if abs(dx) == span and (y % 3 == 0):
                    continue
                if dx > span * 0.25 and frac < 0.72:
                    col = "foliage_hi" if (dx > span * 0.58 and frac < 0.45) else "foliage_lit"
                elif dx < -span * 0.35 or frac > 0.82:
                    col = "foliage_dark"
                else:
                    col = "foliage_mid"
                c.px(cx + dx, y, col)
            # Dark shadow notch under each tier
            if y == t_bot and t < tiers - 1:
                for dx in range(-span + 1, span):
                    if (dx + t) % 2 == 0:
                        c.px(cx + dx, y, "ink_soft")
    # Crisp tip
    c.px(cx, canopy_top - 1, "foliage_lit")


def _draw_cottage(c: PixelCanvas, x0: int, base_y: int) -> None:
    """Cozy guild study cottage with pitched roof, glowing window, and chimney."""
    w, wall_h = 44, 22
    wall_top = base_y - wall_h

    # Chimney behind roof
    ch_x = x0 + 30
    c.rect(ch_x, wall_top - 20, 7, 16, "stone_mid")
    c.rect(ch_x + 1, wall_top - 19, 3, 14, "stone_lit")
    c.rect(ch_x - 1, wall_top - 21, 9, 2, "ink_soft")
    # Gentle pixel smoke puffs
    c.ellipse(ch_x + 4, wall_top - 26, 3, 2, "cloud_lit")
    c.ellipse(ch_x + 8, wall_top - 32, 4, 2, "cloud_lit", dither_ratio=0.75)
    c.ellipse(ch_x + 13, wall_top - 37, 3, 2, "cloud_shade", dither_ratio=0.55)

    # Plaster & timber walls
    c.rect(x0, wall_top, w, wall_h, "stone_lit")
    c.rect(x0, wall_top, w, 3, "earth_mid")  # eave shadow
    c.rect(x0, base_y - 4, w, 4, "stone_mid")  # stone foundation
    # Timber framing
    for vx in (x0, x0 + 14, x0 + 29, x0 + w - 2):
        c.rect(vx, wall_top, 2, wall_h, "wood_dark")
    c.rect(x0, wall_top + 10, w, 2, "wood_mid")
    c.rect(x0, wall_top, w, 1, "ink_deep")

    # Arched wooden door
    dx = x0 + 4
    c.rect(dx, base_y - 13, 8, 13, "wood_dark")
    c.rect(dx + 1, base_y - 12, 6, 11, "wood_mid")
    c.vline(dx + 4, base_y - 12, base_y - 2, "wood_dark")
    c.px(dx + 6, base_y - 6, "warm_gold")  # doorknob

    # Warm glowing guild window (with cross mullions)
    wx, wy = x0 + 18, wall_top + 5
    c.rect(wx - 1, wy - 1, 11, 10, "wood_dark")
    c.rect(wx, wy, 9, 8, "warm_gold")
    c.rect(wx + 1, wy + 1, 7, 6, "warm_cream")
    c.vline(wx + 4, wy, wy + 7, "wood_dark")
    c.hline(wx, wx + 8, wy + 4, "wood_dark")
    # Flower box under window
    c.rect(wx - 1, wy + 9, 11, 2, "wood_mid")
    c.px(wx + 1, wy + 8, "cozy_rose")
    c.px(wx + 4, wy + 8, "foliage_hi")
    c.px(wx + 7, wy + 8, "cozy_rose")

    # Second cozy small window
    wx2, wy2 = x0 + 33, wall_top + 6
    c.rect(wx2 - 1, wy2 - 1, 7, 7, "wood_dark")
    c.rect(wx2, wy2, 5, 5, "warm_gold")
    c.rect(wx2 + 1, wy2 + 1, 3, 3, "warm_cream")
    c.vline(wx2 + 2, wy2, wy2 + 4, "wood_dark")

    # Pitched shingle roof (cozy rose/wood blend)
    roof_h = 15
    cx = x0 + w // 2
    for dy in range(roof_h):
        span = int((dy + 2) * (w * 0.62) / roof_h)
        y = wall_top - roof_h + dy + 2
        c.hline(cx - span, cx + span, y, "wood_dark")
        for rx in range(cx - span + 2, cx + span - 1):
            is_tile_edge = (rx + (dy // 3) * 2) % 4 == 0 or dy % 3 == 0
            if rx > cx:
                c.px(rx, y, "wood_mid" if is_tile_edge else "cozy_rose")
            else:
                c.px(rx, y, "ink_soft" if is_tile_edge else "wood_mid")
        c.px(cx - span, y, "ink_deep")
        c.px(cx + span, y, "ink_deep")
    # Roof ridge
    c.hline(cx - 2, cx + 2, wall_top - roof_h + 1, "ink_deep")
    c.hline(cx - 1, cx + 1, wall_top - roof_h + 2, "warm_cream")


def _draw_lantern_post(c: PixelCanvas, x: int, base_y: int) -> None:
    # Subtle warm Bayer halo behind lantern
    c.dither_glow(x + 4, base_y - 22, 2, 10, "warm_gold", only_empty=True)
    # Post & crossarm
    c.rect(x - 1, base_y - 27, 2, 27, "wood_dark")
    c.vline(x, base_y - 26, base_y - 1, "wood_mid")
    c.hline(x - 1, x + 5, base_y - 26, "wood_dark")
    c.px(x + 1, base_y - 25, "wood_mid")
    # Hanging lantern
    c.px(x + 4, base_y - 25, "ink_deep")
    c.rect(x + 3, base_y - 24, 3, 1, "ink_deep")
    c.rect(x + 3, base_y - 23, 3, 3, "warm_gold")
    c.px(x + 4, base_y - 22, "warm_cream")
    c.rect(x + 3, base_y - 20, 3, 1, "ink_deep")


def _draw_bush(c: PixelCanvas, cx: int, base_y: int, rx: int, ry: int, flowers: bool = False) -> None:
    c.ellipse(cx, base_y - ry // 2, rx, ry, "foliage_dark")
    c.ellipse(cx + 1, base_y - ry // 2 - 1, max(2, rx - 1), max(2, ry - 1), "foliage_mid")
    c.ellipse(cx + 2, base_y - ry // 2 - 2, max(1, rx - 3), max(1, ry - 2), "foliage_lit")
    c.px(cx + 2, base_y - ry - 1, "foliage_hi")
    if flowers:
        c.px(cx - rx // 2, base_y - ry // 2, "cozy_rose")
        c.px(cx + rx // 3, base_y - ry // 2 - 1, "warm_gold")
        c.px(cx, base_y - ry // 2 + 1, "warm_cream")


def build() -> tuple[dict, dict[str, np.ndarray]]:
    # 00_sky.png — Calm Bayer 2x2 gradient keeping timer zone clean & readable
    sky = PixelCanvas(PALETTE, wrap_x=False)
    sky.sky_gradient(0, GROUND_Y + 6, ["sky_top", "sky_mid", "sky_horizon"], dither_band=16, matrix=BAYER2)
    # Soft warm sun off-center right (outside timer zone x:64..256)
    sun_x, sun_y = 278, 30
    sky.dither_glow(sun_x, sun_y, 11, 26, "cloud_lit")
    sky.circle(sun_x, sun_y, 9, "warm_cream")
    sky.circle(sun_x - 1, sun_y - 1, 6, "cloud_lit")

    # 01_far_bg.png — Distant misty clouds + rolling mountain & pine silhouettes (tileable)
    far = PixelCanvas(PALETTE, wrap_x=True)
    # Clouds positioned gently on the flanks & below timer text so timer stays crystal clear
    _draw_cloud(far, 28, 34, 1)
    _draw_cloud(far, 118, 70, 1)
    _draw_cloud(far, 224, 66, 1)
    _draw_cloud(far, 298, 46, 1)

    # Distant mountain ridge (seamless sin harmonics matching 320px period)
    tau = 2.0 * math.pi / CANVAS_W
    for x in range(CANVAS_W):
        m1 = int(
            98
            - 16 * math.sin(x * tau * 2 + 0.5)
            - 8 * math.cos(x * tau * 3 - 0.3)
            - 4 * math.sin(x * tau * 5)
        )
        for y in range(m1, GROUND_Y):
            col = "far_ridge" if y < m1 + 5 else "far_pine"
            far.px(x, y, col)

        # Closer misty pine ridge with tiny jagged treetops
        m2 = int(
            110
            - 9 * math.sin(x * tau * 3 + 1.9)
            - 5 * math.cos(x * tau * 5)
            - ((x * 7) % 4 == 0) * 2
        )
        for y in range(m2, GROUND_Y):
            col = "far_pine" if y < m2 + 3 else "far_base"
            far.px(x, y, col)

    # 02_mid_bg.png — Guild pine forest, cozy cottage & rustic fence (tileable)
    mid = PixelCanvas(PALETTE, wrap_x=True)
    # Background mid-layer pines
    for px, h, w in [
        (16, 48, 22),
        (46, 56, 26),
        (82, 44, 20),
        (188, 52, 24),
        (218, 60, 28),
        (254, 46, 22),
        (292, 54, 25),
    ]:
        _draw_pine(mid, px, GROUND_Y - 3, h, w)

    # Wooden split-rail fence between pines and cottage
    for fx in range(60, 175, 16):
        mid.rect(fx, GROUND_Y - 12, 2, 10, "wood_dark")
        mid.vline(fx + 1, GROUND_Y - 12, GROUND_Y - 3, "wood_mid")
    mid.rect(60, GROUND_Y - 10, 114, 2, "wood_mid")
    mid.rect(60, GROUND_Y - 6, 114, 2, "wood_dark")

    # Cozy Guild Cottage nestled in the clearing
    _draw_cottage(mid, 116, GROUND_Y - 4)

    # Foreground-edge accent pines & bushes
    _draw_pine(mid, 28, GROUND_Y - 1, 40, 20)
    _draw_pine(mid, 272, GROUND_Y - 1, 44, 22)
    for bx, rx, ry, fl in [
        (68, 10, 5, True),
        (104, 8, 4, False),
        (170, 11, 5, True),
        (238, 12, 6, True),
        (308, 9, 5, False),
    ]:
        _draw_bush(mid, bx, GROUND_Y - 2, rx, ry, flowers=fl)

    # 03_ground_water.png — Grass verge, crystal brook peek, cobblestone road & deep soil (tileable)
    ground = PixelCanvas(PALETTE, wrap_x=True)
    # Calm brook band behind road verge (y: 131..136) — step 16 divides 320 cleanly
    ground.rect(0, GROUND_Y - 6, CANVAS_W, 6, "brook_teal")
    for x in range(0, CANVAS_W, 16):
        ground.hline(x, x + 5, GROUND_Y - 4, "sky_horizon")
        ground.hline(x + 7, x + 10, GROUND_Y - 2, "far_ridge")

    # Lush grass bank top edge (y: 134..138)
    ground.rect(0, GROUND_Y - 3, CANVAS_W, 4, "foliage_mid")
    for x in range(CANVAS_W):
        tuft = (x * 13 + 3) % 5
        ground.px(x, GROUND_Y - 4 if tuft == 0 else GROUND_Y - 3, "foliage_hi" if tuft < 2 else "foliage_lit")
        ground.px(x, GROUND_Y - 1, "foliage_dark")

    # Crisp dark top outline of road surface at GROUND_Y (138)
    ground.hline(0, CANVAS_W - 1, GROUND_Y, "ink_deep")

    # Cobblestone & earth study path (y: 139..156) — exact 20 stones of 16px = 320px seamless wrap
    ground.rect(0, GROUND_Y + 1, CANVAS_W, 18, "earth_mid")
    ground.rect(0, GROUND_Y + 1, CANVAS_W, 3, "stone_lit")
    for row_idx, ry in enumerate((GROUND_Y + 4, GROUND_Y + 9, GROUND_Y + 14)):
        offset = (row_idx % 2) * 8
        for i in range(CANVAS_W // 16):
            sx = i * 16 + offset
            stone_w = 13 if i % 4 != 0 else 12
            ground.rect(sx, ry, stone_w, 4, "stone_mid")
            ground.hline(sx + 1, sx + stone_w - 2, ry, "stone_lit")
            ground.hline(sx, sx + stone_w - 1, ry + 3, "slate_shadow")
            ground.vline(sx + stone_w, ry, ry + 3, "wood_dark")

    # Subsoil & deep cozy earth border (y: 157..179)
    ground.hline(0, CANVAS_W - 1, GROUND_Y + 19, "wood_dark")
    ground.dither_rect(0, GROUND_Y + 20, CANVAS_W, 5, "wood_dark", "ink_soft", ratio=0.5)
    ground.rect(0, GROUND_Y + 25, CANVAS_W, CANVAS_H - (GROUND_Y + 25), "ink_soft")
    ground.dither_rect(0, GROUND_Y + 34, CANVAS_W, CANVAS_H - (GROUND_Y + 34), "ink_soft", "ink_deep", ratio=0.65)
    # Underground pebbles & roots
    for px, py in [(24, 164), (78, 170), (144, 165), (204, 172), (268, 164), (304, 171)]:
        ground.rect(px, py, 4, 2, "slate_shadow")
        ground.px(px + 1, py, "stone_mid")

    # 04_props.png — Cozy roadside lanterns, mushrooms, milestones, wildflowers (tileable)
    props = PixelCanvas(PALETTE, wrap_x=True)
    _draw_lantern_post(props, 88, GROUND_Y)
    _draw_lantern_post(props, 246, GROUND_Y)

    # Mossy guild milestone
    mx = 184
    props.rect(mx, GROUND_Y - 11, 9, 11, "stone_mid")
    props.rect(mx + 1, GROUND_Y - 12, 7, 1, "stone_lit")
    props.rect(mx + 1, GROUND_Y - 10, 6, 8, "stone_lit")
    props.rect(mx + 3, GROUND_Y - 8, 3, 1, "ink_soft")
    props.rect(mx + 2, GROUND_Y - 6, 5, 1, "ink_soft")
    props.px(mx + 1, GROUND_Y - 11, "foliage_lit")
    props.px(mx + 7, GROUND_Y - 10, "foliage_mid")

    # Cute red-capped pixel mushrooms & roadside wildflowers
    for shx in (42, 162, 286):
        props.rect(shx + 1, GROUND_Y - 3, 2, 3, "warm_cream")
        props.rect(shx, GROUND_Y - 5, 4, 2, "cozy_rose")
        props.px(shx + 1, GROUND_Y - 5, "warm_cream")
        props.px(shx, GROUND_Y - 4, "ink_deep")

    for fx, col in [(20, "warm_gold"), (58, "cozy_rose"), (146, "warm_cream"), (214, "warm_gold"), (264, "cozy_rose"), (300, "warm_cream")]:
        props.vline(fx, GROUND_Y - 3, GROUND_Y - 1, "foliage_dark")
        props.px(fx, GROUND_Y - 4, col)
        props.px(fx + 2, GROUND_Y - 2, "foliage_hi")

    # 05_ambient_fx.png — 4-frame looping spritesheet (1280x180) of gentle golden pollen & leaves
    fx_frames = 4
    fx = PixelCanvas(PALETTE, w=CANVAS_W * fx_frames, h=CANVAS_H, wrap_x=False)
    motes = [
        (36, 92, "warm_gold"),
        (74, 118, "warm_cream"),
        (134, 86, "warm_gold"),
        (178, 108, "foliage_hi"),
        (224, 96, "warm_cream"),
        (268, 116, "warm_gold"),
        (304, 88, "foliage_hi"),
        (96, 128, "warm_gold"),
        (206, 126, "warm_cream"),
        (288, 128, "warm_gold"),
    ]
    for f in range(fx_frames):
        ox = f * CANVAS_W
        phase = f * (math.pi / 2.0)
        for i, (mx0, my0, col) in enumerate(motes):
            dx = int(round(math.sin(phase + i * 0.9) * 3))
            dy = int(round(math.cos(phase + i * 1.1) * 2))
            x = (mx0 + dx) % CANVAS_W
            y = my0 + dy
            fx.px(ox + x, y, col)
            # Soft twinkle on alternating frames
            if (f + i) % 2 == 0:
                fx.px(ox + ((x + 1) % CANVAS_W), y, "warm_cream" if col == "warm_gold" else col)

    layers = {
        "00_sky.png": sky.buf,
        "01_far_bg.png": far.buf,
        "02_mid_bg.png": mid.buf,
        "03_ground_water.png": ground.buf,
        "04_props.png": props.buf,
        "05_ambient_fx.png": fx.buf,
    }

    scene_meta = {
        "id": "floresta",
        "order": 1,
        "code": "1-1",
        "name": "Floresta da Guilda",
        "short": "Floresta",
        "description": "Pinheiros ao sol, cabana da guilda e estrada de pedra pelo vale.",
        "mood": "day",
        "weather": "day",
        "tier": "free",
        "tag": "Gratuito",
        "tileBg": "#496b4a",
        "icon": "tree",
        "canvas": {"width": CANVAS_W, "height": CANVAS_H},
        "timer_safe_zone": TIMER_SAFE_ZONE,
        "timer_style": {
            "fg": PALETTE["warm_cream"],
            "shadow": PALETTE["ink_deep"],
            "accent": PALETTE["warm_gold"],
        },
        "character_anchor": {
            "x": 112,
            "y": GROUND_Y,
            "behavior": "walk",
            "safe_zone": {"x": 88, "y": 102, "w": 64, "h": 40},
        },
        "preview_palette_4": [
            list(hex_to_rgb(PALETTE["ink_deep"])),
            list(hex_to_rgb(PALETTE["foliage_mid"])),
            list(hex_to_rgb(PALETTE["foliage_hi"])),
            list(hex_to_rgb(PALETTE["warm_cream"])),
        ],
        "palette": list(PALETTE.values()),
        "layers": [
            {"id": "sky", "file": "00_sky.png", "parallax": 0.0, "behind_timer": True},
            {"id": "far_bg", "file": "01_far_bg.png", "parallax": 0.16, "behind_timer": True},
            {"id": "mid_bg", "file": "02_mid_bg.png", "parallax": 0.45, "behind_timer": False},
            {"id": "ground_water", "file": "03_ground_water.png", "parallax": 1.0, "behind_timer": False},
            {"id": "props", "file": "04_props.png", "parallax": 1.0, "behind_timer": False},
            {
                "id": "ambient_fx",
                "file": "05_ambient_fx.png",
                "parallax": 0.3,
                "behind_timer": False,
                "frames": fx_frames,
                "fps": 3,
                "foreground": True,
            },
        ],
    }

    return scene_meta, layers
