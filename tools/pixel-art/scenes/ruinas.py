"""
Biome 3-1: Ruínas na Chuva (Rainy / Serene Misty Sage & Mossy Limestone)

Locked 24-color rainy sage palette.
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
    # Ink & wet shadows (3)
    "ink_deep": "#162024",
    "ink_soft": "#223036",
    "slate_dark": "#304248",
    # Misty rainy sky (5)
    "sky_top": "#3e5359",
    "sky_mid": "#536b6e",
    "sky_low": "#6e8787",
    "mist_mid": "#8aa39f",
    "mist_lit": "#a8bfba",
    # Distant viaduct & cliffs (2)
    "far_arch": "#465c60",
    "far_base": "#384c50",
    # Mossy limestone columns & ruins (4)
    "stone_dark": "#4d5c5c",
    "stone_mid": "#6f807d",
    "stone_lit": "#94a69e",
    "stone_hi": "#bac7bc",
    # Rain-soaked moss & ferns (4)
    "moss_dark": "#264038",
    "moss_mid": "#3d614e",
    "moss_lit": "#5e8566",
    "moss_hi": "#87ab7c",
    # Wet puddles & rain streaks (3)
    "puddle_dark": "#395259",
    "puddle_lit": "#7ea2a6",
    "rain_drop": "#cfe0db",
    # Sheltered warm shrine lantern (3)
    "amber_dark": "#9e6b36",
    "amber_gold": "#e0ae58",
    "amber_cream": "#f2e5c2",
}


def _draw_column(c: PixelCanvas, cx: int, base_y: int, height: int, broken: bool = False) -> None:
    w = 14
    x0 = cx - w // 2
    top_y = base_y - height
    # Base plinth
    c.rect(x0 - 2, base_y - 5, w + 4, 5, "stone_dark")
    c.rect(x0 - 1, base_y - 4, w + 2, 2, "stone_mid")
    c.hline(x0 - 1, x0 + w, base_y - 5, "stone_lit")
    # Fluted shaft
    for y in range(top_y, base_y - 5):
        if broken and y < top_y + 7:
            # Jagged broken top silhouette
            cut = (y - top_y) * 2
            left = x0 + max(0, 5 - cut)
            right = x0 + w - max(0, 3 - (y - top_y))
        else:
            left, right = x0, x0 + w
        for x in range(left, right):
            rel = x - x0
            if rel in (0, w - 1):
                col = "ink_soft"
            elif rel in (3, 7, 11):
                col = "stone_dark"
            elif rel < 5:
                col = "stone_lit"
            elif rel < 10:
                col = "stone_mid"
            else:
                col = "stone_dark"
            c.px(x, y, col)
    # Intact Doric capital
    if not broken:
        c.rect(x0 - 3, top_y - 4, w + 6, 4, "stone_mid")
        c.hline(x0 - 3, x0 + w + 2, top_y - 4, "stone_hi")
        c.hline(x0 - 2, x0 + w + 1, top_y - 1, "stone_dark")
    # Hanging moss vines
    for vx in (x0 + 2, x0 + 9):
        vlen = 10 + ((cx + vx) % 12)
        for dy in range(vlen):
            c.px(vx + (dy % 2), top_y + 2 + dy, "moss_lit" if dy < vlen // 2 else "moss_dark")


def _draw_arch_shrine(c: PixelCanvas, cx: int, base_y: int) -> None:
    """Ancient stone archway sheltering a warm glowing study lantern."""
    w, h = 42, 46
    x0 = cx - w // 2
    top_y = base_y - h
    # Warm glow inside alcove
    c.dither_glow(cx, base_y - 20, 4, 16, "amber_gold", only_empty=False)
    # Pillars
    c.rect(x0, top_y + 12, 9, h - 12, "stone_mid")
    c.rect(x0 + w - 9, top_y + 12, 9, h - 12, "stone_dark")
    c.vline(x0 + 1, top_y + 12, base_y - 1, "stone_lit")
    c.vline(x0 + w - 2, top_y + 12, base_y - 1, "ink_soft")
    # Arch lintel & crown
    c.rect(x0 - 2, top_y + 4, w + 4, 10, "stone_mid")
    c.hline(x0 - 2, x0 + w + 1, top_y + 4, "stone_hi")
    c.rect(x0 + 4, top_y, w - 8, 5, "stone_lit")
    # Moss blanket over lintel
    for dx in range(0, w, 3):
        mh = 2 + (dx % 4)
        c.vline(x0 + dx, top_y + 3, top_y + 3 + mh, "moss_mid")
        c.px(x0 + dx, top_y + 3, "moss_hi")
    # Hanging sheltered lantern
    c.vline(cx, top_y + 14, top_y + 21, "ink_deep")
    c.rect(cx - 2, top_y + 21, 5, 6, "amber_dark")
    c.rect(cx - 1, top_y + 22, 3, 4, "amber_gold")
    c.px(cx, top_y + 23, "amber_cream")


def build() -> tuple[dict, dict[str, np.ndarray]]:
    # 00_sky.png — Overcast serene sage-mist sky
    sky = PixelCanvas(PALETTE, wrap_x=False)
    sky.sky_gradient(0, GROUND_Y + 4, ["sky_top", "sky_mid", "sky_low", "mist_mid"], dither_band=16, matrix=BAYER2)

    # 01_far_bg.png — Distant misty ruined aqueduct & organic overcast clouds (tileable)
    far = PixelCanvas(PALETTE, wrap_x=True)
    for cx, cy in [(30, 30), (288, 32), (104, 72), (224, 68)]:
        puffs = [(-14, 1, 8, 3), (-4, -1, 10, 4), (7, 0, 8, 4), (16, 1, 6, 3)]
        for dx, dy, rx, ry in puffs:
            far.ellipse(cx + dx, cy + dy + 1, rx, ry, "mist_mid")
        for dx, dy, rx, ry in puffs:
            far.ellipse(cx + dx, cy + dy, rx, max(2, ry - 1), "mist_lit")
        far.hline(cx - 20, cx + 20, cy + 3, "mist_mid")

    # Misty cliff & ancient viaduct arches
    tau = 2.0 * math.pi / CANVAS_W
    for x in range(CANVAS_W):
        ridge = int(102 - 12 * math.sin(x * tau * 2 + 1.1) - 5 * math.cos(x * tau * 4))
        for y in range(ridge, GROUND_Y):
            far.px(x, y, "far_arch" if y < ridge + 6 else "far_base")
    # Distant aqueduct piers & arches
    aq_y = 92
    far.rect(0, aq_y, CANVAS_W, 4, "far_arch")
    for ax in range(0, CANVAS_W, 32):
        far.rect(ax, aq_y + 4, 8, GROUND_Y - (aq_y + 4), "far_base")
        far.rect(ax + 8, aq_y + 4, 24, 5, "far_arch")
        far.circle(ax + 20, aq_y + 13, 8, "sky_low")  # arch cutout vibe (low contrast)
        # Re-fill lower fog softly
        for y in range(aq_y + 13, GROUND_Y):
            far.hline(ax + 12, ax + 28, y, "mist_mid" if y > 122 else "sky_low")

    # 02_mid_bg.png — Fluted columns & sheltered lantern shrine (tileable)
    mid = PixelCanvas(PALETTE, wrap_x=True)
    _draw_column(mid, 38, GROUND_Y - 2, 54, broken=False)
    _draw_column(mid, 90, GROUND_Y - 2, 34, broken=True)
    _draw_arch_shrine(mid, 174, GROUND_Y - 2)
    _draw_column(mid, 246, GROUND_Y - 2, 48, broken=False)
    _draw_column(mid, 294, GROUND_Y - 2, 28, broken=True)

    # Mossy low stone wall connecting ruins — step 16 divides 320 cleanly
    mid.rect(0, GROUND_Y - 12, CANVAS_W, 10, "stone_dark")
    mid.hline(0, CANVAS_W - 1, GROUND_Y - 12, "stone_mid")
    for wx in range(0, CANVAS_W, 16):
        mid.vline(wx, GROUND_Y - 11, GROUND_Y - 3, "ink_soft")
        if wx % 32 == 0:
            mid.rect(wx + 3, GROUND_Y - 13, 7, 3, "moss_mid")
            mid.hline(wx + 4, wx + 8, GROUND_Y - 13, "moss_hi")

    # 03_ground_water.png — Wet mossy flagstones with puddle reflections (seamless 16 x 20px = 320px)
    ground = PixelCanvas(PALETTE, wrap_x=True)
    ground.hline(0, CANVAS_W - 1, GROUND_Y, "ink_deep")
    ground.rect(0, GROUND_Y + 1, CANVAS_W, 17, "stone_dark")
    for row_idx, ry in enumerate((GROUND_Y + 1, GROUND_Y + 7, GROUND_Y + 13)):
        off = (row_idx % 2) * 10
        for i in range(CANVAS_W // 20):
            sx = i * 20 + off
            ground.rect(sx, ry, 18, 5, "stone_mid")
            ground.hline(sx + 1, sx + 16, ry, "stone_lit")
            ground.vline(sx + 18, ry, ry + 4, "ink_soft")
            if (i + row_idx) % 4 == 0:
                ground.px(sx + 2, ry + 4, "moss_lit")
                ground.px(sx + 3, ry + 4, "moss_mid")

    # Shiny rain puddles along path surface
    for px, pw in [(52, 24), (156, 30), (268, 22)]:
        ground.rect(px, GROUND_Y + 2, pw, 3, "puddle_dark")
        ground.hline(px + 2, px + pw - 3, GROUND_Y + 3, "puddle_lit")
        ground.hline(px + 5, px + pw - 8, GROUND_Y + 2, "rain_drop")

    # Deep masonry under-edge (y: 156..179)
    ground.hline(0, CANVAS_W - 1, GROUND_Y + 18, "ink_deep")
    ground.dither_rect(0, GROUND_Y + 19, CANVAS_W, 6, "slate_dark", "ink_soft", ratio=0.5)
    ground.rect(0, GROUND_Y + 25, CANVAS_W, CANVAS_H - (GROUND_Y + 25), "ink_soft")
    ground.dither_rect(0, GROUND_Y + 34, CANVAS_W, CANVAS_H - (GROUND_Y + 34), "ink_soft", "ink_deep", ratio=0.65)

    # 04_props.png — Ferns, mossy rune stones & fallen column drums (tileable)
    props = PixelCanvas(PALETTE, wrap_x=True)
    # Overgrown ferns
    for fx in (18, 68, 134, 214, 276):
        for dx, dy in [(-4, -3), (-2, -5), (0, -6), (2, -5), (4, -3)]:
            props.line(fx, GROUND_Y - 1, fx + dx, GROUND_Y + dy, "moss_mid")
            props.px(fx + dx, GROUND_Y + dy, "moss_hi")
    # Carved rune stone
    rx = 122
    props.rect(rx, GROUND_Y - 14, 10, 14, "stone_mid")
    props.rect(rx + 1, GROUND_Y - 15, 8, 1, "stone_hi")
    props.rect(rx + 1, GROUND_Y - 13, 6, 11, "stone_lit")
    props.vline(rx + 4, GROUND_Y - 11, GROUND_Y - 5, "puddle_lit")
    props.hline(rx + 3, rx + 5, GROUND_Y - 9, "puddle_lit")

    # 05_ambient_fx.png — 4-frame mathematically seamless diagonal rain streaks + puddle splash rings
    fx_frames = 4
    fx = PixelCanvas(PALETTE, w=CANVAS_W * fx_frames, h=CANVAS_H, wrap_x=False)
    # Period = 136px vertically (4 frames * 34px) and 32px horizontally (4 frames * 8px) -> 100% seamless loop
    step_y = 34
    step_x = 8
    rain_h = step_y * fx_frames  # 136
    drops = [((i * 29 + 5) % CANVAS_W, (i * 41 + 7) % rain_h, 6 + (i % 3)) for i in range(44)]
    puddle_xs = [60, 168, 276]
    for f in range(fx_frames):
        ox = f * CANVAS_W
        for rx0, ry0, rlen in drops:
            x_start = (rx0 - f * step_x) % CANVAS_W
            y_start = (ry0 + f * step_y) % rain_h
            for k in range(rlen):
                px = (x_start - k // 3) % CANVAS_W
                py = y_start + k
                if 0 <= py < GROUND_Y:
                    col = "rain_drop" if k >= rlen - 2 else "mist_lit"
                    fx.px(ox + px, py, col)
        # Tiny puddle splash rings
        for i, px in enumerate(puddle_xs):
            rad = (f + i) % 4
            if rad == 0:
                fx.px(ox + px, GROUND_Y + 2, "rain_drop")
                fx.px(ox + px, GROUND_Y + 1, "rain_drop")
            elif rad in (1, 2):
                fx.px(ox + px - rad - 1, GROUND_Y + 3, "rain_drop")
                fx.px(ox + px + rad + 1, GROUND_Y + 3, "rain_drop")

    layers = {
        "00_sky.png": sky.buf,
        "01_far_bg.png": far.buf,
        "02_mid_bg.png": mid.buf,
        "03_ground_water.png": ground.buf,
        "04_props.png": props.buf,
        "05_ambient_fx.png": fx.buf,
    }

    scene_meta = {
        "id": "ruinas",
        "order": 3,
        "code": "3-1",
        "name": "Ruínas na Chuva",
        "short": "Chuva",
        "description": "Colunas antigas com musgo sob chuva serena em tons sálvia para foco profundo.",
        "mood": "rainy",
        "weather": "rain",
        "tier": "pro",
        "tag": "Foco",
        "tileBg": "#465c60",
        "icon": "rain",
        "canvas": {"width": CANVAS_W, "height": CANVAS_H},
        "timer_safe_zone": TIMER_SAFE_ZONE,
        "timer_style": {
            "fg": PALETTE["amber_cream"],
            "shadow": PALETTE["ink_deep"],
            "accent": PALETTE["rain_drop"],
        },
        "character_anchor": {
            "x": 112,
            "y": GROUND_Y,
            "behavior": "walk",
            "safe_zone": {"x": 88, "y": 102, "w": 64, "h": 40},
        },
        "preview_palette_4": [
            list(hex_to_rgb(PALETTE["ink_deep"])),
            list(hex_to_rgb(PALETTE["sky_mid"])),
            list(hex_to_rgb(PALETTE["stone_lit"])),
            list(hex_to_rgb(PALETTE["amber_cream"])),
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
                "parallax": 0.0,
                "behind_timer": False,
                "frames": fx_frames,
                "fps": 8,
                "foreground": True,
            },
        ],
    }

    return scene_meta, layers
