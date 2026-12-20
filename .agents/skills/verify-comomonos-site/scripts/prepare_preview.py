"""Copy a verified Pages build under a pull request path for GitHub Pages."""
import argparse
from pathlib import Path
import re
import shutil


# Include script imports, dynamic ROM URLs and HTML-escaped card metadata.
# A bare '/' also occurs in keyboard bindings and the emulator's filesystem.
LOCAL_URL = re.compile(
    r"""(\b(?:href|src|poster)=["']|url\(["']?|(?:["'`]|&quot;)(?=/(?:assets|games|vibes|_tools)/))/(?!/)"""
)


def prepare(site, root, base):
    if not re.fullmatch(r"/site-previews/pr-[1-9][0-9]*", base):
        raise ValueError("Expected /site-previews/pr-<number>")
    preview = root / base.lstrip("/")
    if preview.resolve().is_relative_to(site.resolve()):
        raise ValueError("Use a preview directory outside the Pages build")
    shutil.copytree(site, preview, symlinks=True, ignore=shutil.ignore_patterns("CNAME", ".*"))
    for path in preview.rglob("*"):
        if path.is_symlink():
            raise ValueError(f"Unexpected symlink in Pages output: {path}")
        if path.suffix not in {".html", ".js", ".css", ".json", ".svg"} or not path.is_file():
            continue
        original = path.read_bytes().decode()
        text = LOCAL_URL.sub(lambda match: match[1] + base + "/", original)
        if path.name == "index.html" and 'name="robots"' not in text:
            text = text.replace("<head>", '<head><meta name="robots" content="noindex, nofollow">', 1)
        if text != original:
            path.write_bytes(text.encode())


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site", type=Path)
    parser.add_argument("root", type=Path)
    parser.add_argument("base")
    args = parser.parse_args()
    prepare(args.site, args.root, args.base)
