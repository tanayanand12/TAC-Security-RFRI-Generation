import json
from pathlib import Path
from typing import Any

from . import get_logger

logger = get_logger(__name__)


def load_cache(path: Path) -> Any | None:
    """Load JSON data from the given cache path if it exists."""
    if not path.exists():
        logger.debug("Cache miss (file not found): %s", path)
        return None

    try:
        data = json.loads(path.read_text(encoding="utf-8"))
        logger.debug("Loaded cache from %s", path)
        return data
    except Exception as exc:
        logger.warning("Failed to load cache %s: %s", path, exc, exc_info=True)
        return None


def save_cache(path: Path, data: Any) -> None:
    """Persist JSON-serialisable data to the cache path."""
    path.parent.mkdir(parents=True, exist_ok=True)
    try:
        path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
        logger.debug("Saved cache to %s", path)
    except Exception as exc:
        logger.error("Failed to save cache %s: %s", path, exc, exc_info=True)
