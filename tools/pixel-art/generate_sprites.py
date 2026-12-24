#!/usr/bin/env -S uv run
# /// script
# requires-python = ">=3.11"
# dependencies = [
#   "pillow>=10.0.0",
#   "numpy>=1.26.0",
# ]
# ///
"""
Generate pixel-art character spritesheets (32x32, idle/walk/study x 4 frames),
16x16 HUD face portraits, and 32x32 hat overlays from packages/ui/art/catalog.json.

Adding a new skin in catalog.json automatically generates its animated pixel-art
spritesheet and HUD portrait with zero manual drawing.

Usage:
  uv run tools/pixel-art/generate_sprites.py
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
REPO_ROOT = HERE.parent.parent
if str(HERE) not in sys.path:
    sys.path.insert(0, str(HERE))

from contract import hex_to_rgba, new_layer, verify_palette  # noqa: E402

CATALOG_PATH = REPO_ROOT / "packages" / "ui" / "art" / "catalog.json"
OUT_SPRITES = REPO_ROOT / "packages" / "ui" / "art" / "sprites"
OUT_PREVIEW = HERE / "out" / "sprites_preview.png"

CELL = 32
FRAMES = 4
ROWS = 3  # 0: idle, 1: walk, 2: study

# Shared cozy book & accent colors for study pose + hats
PROP_COLORS: dict[str, str] = {
    "book_ink": "#2c221b",
    "book_cover": "#6e3b45",
    "book_cover_hi": "#9c5660",
    "book_page": "#f5ebd4",
    "book_shade": "#d4c09b",
    "gold_hi": "#fae3a2",
    "gold": "#e6b84c",
    "gold_shade": "#b38126",
    "cap_dark": "#2d221c",
    "cap_mid": "#4a382e",
    "cap_lit": "#695143",
    "mage_dark": "#4d3f6e",
    "mage_mid": "#7562a1",
    "mage_lit": "#9c8ac7",
    "ruby": "#cc646c",
    "spark": "#fff4cf",
}


def _set_px(buf: np.ndarray, x: int, y: int, rgba: tuple[int, int, int, int]) -> None:
    h, w, _ = buf.shape
    if 0 <= x < w and 0 <= y < h:
        buf[y, x] = rgba


def _fill_ellipse(
    buf: np.ndarray,
    cx: float,
    cy: float,
    rx: float,
    ry: float,
    rgba: tuple[int, int, int, int],
) -> None:
    h, w, _ = buf.shape
    for y in range(max(0, int(cy - ry - 1)), min(h, int(cy + ry + 2))):
        for x in range(max(0, int(cx - rx - 1)), min(w, int(cx + rx + 2))):
            if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1.0:
                buf[y, x] = rgba


def _add_outline(cell: np.ndarray, ink_rgba: tuple[int, int, int, int]) -> np.ndarray:
    """Apply a crisp 1px 4-connected outline around opaque pixels."""
    out = cell.copy()
    opaque = cell[:, :, 3] > 0
    h, w, _ = cell.shape
    border = np.zeros((h, w), dtype=bool)
    border[1:, :] |= opaque[:-1, :]
    border[:-1, :] |= opaque[1:, :]
    border[:, 1:] |= opaque[:, :-1]
    border[:, :-1] |= opaque[:, 1:]
    border &= ~opaque
    out[border] = ink_rgba
    return out


def draw_axolotl_frame(
    skin_pal: dict[str, str | None],
    anim: str,
    frame: int,
) -> np.ndarray:
    """
    Draw a single 32x32 native pixel-art axolotl frame.
    Feet rest cleanly at y = 30 (leaving y = 31 clear for ground contact).
    Head top sits around y = 10..11 so hats anchor at (16, 10) across every pose.
    """
    c = {k: hex_to_rgba(v) for k, v in skin_pal.items() if v is not None}
    p = {k: hex_to_rgba(v) for k, v in PROP_COLORS.items()}
    spot_col = c.get("spot")

    cell = new_layer(CELL, CELL)

    # Vertical bob per animation frame (synchronized with catalog.json)
    if anim == "walk":
        bob = [0, -1, 0, -1][frame]
        tail_dy = [0, -1, 1, 0][frame]
        gill_dx = [0, 0, 1, 0][frame]
    elif anim == "study":
        bob = [0, 0, -1, 0][frame]
        tail_dy = [0, 1, 1, 0][frame]
        gill_dx = [0, 1, 0, 0][frame]
    else:  # idle
        bob = [0, 0, -1, 0][frame]
        tail_dy = [0, 0, -1, 0][frame]
        gill_dx = [0, 0, 1, 0][frame]

    # --- 1. Cute swishing tail (extends to the left when walking right, cozy curl when resting) ---
    tail_y = 24 + bob + tail_dy
    if anim == "walk":
        # Swishing tail trailing behind to the left
        for dx, dy, col_key in [
            (-8, 1, "gill"),
            (-7, 0, "body_shade"),
            (-7, 1, "gill"),
            (-6, -1, "gill_hi"),
            (-6, 0, "body"),
            (-6, 1, "body_shade"),
            (-5, 0, "body"),
            (-5, 1, "body_shade"),
            (-4, 0, "body"),
        ]:
            _set_px(cell, 15 + dx, tail_y + dy, c[col_key])
    else:
        # Tail tucked neatly on the right side
        for dx, dy, col_key in [
            (5, 1, "body"),
            (6, 0, "body"),
            (6, 1, "body_shade"),
            (7, -1, "gill_hi"),
            (7, 0, "body"),
            (7, 1, "body_shade"),
            (8, -1, "gill"),
            (8, 0, "body_shade"),
            (8, 1, "gill"),
        ]:
            _set_px(cell, 15 + dx, tail_y + dy, c[col_key])

    # --- 2. Cute little feet ---
    if anim == "walk":
        # 4-frame alternating walk stride
        leg_positions = [
            (12, 29, 18, 28),
            (14, 29, 17, 29),
            (13, 28, 18, 29),
            (12, 29, 19, 29),
        ][frame]
        lx, ly, rx, ry = leg_positions
        for fx, fy in ((lx, ly), (rx, ry)):
            cell[fy - 1 : fy + 1, fx : fx + 3] = c["body_shade"]
            cell[fy - 1, fx : fx + 2] = c["body"]
    else:
        # Sitting feet resting neatly at y=29..30
        for fx in (11, 18):
            cell[28:30, fx : fx + 3] = c["body_shade"]
            cell[28, fx : fx + 2] = c["body"]

    # --- 3. Chubby torso + pale belly ---
    body_cy = 23 + bob
    _fill_ellipse(cell, 15.5, body_cy + 1, 5.2, 4.6, c["body_shade"])
    _fill_ellipse(cell, 15.5, body_cy, 5.0, 4.2, c["body"])
    _fill_ellipse(cell, 15.5, body_cy + 1.2, 3.0, 2.8, c["belly"])

    # Little arms
    if anim == "study":
        # Arms raised slightly holding the open book
        cell[23 + bob : 25 + bob, 9:12] = c["body"]
        cell[23 + bob : 25 + bob, 20:23] = c["body"]
    else:
        arm_dy = [0, 1, 0, -1][frame] if anim == "walk" else 0
        cell[22 + bob + arm_dy : 25 + bob + arm_dy, 10:12] = c["body"]
        cell[22 + bob - arm_dy : 25 + bob - arm_dy, 20:22] = c["body"]

    # --- 4. Feathered external gills (3 iconic fronds on each side) ---
    hy = 15 + bob
    left_gills = [
        [(8, hy - 3), (7 - gill_dx, hy - 4), (6 - gill_dx, hy - 4)],
        [(7, hy), (6 - gill_dx, hy), (5 - gill_dx, hy)],
        [(8, hy + 2), (7 - gill_dx, hy + 3), (6 - gill_dx, hy + 3)],
    ]
    right_gills = [
        [(23, hy - 3), (24 + gill_dx, hy - 4), (25 + gill_dx, hy - 4)],
        [(24, hy), (25 + gill_dx, hy), (26 + gill_dx, hy)],
        [(23, hy + 2), (24 + gill_dx, hy + 3), (25 + gill_dx, hy + 3)],
    ]
    for branch in left_gills + right_gills:
        for i, (gx, gy) in enumerate(branch):
            col = c["gill_hi"] if i == 2 else (c["gill"] if i == 1 else c["gill_shade"])
            _set_px(cell, gx, gy, col)
            _set_px(cell, gx, gy + 1, c["gill_shade"] if i < 2 else c["gill"])

    # --- 5. Big round cozy head (aligned so hats sit flush at y=10) ---
    _fill_ellipse(cell, 15.5, hy + 0.6, 7.2, 5.2, c["body_shade"])
    _fill_ellipse(cell, 15.5, hy, 7.0, 4.8, c["body"])
    # Top highlight sheen
    _fill_ellipse(cell, 14.5, hy - 2.3, 4.2, 1.5, c["body_hi"])

    # Optional golden wild-type spots (e.g., selvagem skin)
    if spot_col is not None:
        for sx, sy in [(11, hy - 2), (19, hy - 2), (17, hy - 3), (12, body_cy + 2)]:
            _set_px(cell, sx, sy, spot_col)

    # --- 6. Face: eyes (blinking on idle frame 3), rosy cheeks, cozy smile ---
    face_shift = 1 if anim == "walk" else 0
    ex_l = 12 + face_shift
    ex_r = 18 + face_shift
    ey = hy + (1 if anim == "study" else 0)
    blinking = anim == "idle" and frame == 3

    if blinking:
        cell[ey + 1, ex_l : ex_l + 2] = c["eye"]
        cell[ey + 1, ex_r : ex_r + 2] = c["eye"]
    else:
        # 2x2 expressive eyes with 1px white specular highlight
        cell[ey : ey + 2, ex_l : ex_l + 2] = c["eye"]
        cell[ey : ey + 2, ex_r : ex_r + 2] = c["eye"]
        _set_px(cell, ex_l, ey, c["eye_hi"])
        _set_px(cell, ex_r, ey, c["eye_hi"])

    # Rosy cheeks
    cell[ey + 2, ex_l - 2 : ex_l] = c["cheek"]
    cell[ey + 2, ex_r + 2 : ex_r + 4] = c["cheek"]

    # Gentle smile
    mx = 15 + face_shift
    _set_px(cell, mx - 1, ey + 2, c["ink"])
    _set_px(cell, mx, ey + 3, c["ink"])
    _set_px(cell, mx + 1, ey + 3, c["ink"])
    _set_px(cell, mx + 2, ey + 2, c["ink"])

    # --- 7. Apply crisp 1px dark outline to character body ---
    cell = _add_outline(cell, c["ink"])

    # --- 8. Study pose: open cozy book held in front + gentle focus sparkle ---
    if anim == "study":
        by = 23 + bob
        book = new_layer(CELL, CELL)
        # Hardcover burgundy spine & boards
        book[by + 1 : by + 6, 10:22] = p["book_cover"]
        book[by + 1, 10:22] = p["book_cover_hi"]
        # Cream open pages
        book[by : by + 5, 11:16] = p["book_page"]
        book[by : by + 5, 16:21] = p["book_page"]
        book[by + 1 : by + 5, 15:17] = p["book_shade"]
        # Tiny ink text lines on pages
        book[by + 1, 12:15] = p["book_shade"]
        book[by + 3, 12:15] = p["book_shade"]
        book[by + 1, 17:20] = p["book_shade"]
        book[by + 3, 17:20] = p["book_shade"]
        # Page-turn highlight on frame 2
        if frame == 2:
            book[by - 1, 15:18] = p["book_page"]
        book = _add_outline(book, p["book_ink"])
        # Composite book over character
        mask = book[:, :, 3] > 0
        cell[mask] = book[mask]
        # Little paws gripping book sides
        cell[by + 2 : by + 4, 9:11] = c["body"]
        cell[by + 2 : by + 4, 21:23] = c["body"]
        # Tiny floating focus sparkle above book/head
        sp_pos = [(25, 11), (26, 9), (25, 8), (24, 10)][frame]
        _set_px(cell, sp_pos[0], sp_pos[1], p["gold"])
        if frame % 2 == 1:
            _set_px(cell, sp_pos[0], sp_pos[1] - 1, p["spark"])
            _set_px(cell, sp_pos[0], sp_pos[1] + 1, p["spark"])
            _set_px(cell, sp_pos[0] - 1, sp_pos[1], p["spark"])
            _set_px(cell, sp_pos[0] + 1, sp_pos[1], p["spark"])

    return cell


def draw_axolotl_portrait(skin_pal: dict[str, str | None]) -> np.ndarray:
    """Crisp 16x16 pixel-art face icon for the in-game HUD emblem."""
    c = {k: hex_to_rgba(v) for k, v in skin_pal.items() if v is not None}
    spot_col = c.get("spot")
    img = new_layer(16, 16)
    # Gills
    for gy in (6, 9, 12):
        img[gy : gy + 2, 1:3] = c["gill"]
        img[gy, 1] = c["gill_hi"]
        img[gy : gy + 2, 13:15] = c["gill"]
        img[gy, 14] = c["gill_hi"]
    # Head
    _fill_ellipse(img, 7.5, 9.2, 5.2, 4.3, c["body_shade"])
    _fill_ellipse(img, 7.5, 8.8, 5.0, 4.0, c["body"])
    _fill_ellipse(img, 7.0, 6.8, 3.0, 1.2, c["body_hi"])
    if spot_col is not None:
        img[6, 5] = spot_col
        img[6, 10] = spot_col
    # Eyes & cheeks
    img[8:10, 4:6] = c["eye"]
    img[8:10, 10:12] = c["eye"]
    img[8, 4] = c["eye_hi"]
    img[8, 10] = c["eye_hi"]
    img[10, 3:5] = c["cheek"]
    img[10, 11:13] = c["cheek"]
    img[11, 7:9] = c["ink"]
    return _add_outline(img, c["ink"])


def draw_hat(hat_id: str) -> np.ndarray:
    """Draw a 32x32 pixel-art hat aligned to head top (y=10, cx=16)."""
    p = {k: hex_to_rgba(v) for k, v in PROP_COLORS.items()}
    cell = new_layer(CELL, CELL)

    if hat_id == "capelo":
        # Graduation mortarboard + golden tassel
        cell[8:11, 12:20] = p["cap_dark"]
        # Diamond top board
        for dy, half_w in [(0, 2), (1, 5), (2, 8), (3, 5), (4, 2)]:
            y = 5 + dy
            cell[y, 16 - half_w : 16 + half_w] = p["cap_mid"] if dy < 3 else p["cap_dark"]
        cell[6, 13:19] = p["cap_lit"]
        cell[7, 15:17] = p["gold"]
        # Hanging gold tassel on right
        cell[7:12, 23] = p["gold"]
        cell[11:13, 22:24] = p["gold_hi"]
        cell[12, 23] = p["gold_shade"]
        return _add_outline(cell, p["book_ink"])

    if hat_id == "mago":
        # Pointed wizard hat with star emblem
        # Brim
        cell[9:11, 9:23] = p["mage_mid"]
        cell[10, 10:22] = p["mage_dark"]
        # Pointed cone
        for dy, (x0, x1) in enumerate([
            (16, 18),
            (15, 19),
            (14, 19),
            (13, 20),
            (12, 20),
            (12, 21),
            (11, 21),
        ]):
            y = 2 + dy
            cell[y, x0:x1] = p["mage_mid"]
            cell[y, x0 : min(x0 + 2, x1)] = p["mage_lit"]
            cell[y, max(x0, x1 - 1) : x1] = p["mage_dark"]
        # Golden band + star
        cell[8, 11:21] = p["gold"]
        cell[5, 16] = p["gold_hi"]
        cell[6, 15:18] = p["gold"]
        cell[7, 16] = p["gold_hi"]
        return _add_outline(cell, p["book_ink"])

    if hat_id == "coroa":
        # Royal legend crown with ruby jewels
        cell[8:11, 11:21] = p["gold"]
        cell[10, 11:21] = p["gold_shade"]
        # Three peaks
        for px in (11, 15, 19):
            cell[5:8, px : px + 2] = p["gold"]
            cell[5, px] = p["gold_hi"]
        cell[4, 15:17] = p["gold_hi"]
        # Rubies
        cell[9, 12] = p["ruby"]
        cell[9, 15:17] = p["ruby"]
        cell[9, 19] = p["ruby"]
        return _add_outline(cell, p["book_ink"])

    raise ValueError(f"Unknown hat id: {hat_id}")


def main() -> int:
    catalog = json.loads(CATALOG_PATH.read_text(encoding="utf-8"))
    chars_dir = OUT_SPRITES / "characters"
    faces_dir = OUT_SPRITES / "faces"
    hats_dir = OUT_SPRITES / "hats"
    hats_dir.mkdir(parents=True, exist_ok=True)

    manifest = {
        "spriteSize": CELL,
        "portraitSize": 16,
        "framesPerAnim": FRAMES,
        "animations": ["idle", "walk", "study"],
        "models": {},
        "hats": {},
    }

    # Build hats
    hat_images: dict[str, np.ndarray] = {}
    for hat in catalog["hats"]:
        hid = hat["id"]
        arr = draw_hat(hid)
        verify_palette({f"hat_{hid}": arr}, PROP_COLORS.values())
        rel = f"hats/{hid}.png"
        Image.fromarray(arr, mode="RGBA").save(OUT_SPRITES / rel, format="PNG", optimize=True)
        manifest["hats"][hid] = rel
        hat_images[hid] = arr
        print(f"[OK] hat '{hid}' -> packages/ui/art/sprites/{rel}")

    # Build character models x skins
    preview_rows: list[np.ndarray] = []
    for model in catalog["models"]:
        mid = model["id"]
        (chars_dir / mid).mkdir(parents=True, exist_ok=True)
        (faces_dir / mid).mkdir(parents=True, exist_ok=True)
        manifest["models"][mid] = {"skins": {}, "faces": {}, "hatAnchor": model["hatAnchor"], "animations": model["animations"]}

        for skin in catalog["skins"]:
            sid = skin["id"]
            skin_pal = skin["pixel"]
            allowed = [v for v in skin_pal.values() if v is not None] + list(PROP_COLORS.values())

            sheet = new_layer(CELL * FRAMES, CELL * ROWS)
            for row_idx, anim in enumerate(("idle", "walk", "study")):
                for f in range(FRAMES):
                    frame_buf = draw_axolotl_frame(skin_pal, anim, f)
                    sheet[row_idx * CELL : (row_idx + 1) * CELL, f * CELL : (f + 1) * CELL] = frame_buf

            face = draw_axolotl_portrait(skin_pal)
            verify_palette({f"{mid}_{sid}_sheet": sheet, f"{mid}_{sid}_face": face}, allowed)

            sheet_rel = f"characters/{mid}/{sid}.png"
            face_rel = f"faces/{mid}/{sid}.png"
            Image.fromarray(sheet, mode="RGBA").save(OUT_SPRITES / sheet_rel, format="PNG", optimize=True)
            Image.fromarray(face, mode="RGBA").save(OUT_SPRITES / face_rel, format="PNG", optimize=True)

            manifest["models"][mid]["skins"][sid] = sheet_rel
            manifest["models"][mid]["faces"][sid] = face_rel
            preview_rows.append(sheet)
            print(f"[OK] sprite '{mid}/{sid}' ({sheet.shape[1]}x{sheet.shape[0]}) + face 16x16 verified")

    with (OUT_SPRITES / "manifest.json").open("w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2, ensure_ascii=False)
        f.write("\n")

    # Build a neat preview sheet (all skins stacked + hats row) for visual inspection
    OUT_PREVIEW.parent.mkdir(parents=True, exist_ok=True)
    hat_strip = new_layer(CELL * FRAMES, CELL)
    for idx, hid in enumerate(hat_images):
        hat_strip[:, idx * CELL : (idx + 1) * CELL] = hat_images[hid]
    bg = np.full((len(preview_rows) * CELL * ROWS + CELL, CELL * FRAMES, 4), (45, 38, 33, 255), dtype=np.uint8)
    stacked = np.vstack(preview_rows + [hat_strip])
    mask = stacked[:, :, 3] > 0
    bg[mask] = stacked[mask]
    Image.fromarray(bg, mode="RGBA").save(OUT_PREVIEW, format="PNG")
    print(f"[OK] sprites preview saved -> {OUT_PREVIEW.relative_to(REPO_ROOT)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
