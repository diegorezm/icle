"""Registered procedural pixel-art biome modules."""

from __future__ import annotations

from typing import Callable
import numpy as np

from . import biblioteca, castelo, floresta, lagoa, luar, ruinas

SceneBuilder = Callable[[], tuple[dict, dict[str, np.ndarray]]]

SCENES: dict[str, SceneBuilder] = {
    "floresta": floresta.build,
    "luar": luar.build,
    "ruinas": ruinas.build,
    "castelo": castelo.build,
    "lagoa": lagoa.build,
    "biblioteca": biblioteca.build,
}
