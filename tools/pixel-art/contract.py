"""
Shared Scene Contract & Pixel-Art Raster Engine for Icle.

Guarantees true 1:1 pixel grids with zero anti-aliasing, strict locked hex
palettes (verified via numpy), Bayer 2x2 ordered dithering, seamless
horizontal wrapping, modular PNG layer export, and scene.json metadata.
"""

from __future__ import annotations

import json
import math
from pathlib import Path
from typing import Iterable, Sequence

import numpy as np
from PIL import Image

CANVAS_W = 320
CANVAS_H = 180
GROUND_Y = 138

TIMER_SAFE_ZONE = {"x": 64, "y": 18, "w": 192, "h": 46}
HUD_LEFT_SAFE_ZONE = {"x": 6, "y": 6, "w": 92, "h": 24}
HUD_RIGHT_SAFE_ZONE = {"x": 222, "y": 6, "w": 92, "h": 24}

# Crisp Bayer 2x2 matrix normalized to [0, 1)
BAYER2 = np.array(
    [
        [0.0, 2.0],
        [3.0, 1.0],
    ],
    dtype=np.float32,
) / 4.0

# Crisp Bayer 4x4 matrix normalized to [0, 1)
BAYER4 = (
    np.array(
        [
            [0, 8, 2, 10],
            [12, 4, 14, 6],
            [3, 11, 1, 9],
            [15, 7, 13, 5],
        ],
        dtype=np.float32,
    )
    / 16.0
)


def hex_to_rgba(color: str) -> tuple[int, int, int, int]:
    """Convert #RRGGBB or #RRGGBBAA to an (R, G, B, A) tuple."""
    c = color.lstrip("#")
    if len(c) == 6:
        return (int(c[0:2], 16), int(c[2:4], 16), int(c[4:6], 16), 255)
    if len(c) == 8:
        return (int(c[0:2], 16), int(c[2:4], 16), int(c[4:6], 16), int(c[6:8], 16))
    raise ValueError(f"Invalid hex color: {color}")


def hex_to_rgb(color: str) -> tuple[int, int, int]:
    r, g, b, _ = hex_to_rgba(color)
    return (r, g, b)


def new_layer(w: int = CANVAS_W, h: int = CANVAS_H) -> np.ndarray:
    """Create a fully transparent (H, W, 4) uint8 pixel buffer."""
    return np.zeros((h, w, 4), dtype=np.uint8)


class PixelCanvas:
    """Strict 1:1 integer-grid drawing surface bound to a locked hex palette."""

    def __init__(
        self,
        palette: dict[str, str],
        w: int = CANVAS_W,
        h: int = CANVAS_H,
        wrap_x: bool = False,
    ) -> None:
        self.w = w
        self.h = h
        self.wrap_x = wrap_x
        self.palette_hex = palette
        self.rgba: dict[str, tuple[int, int, int, int]] = {
            name: hex_to_rgba(code) for name, code in palette.items()
        }
        self.buf = new_layer(w, h)

    def color(self, key: str) -> tuple[int, int, int, int]:
        return self.rgba[key]

    def px(self, x: int, y: int, key: str) -> None:
        if y < 0 or y >= self.h:
            return
        if self.wrap_x:
            x = x % self.w
        elif x < 0 or x >= self.w:
            return
        self.buf[y, x] = self.rgba[key]

    def clear_px(self, x: int, y: int) -> None:
        if y < 0 or y >= self.h:
            return
        if self.wrap_x:
            x = x % self.w
        elif x < 0 or x >= self.w:
            return
        self.buf[y, x] = (0, 0, 0, 0)

    def rect(self, x: int, y: int, w: int, h: int, key: str) -> None:
        if w <= 0 or h <= 0:
            return
        col = self.rgba[key]
        y0 = max(0, y)
        y1 = min(self.h, y + h)
        if y0 >= y1:
            return
        if not self.wrap_x:
            x0 = max(0, x)
            x1 = min(self.w, x + w)
            if x0 < x1:
                self.buf[y0:y1, x0:x1] = col
        else:
            for dx in range(w):
                xx = (x + dx) % self.w
                self.buf[y0:y1, xx] = col

    def dither_rect(
        self,
        x: int,
        y: int,
        w: int,
        h: int,
        key_a: str,
        key_b: str,
        ratio: float = 0.5,
        matrix: np.ndarray = BAYER2,
    ) -> None:
        """Fill a rectangle with an ordered Bayer dither mix between two palette colors."""
        ca = self.rgba[key_a]
        cb = self.rgba[key_b]
        mh, mw = matrix.shape
        for yy in range(max(0, y), min(self.h, y + h)):
            my = yy % mh
            for dx in range(w):
                xx = (x + dx) % self.w if self.wrap_x else x + dx
                if not self.wrap_x and (xx < 0 or xx >= self.w):
                    continue
                self.buf[yy, xx] = cb if ratio > matrix[my, xx % mw] else ca

    def sky_gradient(
        self,
        y0: int,
        y1: int,
        stops: Sequence[str],
        dither_band: int = 10,
        matrix: np.ndarray = BAYER2,
    ) -> None:
        """Draw a calm vertical sky gradient using strict Bayer 2x2 dithering between bands."""
        if not stops:
            return
        n = len(stops)
        height = max(1, y1 - y0)
        mh, mw = matrix.shape
        if n == 1:
            self.rect(0, y0, self.w, height, stops[0])
            return
        seg_h = height / n
        for y in range(max(0, y0), min(self.h, y1)):
            rel = y - y0
            # Map row to segment index and local transition
            pos = (rel / max(1, height - 1)) * (n - 1)
            idx = min(n - 2, int(pos))
            frac = pos - idx
            ca = self.rgba[stops[idx]]
            cb = self.rgba[stops[idx + 1]]
            # Keep solid calm bands with crisp dithered transition zones
            band_frac = max(0.08, min(0.45, dither_band / max(1.0, seg_h)))
            if frac < 0.5 - band_frac:
                t = 0.0
            elif frac > 0.5 + band_frac:
                t = 1.0
            else:
                t = (frac - (0.5 - band_frac)) / (2.0 * band_frac)
            row_thresh = matrix[y % mh]
            if t <= 0.0:
                self.buf[y, :] = ca
            elif t >= 1.0:
                self.buf[y, :] = cb
            else:
                mask = np.tile(t > row_thresh, (self.w + mw - 1) // mw)[: self.w]
                self.buf[y, mask] = cb
                self.buf[y, ~mask] = ca

    def hline(self, x0: int, x1: int, y: int, key: str) -> None:
        if x1 < x0:
            x0, x1 = x1, x0
        self.rect(x0, y, x1 - x0 + 1, 1, key)

    def vline(self, x: int, y0: int, y1: int, key: str) -> None:
        if y1 < y0:
            y0, y1 = y1, y0
        self.rect(x, y0, 1, y1 - y0 + 1, key)

    def line(self, x0: int, y0: int, x1: int, y1: int, key: str) -> None:
        """Crisp integer Bresenham line."""
        dx = abs(x1 - x0)
        dy = -abs(y1 - y0)
        sx = 1 if x0 < x1 else -1
        sy = 1 if y0 < y1 else -1
        err = dx + dy
        x, y = x0, y0
        while True:
            self.px(x, y, key)
            if x == x1 and y == y1:
                break
            e2 = 2 * err
            if e2 >= dy:
                err += dy
                x += sx
            if e2 <= dx:
                err += dx
                y += sy

    def circle(self, cx: int, cy: int, r: int, key: str, dither_ratio: float = 1.0) -> None:
        r2 = r * r
        for dy in range(-r, r + 1):
            for dx in range(-r, r + 1):
                if dx * dx + dy * dy <= r2:
                    if dither_ratio >= 1.0 or dither_ratio > BAYER2[(cy + dy) % 2, (cx + dx) % 2]:
                        self.px(cx + dx, cy + dy, key)

    def ellipse(self, cx: int, cy: int, rx: int, ry: int, key: str, dither_ratio: float = 1.0) -> None:
        if rx <= 0 or ry <= 0:
            return
        for dy in range(-ry, ry + 1):
            for dx in range(-rx, rx + 1):
                if (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) <= 1.0:
                    if dither_ratio >= 1.0 or dither_ratio > BAYER2[(cy + dy) % 2, (cx + dx) % 2]:
                        self.px(cx + dx, cy + dy, key)

    def dither_glow(
        self,
        cx: int,
        cy: int,
        r_inner: int,
        r_outer: int,
        key: str,
        only_empty: bool = False,
    ) -> None:
        """Draw a retro Bayer 2x2 radial halo around a lantern, moon, or window."""
        for dy in range(-r_outer, r_outer + 1):
            yy = cy + dy
            if yy < 0 or yy >= self.h:
                continue
            for dx in range(-r_outer, r_outer + 1):
                dist = math.hypot(dx, dy)
                if dist > r_outer:
                    continue
                xx = (cx + dx) % self.w if self.wrap_x else cx + dx
                if not self.wrap_x and (xx < 0 or xx >= self.w):
                    continue
                if only_empty and self.buf[yy, xx, 3] != 0:
                    continue
                if dist <= r_inner:
                    self.buf[yy, xx] = self.rgba[key]
                else:
                    t = 1.0 - (dist - r_inner) / max(1.0, r_outer - r_inner)
                    # Cap max outer density at 0.55 so the glow stays airy
                    if (t * 0.65) > BAYER2[yy % 2, xx % 2]:
                        self.buf[yy, xx] = self.rgba[key]

    def polygon(self, points: Sequence[tuple[int, int]], key: str) -> None:
        """Scanline-filled integer polygon (zero AA)."""
        if len(points) < 3:
            return
        ys = [p[1] for p in points]
        min_y = max(0, min(ys))
        max_y = min(self.h - 1, max(ys))
        n = len(points)
        for y in range(min_y, max_y + 1):
            xs: list[float] = []
            for i in range(n):
                x1, y1 = points[i]
                x2, y2 = points[(i + 1) % n]
                if (y1 <= y < y2) or (y2 <= y < y1):
                    t = (y - y1) / (y2 - y1)
                    xs.append(x1 + t * (x2 - x1))
            xs.sort()
            for i in range(0, len(xs) - 1, 2):
                x_start = int(math.floor(xs[i]))
                x_end = int(math.ceil(xs[i + 1]))
                self.hline(x_start, x_end, y, key)

    def stamp_pattern(
        self,
        x0: int,
        y0: int,
        rows: Sequence[str],
        mapping: dict[str, str],
        flip_x: bool = False,
    ) -> None:
        """Stamp an ASCII pixel grid using a char->palette_key mapping ('.' is transparent)."""
        for r, line in enumerate(rows):
            seq = line[::-1] if flip_x else line
            for c, ch in enumerate(seq):
                if ch in mapping:
                    self.px(x0 + c, y0 + r, mapping[ch])

    def to_image(self) -> Image.Image:
        return Image.fromarray(self.buf, mode="RGBA")


def alpha_composite_layers(layers: Sequence[np.ndarray]) -> np.ndarray:
    """Hard-pixel alpha composite (only alpha 0 or 255 supported — zero blending blur)."""
    h, w, _ = layers[0].shape
    out = np.zeros((h, w, 4), dtype=np.uint8)
    for layer in layers:
        # If layer is a horizontal spritesheet, use frame 0 (first w pixels)
        frame = layer[:, :w, :]
        opaque = frame[:, :, 3] > 0
        out[opaque] = frame[opaque]
    return out


def verify_palette(
    layers: dict[str, np.ndarray],
    allowed_hex: Iterable[str],
) -> dict[str, int]:
    """
    Verify strictly via numpy that EVERY pixel across all layers is either
    fully transparent (0, 0, 0, 0) or an exact RGBA match in allowed_hex.
    Returns pixel counts per layer. Raises ValueError on any violation.
    """
    allowed_rgba = {hex_to_rgba(h) for h in allowed_hex}
    allowed_packed = np.array(
        [
            (r << 24) | (g << 16) | (b << 8) | a
            for (r, g, b, a) in allowed_rgba
        ]
        + [0],
        dtype=np.uint32,
    )
    stats: dict[str, int] = {}
    for name, arr in layers.items():
        if arr.dtype != np.uint8 or arr.ndim != 3 or arr.shape[2] != 4:
            raise ValueError(f"Layer '{name}' must be (H, W, 4) uint8 RGBA, got {arr.shape} {arr.dtype}")
        # Reject partial alpha or non-zero RGB on alpha=0 pixels
        alpha = arr[:, :, 3]
        bad_alpha = (alpha != 0) & (alpha != 255)
        if np.any(bad_alpha):
            ys, xs = np.where(bad_alpha)
            raise ValueError(
                f"Layer '{name}' has anti-aliased/semi-transparent pixel at ({xs[0]}, {ys[0]}): "
                f"RGBA={tuple(int(v) for v in arr[ys[0], xs[0]])}"
            )
        r = arr[:, :, 0].astype(np.uint32)
        g = arr[:, :, 1].astype(np.uint32)
        b = arr[:, :, 2].astype(np.uint32)
        a = arr[:, :, 3].astype(np.uint32)
        packed = (r << 24) | (g << 16) | (b << 8) | a
        valid = np.isin(packed, allowed_packed)
        if not np.all(valid):
            ys, xs = np.where(~valid)
            px = tuple(int(v) for v in arr[ys[0], xs[0]])
            hex_found = f"#{px[0]:02x}{px[1]:02x}{px[2]:02x} (a={px[3]})"
            raise ValueError(
                f"Layer '{name}' contains out-of-palette pixel at ({xs[0]}, {ys[0]}): {hex_found}"
            )
        stats[name] = int(np.count_nonzero(alpha == 255))
    return stats


def draw_wireframe_box(
    buf: np.ndarray,
    rect: dict[str, int],
    rgba: tuple[int, int, int, int],
    dash: int = 3,
) -> None:
    """Draw a crisp 1px dashed wireframe rectangle onto a preview image buffer."""
    h, w, _ = buf.shape
    x0, y0 = rect["x"], rect["y"]
    x1, y1 = x0 + rect["w"] - 1, y0 + rect["h"] - 1
    for x in range(max(0, x0), min(w, x1 + 1)):
        if ((x - x0) // dash) % 2 == 0:
            if 0 <= y0 < h:
                buf[y0, x] = rgba
            if 0 <= y1 < h:
                buf[y1, x] = rgba
    for y in range(max(0, y0), min(h, y1 + 1)):
        if ((y - y0) // dash) % 2 == 0:
            if 0 <= x0 < w:
                buf[y, x0] = rgba
            if 0 <= x1 < w:
                buf[y, x1] = rgba


def render_preview_guides(composite: np.ndarray, scene_meta: dict) -> np.ndarray:
    """Overlay crisp guide boxes for timer safe zone, HUD zones, and character anchor."""
    out = composite.copy()
    h, w, _ = out.shape
    cyan = (114, 214, 224, 255)
    gold = (244, 206, 88, 255)
    rose = (232, 118, 128, 255)
    cream = (252, 245, 226, 255)

    draw_wireframe_box(out, scene_meta["timer_safe_zone"], cyan, dash=3)
    draw_wireframe_box(out, HUD_LEFT_SAFE_ZONE, cream, dash=2)
    draw_wireframe_box(out, HUD_RIGHT_SAFE_ZONE, cream, dash=2)

    anchor = scene_meta["character_anchor"]
    draw_wireframe_box(out, anchor["safe_zone"], gold, dash=3)

    # Ground line tick marks
    gy = anchor["y"]
    for x in range(0, w, 6):
        if 0 <= gy < h:
            out[gy, x] = rose
            if x + 1 < w:
                out[gy, x + 1] = rose

    # Anchor crosshair at (ax, ay)
    ax, ay = anchor["x"], anchor["y"]
    for d in range(-6, 7):
        if 0 <= ax + d < w and 0 <= ay < h:
            out[ay, ax + d] = rose
        if 0 <= ax < w and 0 <= ay + d < h:
            out[ay + d, ax] = rose
    if 0 <= ax < w and 0 <= ay < h:
        out[ay, ax] = cream
    return out


def save_scene_bundle(
    scene_meta: dict,
    layers: dict[str, np.ndarray],
    asset_dir: Path,
    preview_dir: Path | None = None,
) -> dict[str, int]:
    """Validate palette, export layers/*.png + scene.json, and optionally previews."""
    stats = verify_palette(layers, scene_meta["palette"])

    layers_dir = asset_dir / "layers"
    layers_dir.mkdir(parents=True, exist_ok=True)
    for filename, arr in layers.items():
        Image.fromarray(arr, mode="RGBA").save(layers_dir / filename, format="PNG", optimize=True)

    with (asset_dir / "scene.json").open("w", encoding="utf-8") as f:
        json.dump(scene_meta, f, indent=2, ensure_ascii=False)
        f.write("\n")

    if preview_dir is not None:
        preview_dir.mkdir(parents=True, exist_ok=True)
        ordered = [layers[item["file"]] for item in scene_meta["layers"]]
        comp = alpha_composite_layers(ordered)
        Image.fromarray(comp, mode="RGBA").save(preview_dir / "preview.png", format="PNG")
        guides = render_preview_guides(comp, scene_meta)
        Image.fromarray(guides, mode="RGBA").save(preview_dir / "preview_guides.png", format="PNG")

    return stats
