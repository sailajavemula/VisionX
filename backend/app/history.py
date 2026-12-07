"""Persistent JSON storage for VisionX detection history records."""

import json
from pathlib import Path
import threading

from .schemas import HistoryRecord


class DetectionHistoryStore:
    """Thread-safe JSON store managing detection history metadata and linked image cleanup."""

    def __init__(self, history_file: Path, uploads_dir: Path, outputs_dir: Path) -> None:
        self.history_file = history_file
        self.uploads_dir = uploads_dir.resolve()
        self.outputs_dir = outputs_dir.resolve()
        self._lock = threading.Lock()

        self.history_file.parent.mkdir(parents=True, exist_ok=True)
        self.uploads_dir.mkdir(parents=True, exist_ok=True)
        self.outputs_dir.mkdir(parents=True, exist_ok=True)

    def _read_raw(self) -> list[dict]:
        """Read raw JSON records from disk safely."""
        if not self.history_file.exists():
            return []
        try:
            content = self.history_file.read_text(encoding="utf-8")
            data = json.loads(content)
            return data if isinstance(data, list) else []
        except (OSError, json.JSONDecodeError):
            return []

    def _write_raw(self, items: list[dict]) -> None:
        """Atomically write history records to disk."""
        self.history_file.parent.mkdir(parents=True, exist_ok=True)
        temp_file = self.history_file.with_suffix(".tmp")
        temp_file.write_text(json.dumps(items, indent=2), encoding="utf-8")
        temp_file.replace(self.history_file)

    @staticmethod
    def _safe_unlink(directory: Path, filename: str) -> None:
        """Delete a file only if it resolves directly inside the target directory."""
        if not filename:
            return
        candidate = (directory / Path(filename).name).resolve()
        if candidate.parent == directory and candidate.exists() and candidate.is_file():
            candidate.unlink(missing_ok=True)

    def list_records(self) -> list[HistoryRecord]:
        """Return all valid history records sorted newest first."""
        with self._lock:
            raw_items = self._read_raw()

        records: list[HistoryRecord] = []
        for item in raw_items:
            try:
                records.append(HistoryRecord.model_validate(item))
            except Exception:
                continue
        return records

    def add_record(self, record: HistoryRecord) -> None:
        """Prepend a new detection history record and persist it to disk."""
        with self._lock:
            raw_items = self._read_raw()
            raw_items.insert(0, record.model_dump())
            self._write_raw(raw_items)

    def delete_record(self, record_id: str) -> bool:
        """Delete a single history record and its linked upload/output image files."""
        with self._lock:
            raw_items = self._read_raw()
            target = None
            remaining: list[dict] = []

            for item in raw_items:
                if item.get("record_id") == record_id and target is None:
                    target = item
                else:
                    remaining.append(item)

            if target is None:
                return False

            self._write_raw(remaining)

        self._safe_unlink(self.uploads_dir, str(target.get("original_filename", "")))
        self._safe_unlink(self.outputs_dir, str(target.get("output_filename", "")))
        return True

    def clear_all(self) -> int:
        """Delete every saved history record and clean up linked image files."""
        with self._lock:
            raw_items = self._read_raw()
            count = len(raw_items)
            self._write_raw([])

        for item in raw_items:
            self._safe_unlink(self.uploads_dir, str(item.get("original_filename", "")))
            self._safe_unlink(self.outputs_dir, str(item.get("output_filename", "")))
        return count
