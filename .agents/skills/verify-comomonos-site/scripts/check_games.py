"""Check game folders and optionally verify the site emitted by GitHub Pages."""
import argparse
import filecmp
import json
import re
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit

ROOT = Path(__file__).resolve().parents[4]
FIELDS = set("title section order device rom cover instructions itch url warning color shell motion "
             "tint coverTitle badge theme colorPalette".split())
THEME = set("paper ink accent trim border shade toolbar highlight button button-ink".split())
DEVICES = {".gb": {"classic", "color"}, ".gbc": {"color"}, ".gba": {"advance"}}
HEX = r"#[0-9a-fA-F]{6}"


def require(ok, message):
    if not ok:
        raise ValueError(message)


def asset(folder, name):
    require(isinstance(name, str) and re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9_./-]*", name)
            and all(part and not part.startswith((".", "_")) for part in name.split("/")),
            f"Expected a relative, publishable filename, got {name!r}")
    path = folder / name
    require(path.is_file() and path.stat().st_size, f"Missing or empty file {name}")
    return path


def destination(value):
    parts = urlsplit(value)
    return (parts.scheme == "https" and bool(parts.hostname)) or (
        value.startswith("/") and not value.startswith("//") and "\\" not in value)


class Instructions(HTMLParser):
    def __init__(self, folder):
        super().__init__()
        self.folder = folder
        self.articles = 0

    def handle_starttag(self, tag, attrs):
        self.articles += tag == "article"
        require(tag not in {"script", "iframe", "embed", "object", "base", "style", "link", "form"}
                and not any(k.startswith("on") for k, _ in attrs), "Use static guide markup")
        attrs = dict(attrs)
        if tag == "img":
            asset(self.folder, attrs.get("src"))
            require("alt" in attrs, "Guide images need alt text or an empty alt")
        if tag == "a":
            href = attrs.get("href", "")
            if not destination(href):
                asset(self.folder, href)


def check(folder):
    require(re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", folder.name), "Use a lowercase, hyphenated slug")
    require(not folder.is_symlink() and not any(p.is_symlink() for p in folder.rglob("*")), "No symlinks")
    game = json.loads(asset(folder, "metadata.json").read_text())
    require(isinstance(game, dict), "metadata.json must be an object")
    require(not game.keys() - FIELDS, f"Unknown fields: {game.keys() - FIELDS}")
    for key in game.keys() - {"order", "theme", "colorPalette"}:
        require(isinstance(game[key], str) and game[key].strip(), f"Empty or invalid {key}")
    require(game.get("title"), "Missing title")
    require(game.get("section") in ("games", "experiments"), "Choose games or experiments")
    order = game.get("order", 1000)
    require(type(order) is int and 0 <= order <= 99999, "Order must be an integer from 0 to 99999")
    device = game.get("device")
    require(device in ("pc", "classic", "color", "advance"), "Unknown device")
    if "motion" in game:
        require(game["motion"] in ("bob", "shimmy", "swing", "hop", "dash"), "Unknown motion")
    for key in ("url", "itch"):
        if key in game:
            require(destination(game[key]), f"Invalid {key} destination")
    for key in ("color", "shell", "tint"):
        if key in game:
            require(re.fullmatch(HEX, game[key]), f"Invalid {key} color")
    theme = game.get("theme", {})
    require(isinstance(theme, dict) and theme.keys() <= THEME, "Unknown theme properties")
    for key, value in theme.items():
        require(re.fullmatch(HEX + r"(?:[a-fA-F0-9]{2})?", value), f"Invalid theme color {key}")
    asset(folder, game.get("cover", "cover.png"))
    if "rom" in game:
        rom = asset(folder, game["rom"])
        require(device in DEVICES.get(rom.suffix, ()), f"{device} cannot play {rom.name}")
        if "colorPalette" in game:
            colors = game["colorPalette"]
            require(rom.suffix == ".gb" and isinstance(colors, list) and len(colors) == 4
                    and all(re.fullmatch(HEX, theme.get(key, "")) for key in colors),
                    "colorPalette needs four six-digit theme colors for a .gb cartridge")
        guide = asset(folder, game.get("instructions", "instructions.html"))
        parser = Instructions(guide.parent)
        parser.feed(guide.read_text())
        parser.close()
        require(parser.articles == 1, "Use a single article for instructions")
    else:
        require(game.get("url") or game.get("itch"), "Provide a ROM or a link")
    return game


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.cards = []
        self.links = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "section":
            self.section = attrs.get("id")
        if tag == "a" and attrs.get("href"):
            self.links.append(attrs["href"])
        if tag == "a" and "data-slug" in attrs:
            self.cards.append((self.section, attrs["data-slug"], json.loads(attrs["data-game"]), attrs["href"]))


def check_vibes(site):
    directory = Page()
    directory.feed((site / "vibes/index.html").read_text())
    projects = [path for path in (ROOT / "vibes").glob("*/index.html")
                if not path.parent.name.startswith((".", "_"))]
    expected = sorted(f"/vibes/{path.parent.name}/" for path in projects)
    links = sorted(unquote(urljoin("/vibes/", href)) for href in directory.links)
    require(links == expected, "Published Vibes links differ from the standalone project folders")
    for path in projects:
        require((site / path.relative_to(ROOT)).is_file(), f"Missing published project {path.parent.name}")


def check_build(site, games):
    page = Page()
    page.feed((site / "index.html").read_text())
    expected = []
    for section in ("games", "experiments"):
        for slug, game in sorted(games.items(), key=lambda item: (item[1].get("order", 1000), item[0])):
            if game["section"] == section:
                href = game.get("url") or game.get("itch") or f"/games/{slug}/{game['rom']}"
                expected.append((section, slug, game, href))
    require(page.cards == expected, "Published cards, order or links differ from metadata")
    home_paths = (urlsplit(urljoin("/", href)).path for href in page.links)
    require(not any(path == "/vibes" or path.startswith("/vibes/") for path in home_paths),
            "Keep Vibes unlisted on the homepage")
    check_vibes(site)
    for slug in games:
        require(check(site / "games" / slug) == games[slug], f"Missing published files for {slug}")
        if "rom" in games[slug]:
            path = Path("games", slug, games[slug]["rom"])
            require(filecmp.cmp(ROOT / path, site / path, shallow=False), f"Published {path} differs")
    for name in ("game.js", "game.wasm", "runtime.html", "index.html"):
        path = Path("games/comomonos", name)
        require(filecmp.cmp(ROOT / path, site / path, shallow=False), f"Published {path} differs")
    for doc in ("README", "AGENTS", "CONTRIBUTING"):
        for suffix in (".md", ".html"):
            require(not (site / (doc + suffix)).exists(), f"Unexpected publication of {doc}{suffix}")
    for private in (".agents", "_tools", ".github", "_includes", "home.html", "mise.toml", "mise.local.toml", "mise.lock"):
        require(not (site / private).exists(), f"Unexpected publication of {private}")
    require((site / "CNAME").read_bytes() == (ROOT / "CNAME").read_bytes(), "CNAME differs")


def main():
    require(not (ROOT / ".nojekyll").exists(), "Pages must build the galleries with Jekyll")
    require(not (ROOT / "point-and-click-adventure").exists(), "Keep the adventure in games/comomonos")
    adventure = ROOT / "games/comomonos"
    size = (adventure / "game.wasm").stat().st_size
    require(f"var BYTES = {size}," in (adventure / "runtime.html").read_text(),
            "The adventure loading size differs from game.wasm")
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--site", type=Path, help="directory containing a local Pages build")
    args = parser.parse_args()
    games = {}
    for folder in sorted((ROOT / "games").iterdir()):
        if folder.is_dir():
            try:
                games[folder.name] = check(folder)
            except (OSError, ValueError, TypeError) as error:
                raise SystemExit(f"{folder}: {error}") from error
    require(games, "Missing game folders")
    if args.site:
        check_build(args.site, games)
    print(f"Checked {len(games)} game folders" + (" and Pages output" if args.site else ""))


if __name__ == "__main__":
    main()
