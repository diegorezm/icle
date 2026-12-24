"""
Biome 5-1: Lagoa das Vitórias-Régias (Cozy Golden-Hour Lily Pond)

Locked 24-color warm sunset/golden-hour pond palette.
Character rests/studies peacefully at center (160, 138) on a giant lily pad.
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
    # Ink & deep botanical shadows (3)
    "ink_deep": "#1f1d26",
    "ink_teal": "#1e3336",
    "reed_dark": "#27453c",
    # Calm golden-peach sunset sky — low contrast for timer (5)
    "sky_top": "#6d6a85",
    "sky_mid": "#947c8a",
    "sky_warm": "#c49689",
    "sky_horizon": "#e3ba98",
    "cloud_lit": "#f5dec0",
    # Distant bank & bamboo silhouettes (3)
    "far_hill": "#4c5461",
    "far_bamboo": "#3a5752",
    "cloud_shade": "#b08484",
    # Lily pads, reeds & bamboo mid-ground (4)
    "leaf_dark": "#355e49",
    "leaf_mid": "#548258",
    "leaf_lit": "#7da665",
    "leaf_hi": "#a9c478",
    # Calm golden-reflected pond water (4)
    "water_deep": "#2b4f59",
    "water_mid": "#417078",
    "water_lit": "#699899",
    "water_gold": "#d9a97c",
    # Lotus blossoms, wooden deck trim & lantern glow (5)
    "lotus_dark": "#b05c70",
    "lotus_mid": "#db8698",
    "lotus_hi": "#f7cfd6",
    "wood_mid": "#6b4a3e",
    "lantern_cream": "#faf0d2",
}


def _draw_cloud(c: PixelCanvas, cx: int, cy: int) -> None:
    puffs = [(-12, 1, 7, 3), (-3, -1, 9, 4), (7, 0, 8, 3), (15, 1, 5, 2)]
    for dx, dy, rx, ry in puffs:
        c.ellipse(cx + dx, cy + dy + 1, rx, ry, "cloud_shade")
    for dx, dy, rx, ry in puffs:
        c.ellipse(cx + dx, cy + dy, rx, max(1, ry - 1), "cloud_lit")
    c.hline(cx - 17, cx + 17, cy + 3, "cloud_shade")


def _draw_bamboo_cluster(c: PixelCanvas, x0: int, base_y: int) -> None:
    stalks = [(0, 58, 3), (6, 46, 2), (11, 52, 3), (-6, 42, 2)]
    for dx, h, w in stalks:
        sx = x0 + dx
        top_y = base_y - h
        c.rect(sx, top_y, w, h, "leaf_dark")
        c.vline(sx, top_y, base_y - 1, "leaf_mid")
        if w >= 3:
            c.vline(sx + w - 1, top_y, base_y - 1, "reed_dark")
        # Bamboo nodes every 10px
        for ny in range(top_y + 8, base_y - 4, 10):
            c.hline(sx - 1, sx + w, ny, "ink_teal")
            c.hline(sx, sx + w - 1, ny - 1, "leaf_lit")
        # Slender bamboo leaves sprouting off nodes
        for ny in range(top_y + 4, top_y + 26, 9):
            dir_s = 1 if (sx + ny) % 2 == 0 else -1
            for k in range(1, 7):
                c.px(sx + dir_s * k, ny + (k // 3), "leaf_lit" if k < 4 else "leaf_hi")
                c.px(sx + dir_s * k, ny + (k // 3) + 1, "leaf_mid")


def _draw_lotus(c: PixelCanvas, cx: int, cy: int) -> None:
    c.hline(cx - 4, cx + 4, cy, "lotus_dark")
    c.hline(cx - 3, cx + 3, cy - 1, "lotus_mid")
    c.hline(cx - 2, cx + 2, cy - 2, "lotus_hi")
    c.px(cx, cy - 3, "lantern_cream")
    c.px(cx - 4, cy - 1, "lotus_mid")
    c.px(cx + 4, cy - 1, "lotus_mid")


def _draw_lily_pad(c: PixelCanvas, cx: int, cy: int, rx: int, ry: int, notch_right: bool = True) -> None:
    # Water shadow rim beneath lily pad
    c.ellipse(cx, cy + 2, rx + 1, ry, "ink_teal")
    # Main pad body
    c.ellipse(cx, cy, rx, ry, "leaf_dark")
    c.ellipse(cx, cy - 1, max(2, rx - 1), max(1, ry - 1), "leaf_mid")
    c.ellipse(cx - rx // 5, cy - 1, max(2, rx - 4), max(1, ry - 2), "leaf_lit")
    # Classic V-notch
    d = 1 if notch_right else -1
    for k in range(rx // 2, rx + 2):
        c.px(cx + d * k, cy, "water_deep")
        if k > rx - 3:
            c.px(cx + d * k, cy - 1, "water_mid")
    # Subtle radial veins
    c.hline(cx - rx + 4, cx - 2, cy - 1, "leaf_hi")


def _draw_stone_lantern(c: PixelCanvas, cx: int, base_y: int) -> None:
    """Traditional mossy stone garden lantern standing in shallow pond water."""
    c.dither_glow(cx, base_y - 16, 3, 10, "water_gold", only_empty=True)
    # Stone pedestal
    c.rect(cx - 4, base_y - 4, 9, 4, "far_hill")
    c.rect(cx - 2, base_y - 12, 5, 8, "far_hill")
    c.vline(cx - 2, base_y - 12, base_y - 5, "ink_deep")
    c.vline(cx + 1, base_y - 11, base_y - 5, "cloud_shade")
    # Firebox
    c.rect(cx - 4, base_y - 19, 9, 7, "far_hill")
    c.rect(cx - 2, base_y - 18, 5, 5, "water_gold")
    c.rect(cx - 1, base_y - 17, 3, 3, "lantern_cream")
    # Curved stone pagoda roof
    c.hline(cx - 6, cx + 6, base_y - 20, "far_hill")
    c.hline(cx - 5, cx + 5, base_y - 21, "cloud_shade")
    c.hline(cx - 3, cx + 3, base_y - 22, "far_hill")
    c.px(cx, base_y - 23, "cloud_lit")
    # Tiny moss tuft on roof
    c.px(cx - 4, base_y - 21, "leaf_lit")
    c.px(cx - 3, base_y - 21, "leaf_mid")


def build() -> tuple[dict, dict[str, np.ndarray]]:
    # 00_sky.png — Warm pastel golden-hour gradient keeping timer zone tranquil
    sky = PixelCanvas(PALETTE, wrap_x=False)
    sky.sky_gradient(0, 114, ["sky_top", "sky_mid", "sky_warm", "sky_horizon"], dither_band=14, matrix=BAYER2)
    sky.rect(0, 114, CANVAS_W, CANVAS_H - 114, "water_deep")

    # Warm setting sun tucked safely on right flank (x=274, y=72) below right HUD & right of timer
    sx, sy = 274, 72
    sky.dither_glow(sx, sy, 12, 26, "sky_horizon")
    sky.circle(sx, sy, 10, "cloud_lit")
    sky.circle(sx, sy, 7, "lantern_cream")

    # 01_far_bg.png — Fluffy sunset clouds + distant misty hills & reeds (tileable)
    far = PixelCanvas(PALETTE, wrap_x=True)
    for cx, cy in [(26, 30), (108, 70), (222, 66), (294, 38)]:
        _draw_cloud(far, cx, cy)

    tau = 2.0 * math.pi / CANVAS_W
    pond_y = 110
    for x in range(CANVAS_W):
        hill = int(pond_y - 15 - 10 * math.sin(x * tau * 2 + 0.4) - 5 * math.cos(x * tau * 3 - 0.7))
        for y in range(hill, pond_y):
            far.px(x, y, "far_hill" if y < hill + 5 else "far_bamboo")

    # 02_mid_bg.png — Bamboo groves & cattail reeds framing the left and right edges
    mid = PixelCanvas(PALETTE, wrap_x=False)
    _draw_bamboo_cluster(mid, 18, 122)
    _draw_bamboo_cluster(mid, 294, 122)
    # Soft mossy far banks left & right
    mid.ellipse(26, 114, 34, 8, "leaf_dark")
    mid.ellipse(22, 112, 26, 5, "leaf_mid")
    mid.ellipse(294, 114, 34, 8, "leaf_dark")
    mid.ellipse(298, 112, 26, 5, "leaf_mid")
    # Cattails near banks
    for rx in (44, 50, 56, 264, 270, 276):
        rh = 14 + (rx % 7)
        mid.vline(rx, 116 - rh, 116, "reed_dark")
        mid.rect(rx - 1, 116 - rh + 2, 3, 5, "wood_mid")
        mid.px(rx, 116 - rh + 2, "water_gold")

    # 03_ground_water.png — Calm sunset pond surface + giant focal lily pad at (160, 138)
    ground = PixelCanvas(PALETTE, wrap_x=False)
    ground.sky_gradient(110, CANVAS_H, ["water_lit", "water_mid", "water_deep", "ink_teal"], dither_band=14, matrix=BAYER2)

    # Shimmering golden sun reflection on water below x=274
    for y in range(112, 166, 3):
        dy = y - 112
        spread = 5 + dy // 4
        wob = int(math.sin(dy * 0.45) * 2)
        ground.hline(sx - spread + wob, sx + spread + wob, y, "water_gold")
        if dy % 6 == 0:
            ground.hline(sx - spread // 2 + wob, sx + spread // 2 + wob, y, "cloud_lit")

    # Gentle horizontal water ripples
    for rx, ry, rw in [(34, 128, 16), (92, 120, 14), (198, 118, 18), (64, 156, 20), (228, 154, 16), (144, 166, 24)]:
        ground.hline(rx, rx + rw, ry, "water_lit")
        ground.hline(rx + 3, rx + rw - 4, ry + 1, "water_deep")

    # Flanking lily pads
    _draw_lily_pad(ground, 72, 134, 18, 6, notch_right=True)
    _draw_lily_pad(ground, 110, 148, 13, 5, notch_right=False)
    _draw_lily_pad(ground, 246, 134, 18, 6, notch_right=False)
    _draw_lily_pad(ground, 212, 148, 14, 5, notch_right=True)
    _draw_lily_pad(ground, 36, 154, 16, 6, notch_right=True)
    _draw_lily_pad(ground, 286, 156, 15, 6, notch_right=False)

    # Hero giant focal lily pad centered cleanly under anchor (160, 138)
    _draw_lily_pad(ground, 160, GROUND_Y + 2, 34, 11, notch_right=True)
    # Crisp subtle cushion edge on top of giant pad for axolotl feet at y=138
    ground.ellipse(160, GROUND_Y, 26, 7, "leaf_lit")
    ground.ellipse(156, GROUND_Y - 1, 18, 4, "leaf_hi")

    # 04_props.png — Stone pond lantern, blooming pink lotuses & cozy floating details
    props = PixelCanvas(PALETTE, wrap_x=False)
    _draw_stone_lantern(props, 250, 132)
    _draw_lotus(props, 68, 132)
    _draw_lotus(props, 112, 146)
    _draw_lotus(props, 214, 146)
    _draw_lotus(props, 38, 152)

    # Cozy wooden study tray & warm tea cup on left edge of hero pad (away from center feet)
    props.rect(134, GROUND_Y - 3, 10, 3, "wood_mid")
    props.rect(136, GROUND_Y - 7, 5, 4, "lantern_cream")
    props.rect(137, GROUND_Y - 6, 3, 2, "lotus_mid")
    props.px(141, GROUND_Y - 6, "lantern_cream")

    # 05_ambient_fx.png — 4-frame looping golden fireflies, water glints & lotus petals
    fx_frames = 4
    fx = PixelCanvas(PALETTE, w=CANVAS_W * fx_frames, h=CANVAS_H, wrap_x=False)
    fireflies = [
        (46, 98), (88, 112), (126, 94), (192, 92), (236, 104),
        (280, 108), (112, 128), (218, 126),
    ]
    petals = [(60, 82), (148, 76), (208, 84), (256, 94)]
    for f in range(fx_frames):
        ox = f * CANVAS_W
        phase = f * (math.pi / 2.0)
        for i, (fx0, fy0) in enumerate(fireflies):
            dx = int(round(math.sin(phase + i * 1.0) * 3))
            dy = int(round(math.cos(phase + i * 0.8) * 2))
            x = (fx0 + dx) % CANVAS_W
            y = fy0 + dy
            fx.px(ox + x, y, "lantern_cream" if (f + i) % 2 == 0 else "water_gold")
        # Drifting pink lotus petals in smooth closed figure-eight oscillation (zero snap on wrap)
        for i, (px0, py0) in enumerate(petals):
            dx = int(round(math.sin(phase + i * 1.2) * 4))
            dy = int(round(math.cos(phase + i * 0.9) * 2))
            x = (px0 + dx) % CANVAS_W
            y = py0 + dy
            fx.px(ox + x, y, "lotus_hi")
            fx.px(ox + ((x + 1) % CANVAS_W), y, "lotus_mid")
        # Subtle water ripple glints around center lily pad
        if f % 2 == 0:
            fx.hline(ox + 120, ox + 125, GROUND_Y + 6, "cloud_lit")
            fx.hline(ox + 195, ox + 200, GROUND_Y + 5, "cloud_lit")
        else:
            fx.hline(ox + 118, ox + 123, GROUND_Y + 8, "water_lit")
            fx.hline(ox + 198, ox + 203, GROUND_Y + 7, "water_lit")

    layers = {
        "00_sky.png": sky.buf,
        "01_far_bg.png": far.buf,
        "02_mid_bg.png": mid.buf,
        "03_ground_water.png": ground.buf,
        "04_props.png": props.buf,
        "05_ambient_fx.png": fx.buf,
    }

    scene_meta = {
        "id": "lagoa",
        "order": 5,
        "code": "5-1",
        "name": "Lagoa das Vitórias-Régias",
        "short": "Lagoa",
        "description": "Fim de tarde dourado sobre vitórias-régias, flores de lótus e lanterna de pedra.",
        "mood": "sunset",
        "weather": "day",
        "tier": "free",
        "tag": "Novo · Cozy",
        "unlockLevel": 1,
        "tileBg": "#548258",
        "icon": "pond",
        "canvas": {"width": CANVAS_W, "height": CANVAS_H},
        "timer_safe_zone": TIMER_SAFE_ZONE,
        "timer_style": {
            "fg": PALETTE["lantern_cream"],
            "shadow": PALETTE["ink_deep"],
            "accent": PALETTE["water_gold"],
        },
        "character_anchor": {
            "x": 160,
            "y": GROUND_Y,
            "behavior": "rest",
            "safe_zone": {"x": 128, "y": 102, "w": 64, "h": 40},
        },
        "preview_palette_4": [
            list(hex_to_rgb(PALETTE["ink_teal"])),
            list(hex_to_rgb(PALETTE["water_mid"])),
            list(hex_to_rgb(PALETTE["leaf_lit"])),
            list(hex_to_rgb(PALETTE["lantern_cream"])),
        ],
        "palette": list(PALETTE.values()),
        "layers": [
            {"id": "sky", "file": "00_sky.png", "parallax": 0.0, "behind_timer": True},
            {"id": "far_bg", "file": "01_far_bg.png", "parallax": 0.06, "behind_timer": True},
            {"id": "mid_bg", "file": "02_mid_bg.png", "parallax": 0.0, "behind_timer": False},
            {"id": "ground_water", "file": "03_ground_water.png", "parallax": 0.0, "behind_timer": False},
            {"id": "props", "file": "04_props.png", "parallax": 0.0, "behind_timer": False},
            {
                "id": "ambient_fx",
                "file": "05_ambient_fx.png",
                "parallax": 0.0,
                "behind_timer": False,
                "frames": fx_frames,
                "fps": 3,
                "foreground": True,
            },
        ],
    }

    return scene_meta, layers
