"""
Biome 6-1: Biblioteca Submersa (Cozy Sunken Underwater Study Library)

Locked 24-color deep teal, warm library timber, parchment & amber lamp palette.
Character rests/studies peacefully at center (160, 138) on a cozy cushioned study rug
framed by underwater gothic arches, filled bookshelves, glowing lamps & rising bubbles.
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
    # Deep abyss & library ink (3)
    "ink_void": "#0d1a21",
    "ink_wood": "#21191d",
    "stone_shadow": "#1a3038",
    # Calm underwater skylight & rays — timer zone (5)
    "water_top": "#1c3d4a",
    "water_mid": "#275361",
    "water_low": "#356c78",
    "ray_mid": "#4c8a91",
    "ray_lit": "#7ab5b3",
    # Arched stone & kelp silhouettes (3)
    "arch_dark": "#233c45",
    "arch_mid": "#365661",
    "kelp_mid": "#2f6b5c",
    # Warm timber bookshelves & floor (4)
    "wood_dark": "#3d2926",
    "wood_mid": "#5e3f36",
    "wood_lit": "#855d4a",
    "floor_stone": "#445c63",
    # Book spines, coral & cozy rug (5)
    "book_rose": "#a85662",
    "book_teal": "#4b8a8e",
    "book_sage": "#6d8f62",
    "book_plum": "#7a6894",
    "coral_soft": "#cc7e7c",
    # Warm brass desk lamp, parchment & bubbles (4)
    "lamp_amber": "#d99b43",
    "lamp_gold": "#f0c96e",
    "lamp_cream": "#faf0d4",
    "bubble_hi": "#c9ebea",
}


def _draw_bookshelf(c: PixelCanvas, x0: int, top_y: int, w: int, h: int) -> None:
    """Detailed timber library bookcase packed with colorful pixel spines."""
    c.rect(x0, top_y, w, h, "ink_wood")
    c.rect(x0 + 1, top_y + 1, w - 2, h - 2, "wood_dark")
    # Decorative top cornice
    c.rect(x0 - 1, top_y, w + 2, 3, "wood_mid")
    c.hline(x0 - 1, x0 + w, top_y, "wood_lit")
    c.hline(x0, x0 + w - 1, top_y + 3, "ink_wood")

    spine_palette = ["book_rose", "book_teal", "book_sage", "book_plum", "lamp_amber", "wood_lit"]
    shelf_step = 11
    for shelf_idx, sy in enumerate(range(top_y + 5, top_y + h - 4, shelf_step)):
        # Shelf plank
        c.rect(x0 + 2, sy + 8, w - 4, 2, "wood_mid")
        c.hline(x0 + 2, x0 + w - 3, sy + 8, "wood_lit")
        # Row of books
        bx = x0 + 3
        b_idx = shelf_idx * 5 + x0
        while bx < x0 + w - 5:
            bw = 2 + (b_idx % 2)
            bh = 6 + (b_idx % 3)
            col = spine_palette[b_idx % len(spine_palette)]
            if (b_idx % 9) != 0:  # occasional cozy gap
                c.rect(bx, sy + 8 - bh, bw, bh, col)
                c.px(bx, sy + 8 - bh, "lamp_cream" if b_idx % 4 == 0 else col)
                if bh >= 7:
                    c.hline(bx, bx + bw - 1, sy + 8 - bh + 2, "ink_wood")
            bx += bw + 1
            b_idx += 1


def _draw_desk_lamp(c: PixelCanvas, cx: int, base_y: int) -> None:
    c.dither_glow(cx, base_y - 11, 3, 12, "lamp_amber", only_empty=True)
    # Brass base & curved neck
    c.rect(cx - 3, base_y - 2, 7, 2, "lamp_amber")
    c.hline(cx - 2, cx + 2, base_y - 2, "lamp_gold")
    c.vline(cx, base_y - 10, base_y - 3, "lamp_amber")
    # Warm glowing lampshade
    c.rect(cx - 4, base_y - 14, 9, 4, "lamp_amber")
    c.rect(cx - 3, base_y - 15, 7, 1, "lamp_gold")
    c.rect(cx - 3, base_y - 13, 7, 3, "lamp_gold")
    c.hline(cx - 2, cx + 2, base_y - 11, "lamp_cream")


def build() -> tuple[dict, dict[str, np.ndarray]]:
    # 00_sky.png — Calm sunken turquoise-indigo water + soft slanted light rays outside timer text
    sky = PixelCanvas(PALETTE, wrap_x=False)
    sky.sky_gradient(0, GROUND_Y + 6, ["water_top", "water_mid", "water_low"], dither_band=16, matrix=BAYER2)

    # Gentle diagonal sunbeams filtering down through water on flanks (keeping timer crystal clear)
    for beam_x, beam_w in [(36, 18), (274, 20)]:
        for y in range(0, 128):
            shift = y // 4
            bx0 = beam_x + shift
            for dx in range(beam_w):
                if (dx + y) % 2 == 0 and (dx > 2 and dx < beam_w - 2):
                    if y < 60 or (y % 2 == 0):
                        sky.px(bx0 + dx, y, "ray_mid")

    # 01_far_bg.png — Submerged cathedral arches & swaying distant kelp fronds
    far = PixelCanvas(PALETTE, wrap_x=True)
    # Stone gothic window ribs framing the underwater view
    for ax in range(0, CANVAS_W, 80):
        far.rect(ax, 58, 10, GROUND_Y - 58, "arch_dark")
        far.vline(ax + 1, 58, GROUND_Y - 1, "arch_mid")
        far.rect(ax, 58, 80, 5, "arch_dark")
        far.hline(ax, ax + 79, 58, "arch_mid")
        # Pointed arch corners
        for dy in range(14):
            span = max(0, 14 - dy)
            far.hline(ax + 10, ax + 10 + span, 63 + dy, "arch_dark")
            far.hline(ax + 79 - span, ax + 79, 63 + dy, "arch_dark")

    # Gentle swaying kelp silhouettes outside the sunken windows
    for kx, kh in [(24, 52), (56, 40), (118, 44), (202, 46), (264, 54), (298, 38)]:
        for dy in range(kh):
            sway = int(round(math.sin(dy * 0.22 + kx) * 2))
            far.px(kx + sway, GROUND_Y - 4 - dy, "kelp_mid")
            if dy % 4 == 0:
                far.px(kx + sway + 1, GROUND_Y - 4 - dy, "ray_mid")

    # 02_mid_bg.png — Tall warm wooden bookshelves flanking the central study window!
    mid = PixelCanvas(PALETTE, wrap_x=False)
    # Left library shelving wing (x: 4..102)
    _draw_bookshelf(mid, 6, 74, 46, GROUND_Y - 74)
    _draw_bookshelf(mid, 56, 82, 42, GROUND_Y - 82)
    # Right library shelving wing (x: 218..314)
    _draw_bookshelf(mid, 222, 82, 42, GROUND_Y - 82)
    _draw_bookshelf(mid, 268, 74, 46, GROUND_Y - 74)

    # Low stone window sill beneath the central arched panoramic window (x: 100..220)
    mid.rect(98, GROUND_Y - 16, 124, 16, "arch_dark")
    mid.rect(98, GROUND_Y - 18, 124, 3, "arch_mid")
    mid.hline(98, 221, GROUND_Y - 18, "ray_lit")
    # Cozy warm hanging sconce lamps beside the central window
    for lx in (104, 216):
        mid.dither_glow(lx, 86, 3, 10, "lamp_amber", only_empty=True)
        mid.vline(lx, 72, 82, "ink_wood")
        mid.rect(lx - 2, 82, 5, 6, "lamp_amber")
        mid.rect(lx - 1, 83, 3, 4, "lamp_gold")
        mid.px(lx, 84, "lamp_cream")

    # 03_ground_water.png — Polished sunken library stone & timber floor at GROUND_Y=138
    ground = PixelCanvas(PALETTE, wrap_x=False)
    ground.hline(0, CANVAS_W - 1, GROUND_Y, "ink_void")
    ground.rect(0, GROUND_Y + 1, CANVAS_W, 15, "wood_dark")
    ground.hline(0, CANVAS_W - 1, GROUND_Y + 1, "wood_lit")
    # Warm timber floorboards
    for ry in (GROUND_Y + 5, GROUND_Y + 10):
        ground.hline(0, CANVAS_W - 1, ry, "ink_wood")
    for px in range(0, CANVAS_W, 24):
        ground.vline(px, GROUND_Y + 1, GROUND_Y + 5, "ink_wood")
        ground.vline(px + 12, GROUND_Y + 6, GROUND_Y + 10, "ink_wood")
        ground.vline(px + 6, GROUND_Y + 11, GROUND_Y + 15, "ink_wood")

    # Deep stone library sub-foundation (y: 154..179)
    ground.hline(0, CANVAS_W - 1, GROUND_Y + 16, "ink_void")
    ground.rect(0, GROUND_Y + 17, CANVAS_W, 9, "stone_shadow")
    ground.dither_rect(0, GROUND_Y + 26, CANVAS_W, CANVAS_H - (GROUND_Y + 26), "stone_shadow", "ink_void", ratio=0.65)

    # 04_props.png — Cozy study rug, desk lamp, book stacks & gentle coral/scroll accents
    props = PixelCanvas(PALETTE, wrap_x=False)
    # Cozy ornate study rug centered under anchor (x=160)
    props.rect(128, GROUND_Y - 1, 64, 4, "book_rose")
    props.hline(130, 189, GROUND_Y, "lamp_gold")
    props.hline(128, 191, GROUND_Y + 2, "ink_wood")
    # Tassels on rug edges
    for tx in (126, 127, 192, 193):
        props.px(tx, GROUND_Y, "lamp_cream")
        props.px(tx, GROUND_Y + 2, "lamp_gold")

    # Cozy brass desk lamp & tea mug on a little wooden footstool to the right (x=196..218)
    props.rect(196, GROUND_Y - 7, 20, 2, "wood_lit")
    props.rect(198, GROUND_Y - 5, 2, 5, "wood_dark")
    props.rect(212, GROUND_Y - 5, 2, 5, "wood_dark")
    _draw_desk_lamp(props, 208, GROUND_Y - 7)
    # Tiny teacup next to lamp
    props.rect(198, GROUND_Y - 11, 5, 4, "lamp_cream")
    props.rect(199, GROUND_Y - 10, 3, 2, "book_teal")

    # Tall stack of research tomes & rolled scroll to the left (x=104..122)
    props.rect(104, GROUND_Y - 4, 16, 4, "book_plum")
    props.hline(105, 118, GROUND_Y - 3, "lamp_cream")
    props.rect(106, GROUND_Y - 8, 13, 4, "book_teal")
    props.hline(107, 117, GROUND_Y - 7, "lamp_cream")
    props.rect(108, GROUND_Y - 11, 10, 3, "book_rose")
    props.hline(109, 116, GROUND_Y - 10, "lamp_gold")

    # Small soft coral & shell detail near far floor corners
    for cx in (22, 296):
        props.vline(cx, GROUND_Y - 6, GROUND_Y - 1, "coral_soft")
        props.vline(cx - 2, GROUND_Y - 4, GROUND_Y - 1, "coral_soft")
        props.vline(cx + 2, GROUND_Y - 5, GROUND_Y - 1, "coral_soft")
        props.px(cx, GROUND_Y - 7, "lamp_cream")

    # 05_ambient_fx.png — 4-frame mathematically seamless rising underwater bubbles & glowing dust motes
    fx_frames = 4
    fx = PixelCanvas(PALETTE, w=CANVAS_W * fx_frames, h=CANVAS_H, wrap_x=False)
    # Bubble column band y: 68..132 (height 64 = 4 frames * 16px) -> zero snap across frame 3 -> 0
    bub_top = 68
    bub_h = 64
    bubbles = [
        (36, 48, 2), (76, 16, 1), (124, 36, 2), (146, 8, 1),
        (178, 44, 2), (206, 24, 1), (250, 56, 2), (288, 12, 1),
    ]
    motes = [(96, 102), (138, 120), (186, 118), (224, 100)]
    for f in range(fx_frames):
        ox = f * CANVAS_W
        phase = f * (math.pi / 2.0)
        for i, (bx0, by_rel, rad) in enumerate(bubbles):
            y = bub_top + ((by_rel - f * 16) % bub_h)
            x = bx0 + int(round(math.sin(phase + i) * 2))
            if rad == 2:
                fx.px(ox + x, y - 1, "ray_lit")
                fx.px(ox + x, y + 1, "ray_mid")
                fx.px(ox + x - 1, y, "bubble_hi")
                fx.px(ox + x + 1, y, "ray_lit")
            else:
                fx.px(ox + x, y, "bubble_hi")
                fx.px(ox + x + 1, y + 1, "ray_lit")
        for i, (mx0, my0) in enumerate(motes):
            dx = int(round(math.cos(phase + i) * 2))
            dy = int(round(math.sin(phase + i) * 2))
            fx.px(ox + mx0 + dx, my0 + dy, "lamp_cream" if (f + i) % 2 == 0 else "lamp_gold")

    layers = {
        "00_sky.png": sky.buf,
        "01_far_bg.png": far.buf,
        "02_mid_bg.png": mid.buf,
        "03_ground_water.png": ground.buf,
        "04_props.png": props.buf,
        "05_ambient_fx.png": fx.buf,
    }

    scene_meta = {
        "id": "biblioteca",
        "order": 6,
        "code": "6-1",
        "name": "Biblioteca Submersa",
        "short": "Biblioteca",
        "description": "Estantes acolhedoras sob arcos submersos, abajur quente e bolhas suaves.",
        "mood": "night",
        "weather": "night",
        "tier": "free",
        "tag": "Novo · Foco",
        "unlockLevel": 1,
        "tileBg": "#275361",
        "icon": "book",
        "canvas": {"width": CANVAS_W, "height": CANVAS_H},
        "timer_safe_zone": TIMER_SAFE_ZONE,
        "timer_style": {
            "fg": PALETTE["lamp_cream"],
            "shadow": PALETTE["ink_void"],
            "accent": PALETTE["lamp_gold"],
        },
        "character_anchor": {
            "x": 160,
            "y": GROUND_Y,
            "behavior": "rest",
            "safe_zone": {"x": 128, "y": 102, "w": 64, "h": 40},
        },
        "preview_palette_4": [
            list(hex_to_rgb(PALETTE["ink_void"])),
            list(hex_to_rgb(PALETTE["water_mid"])),
            list(hex_to_rgb(PALETTE["ray_lit"])),
            list(hex_to_rgb(PALETTE["lamp_cream"])),
        ],
        "palette": list(PALETTE.values()),
        "layers": [
            {"id": "sky", "file": "00_sky.png", "parallax": 0.0, "behind_timer": True},
            {"id": "far_bg", "file": "01_far_bg.png", "parallax": 0.0, "behind_timer": True},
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
