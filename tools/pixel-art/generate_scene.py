#!/usr/bin/env -S uv run
# /// script
# requires-python = ">=3.11"
# dependencies = [
#   "pillow>=10.0.0",
#   "numpy>=1.26.0",
# ]
# ///
"""
Generate modular layered pixel-art study scenarios (`layers/` + `scene.json`)
and verify strict palette compliance via numpy.

Usage:
  uv run tools/pixel-art/generate_scene.py --scene floresta
  uv run tools/pixel-art/generate_scene.py --all
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO_ROOT = HERE.parent.parent
if str(HERE) not in sys.path:
    sys.path.insert(0, str(HERE))

from contract import save_scene_bundle  # noqa: E402
from scenes import SCENES  # noqa: E402


def main() -> int:
    parser = argparse.ArgumentParser(description="Generate Icle layered pixel-art scenes.")
    group = parser.add_mutually_exclusive_group()
    group.add_argument("--scene", choices=sorted(SCENES.keys()), help="Single biome id to generate.")
    group.add_argument("--all", action="store_true", help="Generate all registered biomes (default).")
    parser.add_argument(
        "--out-assets",
        type=Path,
        default=REPO_ROOT / "packages" / "ui" / "art" / "scenes",
        help="Destination directory for Icle runtime assets.",
    )
    parser.add_argument(
        "--out-previews",
        type=Path,
        default=HERE / "out",
        help="Destination directory for preview.png and preview_guides.png.",
    )
    args = parser.parse_args()

    targets = [args.scene] if args.scene else list(SCENES.keys())
    for scene_id in targets:
        scene_meta, layers = SCENES[scene_id]()
        asset_dir = args.out_assets / scene_id
        preview_dir = args.out_previews / scene_id
        stats = save_scene_bundle(scene_meta, layers, asset_dir=asset_dir, preview_dir=preview_dir)
        total_px = sum(stats.values())
        print(
            f"[OK] {scene_id} ({scene_meta['code']} · {scene_meta['name']}): "
            f"{len(layers)} layers, {len(scene_meta['palette'])} locked colors, "
            f"{total_px} opaque px verified -> {asset_dir.relative_to(REPO_ROOT)}"
        )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
