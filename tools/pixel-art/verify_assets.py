#!/usr/bin/env -S uv run
# /// script
# requires-python = ">=3.11"
# dependencies = [
#   "pillow>=10.0.0",
#   "numpy>=1.26.0",
# ]
# ///
"""
Verify every scene in packages/ui/art/scenes/<id>/ strictly follows its scene.json
contract:
  - exact native canvas dimensions (or exact integer frames multiple for ambient_fx)
  - zero anti-aliasing / partial alpha
  - every opaque pixel strictly matches the locked hex palette in scene.json

Run this after manually polishing any PNG layer in Pixelorama or exporting from Tiled!

Usage:
  uv run tools/pixel-art/verify_assets.py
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

from contract import verify_palette  # noqa: E402

SCENES_DIR = REPO_ROOT / "packages" / "ui" / "art" / "scenes"


def verify_scene_dir(scene_dir: Path) -> None:
    meta_path = scene_dir / "scene.json"
    if not meta_path.exists():
        raise FileNotFoundError(f"Missing scene.json in {scene_dir}")
    meta = json.loads(meta_path.read_text(encoding="utf-8"))
    w = meta["canvas"]["width"]
    h = meta["canvas"]["height"]
    palette = meta["palette"]

    loaded: dict[str, np.ndarray] = {}
    for layer in meta["layers"]:
        layer_path = scene_dir / "layers" / layer["file"]
        if not layer_path.exists():
            raise FileNotFoundError(f"Missing layer {layer_path}")
        arr = np.array(Image.open(layer_path).convert("RGBA"), dtype=np.uint8)
        expected_w = w * int(layer.get("frames", 1))
        if arr.shape != (h, expected_w, 4):
            raise ValueError(
                f"{scene_dir.name}/{layer['file']}: expected ({h}, {expected_w}, 4), got {arr.shape}"
            )
        loaded[layer["file"]] = arr

    stats = verify_palette(loaded, palette)
    print(
        f"[VERIFIED] {meta['id']} ({w}x{h}): {len(loaded)} layers, "
        f"{len(palette)} colors, {sum(stats.values())} opaque pixels — 100% strict palette match."
    )


def main() -> int:
    scene_dirs = sorted(p for p in SCENES_DIR.iterdir() if p.is_dir())
    if not scene_dirs:
        print("No scene directories found.", file=sys.stderr)
        return 1
    for d in scene_dirs:
        verify_scene_dir(d)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
