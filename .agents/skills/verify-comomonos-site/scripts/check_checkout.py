"""Check an isolated working copy or exactly what a fresh checkout of HEAD contains."""
import argparse
import os
from pathlib import Path
import shutil
import subprocess
import tarfile
import tempfile

ROOT = Path(__file__).resolve().parents[4]
SCRIPTS = Path(__file__).resolve().parent


def snapshot(dest, committed):
    if committed:
        archive = dest.parent / "head.tar"
        subprocess.run(["git", "archive", "--output", archive, "HEAD"], cwd=ROOT, check=True)
        with tarfile.open(archive) as source:
            source.extractall(dest, filter="data")
        return
    files = subprocess.check_output(
        ["git", "ls-files", "-z", "--cached", "--others", "--exclude-standard"],
        cwd=ROOT)
    for name in os.fsdecode(files).split("\0"):
        if not name or name.startswith((".aws/", ".codex/")):
            continue
        src = ROOT / name
        if src.is_symlink():
            raise SystemExit(f"Unexpected symlink in website snapshot: {name}")
        if src.is_file():
            (dest / name).parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(src, dest / name)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--committed", action="store_true", help="Test local HEAD without pending edits")
    parser.add_argument("--browser", action="store_true", help="Exercise the plain Python preview without development tools")
    args = parser.parse_args()
    if not shutil.which("git"):
        raise SystemExit("Install Git to check a snapshot or run sh _tools/check.sh on the working tree.")
    with tempfile.TemporaryDirectory(prefix="comomonos-") as tmp:
        dest = Path(tmp) / "checkout"
        snapshot(dest, args.committed)
        subprocess.run(["sh", "_tools/check.sh"], cwd=dest, check=True)
        if args.browser:
            # Keep the test driver outside the served tree. The preview needs no skills.
            for name in (".agents", "mise.toml", "mise.local.toml", "mise.lock"):
                if (dest / name).exists():
                    (dest / name).rename(Path(tmp) / name)
            tools = dest / "_tools"
            tools.rename(Path(tmp) / "tools")
            tools.mkdir()
            (Path(tmp) / "tools/preview.js").rename(tools / "preview.js")
            subprocess.run(["node", SCRIPTS / "check_browser.mjs", dest], check=True)


if __name__ == "__main__":
    main()
