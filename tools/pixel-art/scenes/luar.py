"""
Biome 2-1: Costa do Luar (Night / Cozy Moonlit Lake & Study Dock)

Locked 24-color nocturnal palette.
Character rests/studies peacefully at center-bottom (160, 138) on the lakeside dock.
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
    # Deep night ink & sky (6)
    "ink_void": "#0d1321",
    "sky_top": "#151f36",
    "sky_mid": "#203052",
    "sky_low": "#2f4770",
    "cloud_dark": "#273b5e",
    "cloud_lit": "#46638f",
    # Distant silhouettes & pine shadow (3)
    "far_ridge": "#1b2842",
    "far_mid": "#162038",
    "foliage_dark": "#192d38",
    # Foliage & lily pads (3)
    "foliage_mid": "#26474d",
    "foliage_lit": "#3f6e6b",
    "lily_hi": "#6b9c85",
    # Moonlit lake water (3)
    "water_deep": "#162642",
    "water_mid": "#243d63",
    "water_glint": "#5c86b5",
    # Wooden dock & cozy study props (5)
    "wood_dark": "#2e2226",
    "wood_mid": "#4f3b3c",
    "wood_lit": "#785c54",
    "book_rose": "#a85a68",
    "book_teal": "#4e8a91",
    # Moonlight & warm lantern glow (4)
    "moon_silver": "#dce6f2",
    "moon_shade": "#a3b8d4",
    "lantern_gold": "#e6b84c",
    "lantern_cream": "#faf0d2",
}


def _draw_cloud(c: PixelCanvas, cx: int, cy: int) -> None:
    puffs = [(-11, 1, 7, 3), (-3, -1, 8, 4), (6, 0, 7, 3), (13, 1, 5, 2)]
    for dx, dy, rx, ry in puffs:
        c.ellipse(cx + dx, cy + dy + 1, rx, ry, "cloud_dark")
    for dx, dy, rx, ry in puffs:
        c.ellipse(cx + dx, cy + dy, rx, max(1, ry - 1), "cloud_lit")
    c.hline(cx - 16, cx + 16, cy + 3, "cloud_dark")


def _draw_willow(c: PixelCanvas, cx: int, base_y: int) -> None:
    # Mossy shore islet under trunk
    c.ellipse(cx, base_y + 1, 16, 4, "foliage_dark")
    c.ellipse(cx - 2, base_y, 12, 2, "foliage_mid")
    # Curved trunk
    c.rect(cx - 2, base_y - 24, 4, 24, "ink_void")
    c.vline(cx - 1, base_y - 22, base_y - 1, "wood_dark")
    # Layered canopy
    c.ellipse(cx, base_y - 29, 18, 9, "foliage_dark")
    c.ellipse(cx - 3, base_y - 31, 13, 6, "foliage_mid")
    c.ellipse(cx - 5, base_y - 33, 7, 3, "foliage_lit")
    # Hanging willow tendrils
    for dx in range(-15, 16, 4):
        length = 11 + ((abs(dx) * 3) % 9)
        for dy in range(length):
            sway = 1 if (dy > 6 and dx > 0) else 0
            c.px(cx + dx + sway, base_y - 24 + dy, "foliage_mid" if dy < length // 2 else "foliage_dark")


def _draw_lantern_arch(c: PixelCanvas, x: int, base_y: int) -> None:
    c.dither_glow(x + 6, base_y - 34, 3, 11, "lantern_gold", only_empty=True)
    # Sturdy dock lantern post anchored cleanly at dock surface (base_y = GROUND_Y)
    c.rect(x - 1, base_y - 40, 3, 40, "ink_void")
    c.vline(x, base_y - 39, base_y - 1, "wood_dark")
    c.vline(x + 1, base_y - 39, base_y - 1, "wood_mid")
    c.hline(x - 1, x + 7, base_y - 40, "wood_dark")
    c.hline(x, x + 7, base_y - 39, "wood_lit")
    c.px(x + 6, base_y - 38, "ink_void")
    # Paper lantern body
    c.rect(x + 4, base_y - 37, 5, 6, "lantern_gold")
    c.rect(x + 5, base_y - 36, 3, 4, "lantern_cream")
    c.hline(x + 4, x + 8, base_y - 37, "wood_dark")
    c.hline(x + 4, x + 8, base_y - 31, "wood_dark")


def build() -> tuple[dict, dict[str, np.ndarray]]:
    # 00_sky.png — Deep serene twilight sky + crisp full moon on upper-left
    sky = PixelCanvas(PALETTE, wrap_x=False)
    sky.sky_gradient(0, 112, ["ink_void", "sky_top", "sky_mid", "sky_low"], dither_band=14, matrix=BAYER2)
    sky.rect(0, 112, CANVAS_W, CANVAS_H - 112, "water_deep")

    # Crisp full moon at (44, 34) — safely left of timer zone (x:64..256)
    mx, my = 44, 34
    sky.dither_glow(mx, my, 12, 26, "cloud_lit")
    sky.circle(mx, my, 10, "moon_silver")
    # Subtle pixel craters
    sky.circle(mx - 3, my - 2, 2, "moon_shade")
    sky.circle(mx + 4, my + 3, 2, "moon_shade")
    sky.px(mx + 2, my - 4, "moon_shade")

    # Static gentle stars outside timer box
    stars = [
        (16, 18), (82, 12), (124, 10), (192, 12), (242, 14), (274, 22),
        (296, 16), (308, 34), (264, 42), (288, 52), (18, 54), (28, 72),
        (278, 72), (306, 68), (104, 70), (218, 74),
    ]
    for sx, sy in stars:
        sky.px(sx, sy, "moon_silver" if (sx + sy) % 3 != 0 else "moon_shade")

    # 01_far_bg.png — Distant nocturnal mountains + soft clouds + sleeping harbor lights
    far = PixelCanvas(PALETTE, wrap_x=True)
    for cx, cy in [(96, 72), (228, 66), (294, 42)]:
        _draw_cloud(far, cx, cy)

    tau = 2.0 * math.pi / CANVAS_W
    lake_y = 108
    for x in range(CANVAS_W):
        peak = int(
            lake_y
            - 18
            - 12 * math.sin(x * tau * 2 + 0.8)
            - 6 * math.cos(x * tau * 3 - 0.5)
        )
        for y in range(peak, lake_y):
            far.px(x, y, "far_ridge" if y < peak + 4 else "far_mid")

    # Tiny distant village lights along opposite shore
    for vx in (74, 80, 84, 224, 228, 235, 241):
        far.px(vx, lake_y - 2, "lantern_gold")
        if vx % 2 == 0:
            far.px(vx, lake_y - 3, "lantern_cream")

    # 02_mid_bg.png — Distant lakeside willow islets along the far bank (above y=108 shoreline)
    mid = PixelCanvas(PALETTE, wrap_x=False)
    _draw_willow(mid, 28, 110)
    _draw_willow(mid, 292, 110)
    # Reeds along the left and right edges at the far bank
    for rx in (8, 12, 48, 52, 268, 272, 308, 313):
        rh = 9 + (rx % 6)
        mid.vline(rx, 111 - rh, 111, "foliage_dark")
        mid.vline(rx, 111 - rh, 111 - rh + 3, "foliage_lit")
        mid.px(rx, 111 - rh - 1, "wood_lit")

    # 03_ground_water.png — Moonlit shimmering lake + sturdy cozy wooden study dock at GROUND_Y=138
    ground = PixelCanvas(PALETTE, wrap_x=False)
    # Lake surface y: 108..137
    ground.sky_gradient(108, GROUND_Y, ["water_deep", "water_mid", "water_deep"], dither_band=8, matrix=BAYER2)
    # Shimmering moon reflection column below moon x=44
    for y in range(110, GROUND_Y - 2, 2):
        dy = y - 108
        spread = 4 + dy // 3
        wobble = int(math.sin(dy * 0.55) * 2)
        ground.hline(mx - spread + wobble, mx + spread + wobble, y, "water_glint")
        if dy % 4 == 0:
            ground.hline(mx - spread // 2 + wobble, mx + spread // 2 + wobble, y, "moon_silver")
    # Warm lantern reflections in water under x=84 and x=240
    for lx in (84, 240):
        for y in range(116, GROUND_Y - 2, 3):
            sp = 2 + (y - 116) // 6
            ground.hline(lx - sp, lx + sp, y, "lantern_gold")

    # Floating lily pads on the lake
    for lx, ly, rx in [(106, 126, 7), (120, 131, 5), (206, 128, 7), (222, 123, 5)]:
        ground.ellipse(lx, ly, rx, 2, "foliage_mid")
        ground.ellipse(lx - 1, ly - 1, max(2, rx - 2), 1, "lily_hi")
        ground.px(lx + rx - 1, ly, "water_deep")  # classic lily pad notch
    # Tiny lotus blossom on one lily pad
    ground.px(106, 124, "book_rose")
    ground.px(105, 125, "lantern_cream")
    ground.px(107, 125, "lantern_cream")

    # Cozy wooden dock spanning the lower screen at y = GROUND_Y (138)
    ground.hline(0, CANVAS_W - 1, GROUND_Y, "ink_void")
    ground.rect(0, GROUND_Y + 1, CANVAS_W, 13, "wood_mid")
    ground.hline(0, CANVAS_W - 1, GROUND_Y + 1, "wood_lit")
    ground.hline(0, CANVAS_W - 1, GROUND_Y + 13, "ink_void")
    # Individual wooden plank seams
    for px in range(0, CANVAS_W, 14):
        ground.vline(px, GROUND_Y + 1, GROUND_Y + 12, "wood_dark")
        ground.px(px + 2, GROUND_Y + 3, "ink_void")
        ground.px(px + 11, GROUND_Y + 10, "ink_void")
    # Dock pilings & dark lake beneath dock (y: 152..179)
    ground.rect(0, GROUND_Y + 14, CANVAS_W, CANVAS_H - (GROUND_Y + 14), "ink_void")
    ground.dither_rect(0, GROUND_Y + 15, CANVAS_W, 10, "water_deep", "ink_void", ratio=0.55)
    for pil_x in (24, 92, 160, 228, 296):
        ground.rect(pil_x - 3, GROUND_Y + 14, 6, 26, "wood_dark")
        ground.vline(pil_x - 2, GROUND_Y + 14, GROUND_Y + 38, "wood_mid")
        ground.hline(pil_x - 5, pil_x + 5, GROUND_Y + 32, "water_glint")

    # 04_props.png — Dock lantern poles & cozy study items flanking the axolotl anchor (x=160)
    props = PixelCanvas(PALETTE, wrap_x=False)
    _draw_lantern_arch(props, 78, GROUND_Y)
    _draw_lantern_arch(props, 234, GROUND_Y)
    # Cozy woven mat under the center anchor (x=140..180)
    props.rect(140, GROUND_Y - 1, 40, 3, "book_rose")
    props.hline(142, 177, GROUND_Y, "lantern_gold")
    props.hline(140, 179, GROUND_Y + 2, "ink_void")

    # Stack of books to the left of the axolotl (x=114..128)
    props.rect(114, GROUND_Y - 4, 14, 4, "book_teal")
    props.hline(115, 126, GROUND_Y - 3, "lantern_cream")
    props.rect(116, GROUND_Y - 8, 11, 4, "book_rose")
    props.hline(117, 125, GROUND_Y - 7, "lantern_cream")
    props.rect(118, GROUND_Y - 11, 8, 3, "wood_lit")

    # Warm tea mug & glowing glass jar lantern to the right (x=194..216)
    props.dither_glow(210, GROUND_Y - 5, 2, 9, "lantern_gold", only_empty=True)
    # Mug
    props.rect(194, GROUND_Y - 6, 6, 6, "lantern_cream")
    props.rect(195, GROUND_Y - 5, 4, 4, "book_teal")
    props.rect(200, GROUND_Y - 5, 2, 3, "lantern_cream")
    props.px(200, GROUND_Y - 4, "wood_dark")
    # Glowing lantern jar
    props.rect(208, GROUND_Y - 8, 5, 8, "wood_dark")
    props.rect(209, GROUND_Y - 7, 3, 6, "lantern_gold")
    props.px(210, GROUND_Y - 5, "lantern_cream")
    props.hline(208, 212, GROUND_Y - 8, "wood_lit")

    # 05_ambient_fx.png — 4-frame looping fireflies, twinkling stars & mug steam
    fx_frames = 4
    fx = PixelCanvas(PALETTE, w=CANVAS_W * fx_frames, h=CANVAS_H, wrap_x=False)
    fireflies = [
        (42, 96), (72, 112), (108, 92), (144, 102), (192, 96),
        (228, 108), (264, 90), (294, 112), (124, 120), (204, 118),
    ]
    twinkles = [(16, 18), (124, 10), (274, 22), (288, 52), (18, 54)]
    for f in range(fx_frames):
        ox = f * CANVAS_W
        phase = f * (math.pi / 2.0)
        # Fireflies bobbing lazily
        for i, (fx0, fy0) in enumerate(fireflies):
            dx = int(round(math.sin(phase + i * 1.1) * 3))
            dy = int(round(math.cos(phase + i * 0.8) * 2))
            x = (fx0 + dx) % CANVAS_W
            y = fy0 + dy
            if (f + i) % 3 != 0:
                fx.px(ox + x, y, "lantern_cream")
                fx.px(ox + ((x + 1) % CANVAS_W), y, "lantern_gold")
            else:
                fx.px(ox + x, y, "lantern_gold")
        # Subtle star twinkles
        for i, (sx, sy) in enumerate(twinkles):
            if (f + i) % 2 == 0:
                fx.px(ox + sx, sy, "lantern_cream")
                fx.px(ox + sx - 1, sy, "moon_shade")
                fx.px(ox + sx + 1, sy, "moon_shade")
        # Gentle mug steam rising at x=196
        steam_y = GROUND_Y - 8 - f
        fx.px(ox + 196 + (f % 2), steam_y, "moon_shade")
        fx.px(ox + 197 - (f % 2), steam_y - 3, "cloud_lit")

    layers = {
        "00_sky.png": sky.buf,
        "01_far_bg.png": far.buf,
        "02_mid_bg.png": mid.buf,
        "03_ground_water.png": ground.buf,
        "04_props.png": props.buf,
        "05_ambient_fx.png": fx.buf,
    }

    scene_meta = {
        "id": "luar",
        "order": 2,
        "code": "2-1",
        "name": "Costa do Luar",
        "short": "Luar",
        "description": "Noite estrelada no píer do lago calmo com vaga-lumes e lanternas quentes.",
        "mood": "night",
        "weather": "night",
        "tier": "free",
        "tag": "Gratuito",
        "tileBg": "#2f4770",
        "icon": "moon",
        "canvas": {"width": CANVAS_W, "height": CANVAS_H},
        "timer_safe_zone": TIMER_SAFE_ZONE,
        "timer_style": {
            "fg": PALETTE["lantern_cream"],
            "shadow": PALETTE["ink_void"],
            "accent": PALETTE["lantern_gold"],
        },
        "character_anchor": {
            "x": 160,
            "y": GROUND_Y,
            "behavior": "rest",
            "safe_zone": {"x": 128, "y": 102, "w": 64, "h": 40},
        },
        "preview_palette_4": [
            list(hex_to_rgb(PALETTE["ink_void"])),
            list(hex_to_rgb(PALETTE["sky_low"])),
            list(hex_to_rgb(PALETTE["water_glint"])),
            list(hex_to_rgb(PALETTE["lantern_cream"])),
        ],
        "palette": list(PALETTE.values()),
        "layers": [
            {"id": "sky", "file": "00_sky.png", "parallax": 0.0, "behind_timer": True},
            {"id": "far_bg", "file": "01_far_bg.png", "parallax": 0.05, "behind_timer": False},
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
