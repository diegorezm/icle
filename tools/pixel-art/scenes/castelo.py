"""
Biome 4-1: Muralha do Chefe (Dusk Eclipse / Cozy Burgundy & Warm Torchlight)

Locked 24-color palette — dramatic yet calm and eye-friendly (no harsh neon).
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
    # Obsidian & twilight ink (3)
    "ink_void": "#170f18",
    "ink_plum": "#261826",
    "basalt_dark": "#382633",
    # Calm dusk burgundy/plum sky (5)
    "sky_top": "#2d1a2b",
    "sky_mid": "#4a2838",
    "sky_low": "#6e3b45",
    "cloud_dark": "#572e3c",
    "cloud_lit": "#8c4f55",
    # Distant spires & peaks (2)
    "far_spire": "#301d2c",
    "far_rim": "#4f2d3c",
    # Castle masonry & basalt ramparts (4)
    "stone_dark": "#42333d",
    "stone_mid": "#5e4c56",
    "stone_lit": "#826e75",
    "stone_hi": "#a89294",
    # Crimson guild banners & dark wood (4)
    "banner_dark": "#6b2d38",
    "banner_mid": "#96434c",
    "banner_lit": "#ba6364",
    "iron_dark": "#2b2029",
    # Warm torchlight, embers & eclipse gold (6)
    "ember_deep": "#b0553c",
    "ember_mid": "#d98245",
    "torch_gold": "#ebb657",
    "torch_cream": "#fae3b0",
    "eclipse_core": "#1c121f",
    "rose_dusk": "#c47d78",
}


def _draw_spire(c: PixelCanvas, cx: int, base_y: int, h: int, w: int) -> None:
    top_y = base_y - h
    # Pointed roof
    roof_h = max(10, h // 3)
    for dy in range(roof_h):
        span = int((dy / max(1, roof_h)) * (w // 2 + 2))
        c.hline(cx - span, cx + span, top_y + dy, "far_spire")
        if span > 1:
            c.px(cx + span, top_y + dy, "far_rim")
    # Tower shaft
    c.rect(cx - w // 2, top_y + roof_h, w, h - roof_h, "far_spire")
    c.vline(cx + w // 2, top_y + roof_h, base_y - 1, "far_rim")
    # Tiny distant amber slit window
    c.rect(cx - 1, top_y + roof_h + 6, 2, 5, "ember_mid")


def _draw_torch_sconce(c: PixelCanvas, cx: int, y_flame: int) -> None:
    c.dither_glow(cx, y_flame, 3, 14, "ember_mid", only_empty=True)
    # Iron bracket
    c.rect(cx - 1, y_flame + 3, 3, 8, "iron_dark")
    c.hline(cx - 2, cx + 2, y_flame + 3, "stone_lit")
    # Crisp pixel flame
    c.rect(cx - 2, y_flame - 1, 5, 4, "ember_deep")
    c.rect(cx - 1, y_flame - 3, 3, 5, "ember_mid")
    c.rect(cx - 1, y_flame - 2, 3, 3, "torch_gold")
    c.px(cx, y_flame - 1, "torch_cream")
    c.px(cx, y_flame - 4, "torch_gold")


def _draw_banner(c: PixelCanvas, cx: int, top_y: int) -> None:
    # Horizontal iron rod
    c.hline(cx - 5, cx + 5, top_y, "stone_lit")
    c.px(cx - 6, top_y, "torch_gold")
    c.px(cx + 6, top_y, "torch_gold")
    # Swallowtail banner
    c.rect(cx - 4, top_y + 1, 9, 15, "banner_mid")
    c.vline(cx - 4, top_y + 1, top_y + 16, "banner_dark")
    c.vline(cx + 4, top_y + 1, top_y + 15, "banner_lit")
    # Swallowtail notch
    c.clear_px(cx, top_y + 15)
    c.clear_px(cx - 1, top_y + 15)
    c.clear_px(cx + 1, top_y + 15)
    c.clear_px(cx, top_y + 14)
    # Golden guild diamond emblem
    c.px(cx, top_y + 5, "torch_gold")
    c.hline(cx - 1, cx + 1, top_y + 6, "torch_gold")
    c.px(cx, top_y + 6, "torch_cream")
    c.px(cx, top_y + 7, "torch_gold")


def build() -> tuple[dict, dict[str, np.ndarray]]:
    # 00_sky.png — Calm dusk plum-burgundy sky + solar eclipse ring on upper right
    sky = PixelCanvas(PALETTE, wrap_x=False)
    sky.sky_gradient(0, GROUND_Y + 4, ["sky_top", "sky_mid", "sky_low"], dither_band=16, matrix=BAYER2)

    # Solar eclipse at (268, 34) — outside timer zone (x:64..256)
    ex, ey = 268, 34
    sky.dither_glow(ex, ey, 14, 28, "rose_dusk")
    sky.circle(ex, ey, 12, "torch_gold")
    sky.circle(ex, ey, 11, "torch_cream")
    sky.circle(ex, ey, 9, "eclipse_core")
    # Subtle eclipse diamond flare on upper-left rim
    sky.hline(ex - 12, ex - 6, ey - 7, "torch_cream")
    sky.vline(ex - 9, ey - 10, ey - 4, "torch_cream")

    # 01_far_bg.png — Distant jagged peaks, gothic castle spires & dusk clouds (tileable)
    far = PixelCanvas(PALETTE, wrap_x=True)
    for cx, cy in [(34, 34), (108, 72), (222, 68), (296, 56)]:
        puffs = [(-12, 1, 7, 3), (-3, -1, 9, 4), (7, 0, 8, 3), (14, 1, 5, 2)]
        for dx, dy, rx, ry in puffs:
            far.ellipse(cx + dx, cy + dy + 1, rx, ry, "cloud_dark")
        for dx, dy, rx, ry in puffs:
            far.ellipse(cx + dx, cy + dy, rx, max(1, ry - 1), "cloud_lit")
        far.hline(cx - 17, cx + 17, cy + 3, "cloud_dark")

    tau = 2.0 * math.pi / CANVAS_W
    for x in range(CANVAS_W):
        m = int(104 - 14 * math.sin(x * tau * 2 + 0.3) - 8 * math.cos(x * tau * 5))
        for y in range(m, GROUND_Y):
            far.px(x, y, "far_rim" if y < m + 2 else "far_spire")

    _draw_spire(far, 58, GROUND_Y - 12, 46, 12)
    _draw_spire(far, 74, GROUND_Y - 12, 34, 10)
    _draw_spire(far, 202, GROUND_Y - 12, 52, 14)
    _draw_spire(far, 222, GROUND_Y - 12, 36, 10)

    # 02_mid_bg.png — Castle rampart battlements, gothic arches, banners & torches (tileable)
    mid = PixelCanvas(PALETTE, wrap_x=True)
    # Main curtain wall behind walkway
    wall_top = GROUND_Y - 30
    mid.rect(0, wall_top, CANVAS_W, 30, "stone_dark")
    # Crenellations (merlons every 20px)
    for mx in range(0, CANVAS_W, 20):
        mid.rect(mx, wall_top - 8, 12, 8, "stone_mid")
        mid.hline(mx, mx + 11, wall_top - 8, "stone_hi")
        mid.vline(mx, wall_top - 8, wall_top - 1, "stone_lit")
        mid.vline(mx + 11, wall_top - 7, wall_top - 1, "ink_plum")
    # Horizontal stone cornice
    mid.hline(0, CANVAS_W - 1, wall_top, "stone_lit")
    mid.hline(0, CANVAS_W - 1, wall_top + 1, "ink_plum")

    # Masonry brick courses
    for row_idx, ry in enumerate((wall_top + 6, wall_top + 13, wall_top + 20)):
        mid.hline(0, CANVAS_W - 1, ry, "basalt_dark")
        off = (row_idx % 2) * 10
        for bx in range(off, CANVAS_W, 20):
            mid.vline(bx, ry, ry + 6, "basalt_dark")

    # Tall watchtower buttress with masonry, gothic window & arched portcullis gate (x: 154..194)
    tx = 154
    mid.rect(tx, wall_top - 26, 40, 56, "stone_mid")
    mid.vline(tx, wall_top - 26, GROUND_Y - 1, "ink_void")
    mid.vline(tx + 39, wall_top - 26, GROUND_Y - 1, "ink_void")
    mid.vline(tx + 1, wall_top - 25, GROUND_Y - 1, "stone_lit")
    # Masonry stone courses on watchtower
    for idx_r, ry in enumerate(range(wall_top - 20, GROUND_Y - 2, 7)):
        mid.hline(tx + 1, tx + 38, ry, "stone_dark")
        off_t = (idx_r % 2) * 8
        for bx in range(tx + 5 + off_t, tx + 36, 14):
            mid.vline(bx, ry, min(GROUND_Y - 1, ry + 6), "stone_dark")
    for bm in range(tx - 2, tx + 40, 10):
        mid.rect(bm, wall_top - 32, 6, 6, "stone_lit")
        mid.hline(bm, bm + 5, wall_top - 32, "stone_hi")
    # Gothic pointed glowing window
    wx, wy = tx + 16, wall_top - 16
    mid.rect(wx - 1, wy - 1, 10, 17, "ink_void")
    mid.rect(wx, wy + 3, 8, 12, "ember_mid")
    mid.rect(wx + 1, wy + 4, 6, 10, "torch_gold")
    mid.rect(wx + 2, wy + 5, 4, 8, "torch_cream")
    mid.polygon([(wx, wy + 3), (wx + 4, wy - 2), (wx + 7, wy + 3)], "torch_gold")
    mid.vline(wx + 4, wy, wy + 14, "ink_void")
    mid.hline(wx, wx + 7, wy + 8, "ink_void")
    # Arched fortress gate with iron portcullis bars at base of watchtower
    gx, gy = tx + 12, GROUND_Y - 18
    mid.rect(gx - 1, gy, 18, 18, "ink_void")
    mid.ellipse(gx + 8, gy + 2, 8, 4, "ink_void")
    mid.rect(gx, gy + 2, 16, 16, "ink_plum")
    for bar_x in range(gx + 3, gx + 15, 4):
        mid.vline(bar_x, gy, GROUND_Y - 1, "iron_dark")
        mid.px(bar_x, gy + 4, "stone_lit")
    for bar_y in (gy + 6, gy + 12):
        mid.hline(gx, gx + 15, bar_y, "iron_dark")

    # Banners & wall torches
    _draw_banner(mid, 66, wall_top + 4)
    _draw_banner(mid, 266, wall_top + 4)
    _draw_torch_sconce(mid, 32, wall_top + 7)
    _draw_torch_sconce(mid, 126, wall_top + 7)
    _draw_torch_sconce(mid, 224, wall_top + 7)
    _draw_torch_sconce(mid, 304, wall_top + 7)

    # 03_ground_water.png — Heavy basalt rampart walkway (exact 16 x 20px = 320px seamless)
    ground = PixelCanvas(PALETTE, wrap_x=True)
    ground.hline(0, CANVAS_W - 1, GROUND_Y, "ink_void")
    ground.rect(0, GROUND_Y + 1, CANVAS_W, 18, "stone_dark")
    for row_idx, ry in enumerate((GROUND_Y + 1, GROUND_Y + 7, GROUND_Y + 13)):
        off = (row_idx % 2) * 10
        for i in range(CANVAS_W // 20):
            sx = i * 20 + off
            ground.rect(sx, ry, 18, 5, "stone_mid")
            ground.hline(sx + 1, sx + 16, ry, "stone_lit")
            ground.hline(sx, sx + 17, ry + 4, "basalt_dark")
            ground.vline(sx + 18, ry, ry + 4, "ink_void")

    # Deep fortress stone foundation (y: 157..179)
    ground.hline(0, CANVAS_W - 1, GROUND_Y + 19, "ink_void")
    ground.dither_rect(0, GROUND_Y + 20, CANVAS_W, 6, "basalt_dark", "ink_plum", ratio=0.5)
    ground.rect(0, GROUND_Y + 26, CANVAS_W, CANVAS_H - (GROUND_Y + 26), "ink_plum")
    ground.dither_rect(0, GROUND_Y + 34, CANVAS_W, CANVAS_H - (GROUND_Y + 34), "ink_plum", "ink_void", ratio=0.65)

    # 04_props.png — Standing iron braziers & stone shields along rampart (tileable)
    props = PixelCanvas(PALETTE, wrap_x=True)
    for bx in (94, 248):
        props.dither_glow(bx, GROUND_Y - 12, 3, 10, "ember_mid", only_empty=True)
        # Brazier tripod & bowl
        props.line(bx - 3, GROUND_Y - 1, bx - 1, GROUND_Y - 7, "iron_dark")
        props.line(bx + 3, GROUND_Y - 1, bx + 1, GROUND_Y - 7, "iron_dark")
        props.rect(bx - 4, GROUND_Y - 10, 9, 3, "iron_dark")
        props.hline(bx - 3, bx + 3, GROUND_Y - 10, "stone_lit")
        # Glowing coals
        props.hline(bx - 3, bx + 3, GROUND_Y - 11, "ember_deep")
        props.hline(bx - 2, bx + 2, GROUND_Y - 12, "torch_gold")
        props.px(bx, GROUND_Y - 13, "torch_cream")

    # 05_ambient_fx.png — 4-frame mathematically seamless rising embers & torch flicker
    fx_frames = 4
    fx = PixelCanvas(PALETTE, w=CANVAS_W * fx_frames, h=CANVAS_H, wrap_x=False)
    # Vertical ember band y: 74..134 (height 60 = 4 frames * 15px) -> zero snap across frame 3 -> 0
    ember_band_top = 74
    ember_band_h = 60
    embers = [
        (32, 10), (68, 28), (96, 44), (128, 18), (168, 52),
        (208, 34), (248, 6), (288, 40), (308, 22), (144, 48),
    ]
    torch_xs = [32, 126, 224, 304]
    for f in range(fx_frames):
        ox = f * CANVAS_W
        phase = f * (math.pi / 2.0)
        for i, (ex0, ey_rel) in enumerate(embers):
            y = ember_band_top + ((ey_rel - f * 15) % ember_band_h)
            x = (ex0 + int(round(math.sin(phase + i) * 2))) % CANVAS_W
            col = "torch_cream" if (f + i) % 3 == 0 else ("torch_gold" if (f + i) % 2 == 0 else "ember_mid")
            fx.px(ox + x, y, col)
        # Torch flame tip flicker
        for i, tx0 in enumerate(torch_xs):
            flicker_dx = -1 if (f + i) % 2 == 0 else 1
            fx.px(ox + tx0 + flicker_dx, wall_top + 2, "torch_cream")
            fx.px(ox + tx0, wall_top + 1, "torch_gold")

    layers = {
        "00_sky.png": sky.buf,
        "01_far_bg.png": far.buf,
        "02_mid_bg.png": mid.buf,
        "03_ground_water.png": ground.buf,
        "04_props.png": props.buf,
        "05_ambient_fx.png": fx.buf,
    }

    scene_meta = {
        "id": "castelo",
        "order": 4,
        "code": "4-1",
        "name": "Muralha do Chefe",
        "short": "Castelo",
        "description": "Eclipse crepuscular, muralhas de basalto, estandartes e tochas acesas.",
        "mood": "sunset",
        "weather": "boss",
        "tier": "store",
        "tag": "Épico",
        "tileBg": "#6e3b45",
        "icon": "castle",
        "canvas": {"width": CANVAS_W, "height": CANVAS_H},
        "timer_safe_zone": TIMER_SAFE_ZONE,
        "timer_style": {
            "fg": PALETTE["torch_cream"],
            "shadow": PALETTE["ink_void"],
            "accent": PALETTE["torch_gold"],
        },
        "character_anchor": {
            "x": 112,
            "y": GROUND_Y,
            "behavior": "walk",
            "safe_zone": {"x": 88, "y": 102, "w": 64, "h": 40},
        },
        "preview_palette_4": [
            list(hex_to_rgb(PALETTE["ink_void"])),
            list(hex_to_rgb(PALETTE["sky_low"])),
            list(hex_to_rgb(PALETTE["ember_mid"])),
            list(hex_to_rgb(PALETTE["torch_cream"])),
        ],
        "palette": list(PALETTE.values()),
        "layers": [
            {"id": "sky", "file": "00_sky.png", "parallax": 0.0, "behind_timer": True},
            {"id": "far_bg", "file": "01_far_bg.png", "parallax": 0.14, "behind_timer": True},
            {"id": "mid_bg", "file": "02_mid_bg.png", "parallax": 0.48, "behind_timer": False},
            {"id": "ground_water", "file": "03_ground_water.png", "parallax": 1.0, "behind_timer": False},
            {"id": "props", "file": "04_props.png", "parallax": 1.0, "behind_timer": False},
            {
                "id": "ambient_fx",
                "file": "05_ambient_fx.png",
                "parallax": 0.25,
                "behind_timer": False,
                "frames": fx_frames,
                "fps": 5,
                "foreground": True,
            },
        ],
    }

    return scene_meta, layers
