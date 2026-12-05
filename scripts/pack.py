#!/usr/bin/env python3
"""Build an installable DSH bundle tarball.

The archive root is ``package/`` and only the manifest's ``files`` entries are
included. Building through Python's tarfile keeps macOS extended attributes out
of the archive: bsdtar turns ``com.apple.provenance`` into AppleDouble members
(``package/locale/._en.json``), which DSH then rejects when it scans locale
filenames.
"""

from __future__ import annotations

import fnmatch
import json
import sys
import tarfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SKIP_NAMES = {".DS_Store"}
SKIP_DIRS = {".git", "node_modules", "dist", "scripts"}


def is_junk(path: Path) -> bool:
    return path.name in SKIP_NAMES or path.name.startswith("._")


def collect(files_spec: list[str]) -> list[Path]:
    selected: list[Path] = []
    for spec in files_spec:
        if any(char in spec for char in "*?["):
            selected.extend(
                path
                for path in ROOT.glob(spec)
                if path.exists() and not is_junk(path)
            )
        else:
            path = ROOT / spec
            if not path.exists():
                sys.exit(f"pack: {spec} does not exist")
            selected.append(path)
    manifest = ROOT / "package.json"
    selected.append(manifest)
    return sorted(set(selected), key=lambda path: path.as_posix())


def add_tree(tar: tarfile.TarFile, path: Path, arcname: str) -> None:
    if path.is_dir():
        tar.add(path, arcname=arcname, recursive=False)
        for child in sorted(path.iterdir(), key=lambda item: item.name):
            if is_junk(child) or child.name in SKIP_DIRS:
                continue
            add_tree(tar, child, f"{arcname}/{child.name}")
    else:
        tar.add(path, arcname=arcname, recursive=False)


def main() -> int:
    manifest = json.loads((ROOT / "package.json").read_text(encoding="utf8"))
    name = manifest["name"].removeprefix("@").replace("/", "-")
    version = manifest["version"]
    files_spec = manifest.get("files", [])
    if not files_spec:
        sys.exit("pack: package.json declares no files")

    dist = ROOT / "dist"
    dist.mkdir(exist_ok=True)
    target = dist / f"{name}-{version}.tgz"

    with tarfile.open(target, "w:gz", format=tarfile.GNU_FORMAT) as tar:
        tar.add(ROOT, arcname="package", recursive=False)
        for entry in collect(files_spec):
            add_tree(tar, entry, f"package/{entry.relative_to(ROOT).as_posix()}")

    members = tarfile.open(target).getmembers()
    junk = [m.name for m in members if "/._" in m.name or m.name.startswith("._")]
    if junk:
        target.unlink()
        sys.exit(f"pack: refusing AppleDouble members: {junk[:3]}")

    print(f"pack: {target.relative_to(ROOT)} ({len(members)} members, {target.stat().st_size} bytes)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
