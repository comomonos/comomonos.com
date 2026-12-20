"""Import verified stable release assets into existing Comomonos game folders."""
import argparse
import hashlib
import io
import json
import re
import subprocess
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
LOCK = Path(".github/game-releases.json")
# Slugs also identify the private repositories under github.com/comomonos.
ASSETS = {
    "comomonos": "Comomonos-{version}-web.zip",
    "gritmoon": "gritmoon-{tag}.zip",
    "grimfish": "grimfish-{tag}.gbc",
    "grimgate-dx": "grimgate-dx-{tag}.gbc",
}
MAX_BYTES = 64 * 1024 * 1024


def require(condition, message):
    if not condition:
        raise ValueError(message)


def version(tag):
    require(re.fullmatch(r"v\d+\.\d+(?:\.\d+)?", tag, re.ASCII), "Expected vX.Y or vX.Y.Z")
    return tuple(map(int, tag[1:].split(".")))


def api(game, endpoint, accept="application/vnd.github+json"):
    return subprocess.check_output([
        "gh", "api", f"repos/comomonos/{game}/releases/{endpoint}", "-H", f"Accept: {accept}"
    ])


def latest(game):
    release = json.loads(api(game, "latest"))
    require(release["published_at"] and not release["draft"] and not release["prerelease"],
            "Expected a published stable release")
    tag = release["tag_name"]
    version(tag)
    name = ASSETS[game].format(tag=tag, version=tag[1:])
    assets = [a for a in release["assets"] if a["name"] == name]
    require(len(assets) == 1, f"Expected exactly one {name}")
    asset = assets[0]
    require(asset["state"] == "uploaded" and 0 < asset["size"] <= MAX_BYTES, f"Invalid {name}")
    digest = asset.get("digest") or ""
    require(re.fullmatch(r"sha256:[0-9a-f]{64}", digest), f"Missing SHA-256 for {name}")

    def download():
        data = api(game, f"assets/{int(asset['id'])}", "application/octet-stream")
        require(len(data) == asset["size"], "Incomplete download")
        return data

    return tag, digest[7:], download


def member(archive, name, limit):
    # Read exact root members into memory. Archive paths never become output paths.
    matches = [f for f in archive.infolist() if f.filename == name]
    require(len(matches) == 1 and 0 < matches[0].file_size <= limit, f"Invalid ZIP entry {name}")
    return archive.read(matches[0])


def adventure(folder, data):
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        js = member(archive, "game.js", 4 * 1024 * 1024)
        wasm = member(archive, "game.wasm", MAX_BYTES)
    require(wasm.startswith(b"\0asm\x01\0\0\0"), "Invalid game.wasm")
    script = js.decode()
    for hook in ("instantiateWasm", "preMainLoop", "postMainLoop", "pauseMainLoop", "resumeMainLoop"):
        require(hook in script, f"Missing CRT runtime hook {hook}")
    runtime, count = re.subn(rb"(?<=var BYTES = )\d+(?=, BLOCKS = )", str(len(wasm)).encode(),
                             (folder / "runtime.html").read_bytes())
    require(count == 1, "Cannot identify the adventure loading size")
    return {"game.js": js, "game.wasm": wasm, "runtime.html": runtime}


def cartridge(folder, game, tag, data):
    if game == "gritmoon":
        with zipfile.ZipFile(io.BytesIO(data)) as archive:
            data = member(archive, f"gritmoon-{tag}.gbc", 8 * 1024 * 1024)
    # Gritmoon ships .gbc since v0.4, but the site keeps .gb because the extension is part of the save key.
    name = game + (".gb" if game == "gritmoon" else ".gbc")
    require(json.loads((folder / "metadata.json").read_text())["rom"] == name,
            "Unexpected cartridge filename")
    old = (folder / name).read_bytes()
    require(len(data) >= 32768 and len(data) == 32768 << data[0x148], "Invalid ROM length")
    require(data[0x104:0x143] == old[0x104:0x143], "Unexpected ROM logo or title")
    require(data[0x143] in ((0, 0x80) if name.endswith(".gb") else (0x80, 0xc0)),
            "Incompatible Game Boy Color mode")
    require(data[0x147] == old[0x147] and data[0x149] == old[0x149], "Review mapper or save changes")
    require((sum(data[0x134:0x14e]) + 25) % 256 == 0, "Invalid header checksum")
    checksum = (sum(data) - sum(data[0x14e:0x150])) & 0xffff
    require(checksum == int.from_bytes(data[0x14e:0x150], "big"), "Invalid ROM checksum")
    return {name: data}


def sync(root, game, release):
    tag, digest, download = release
    lock = json.loads((root / LOCK).read_bytes())
    previous = lock[game]
    require(version(tag) >= version(previous["tag"]), f"{game} would go backwards to {tag}")
    require(re.fullmatch(r"[a-f0-9]{64}", digest), "Invalid SHA-256")
    if previous["tag"] == tag:
        require(digest == previous["sha256"], f"{game} {tag} was replaced upstream")
        return []
    data = download()
    require(0 < len(data) <= MAX_BYTES and hashlib.sha256(data).hexdigest() == digest,
            f"SHA-256 mismatch for {game} {tag}")
    folder = root / "games" / game
    files = adventure(folder, data) if game == "comomonos" else cartridge(folder, game, tag, data)
    lock[game] = {"tag": tag, "sha256": digest}
    updates = {folder / name: body for name, body in files.items()}
    updates[root / LOCK] = (json.dumps(lock, indent=2, sort_keys=True) + "\n").encode()
    for path in updates:
        require(path.is_file() and path.resolve() == path, f"Expected a regular file at {path}")
    for path, body in updates.items():
        path.write_bytes(body)
    return [str(path.relative_to(root)) for path in updates]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("game", choices=ASSETS)
    parser.add_argument("--asset", type=Path, help="Local copy of a published asset")
    parser.add_argument("--tag")
    parser.add_argument("--sha256")
    parser.add_argument("--github-output", type=Path)
    args = parser.parse_args()
    if args.asset or args.tag or args.sha256:
        if not (args.asset and args.tag and args.sha256):
            parser.error("Provide --asset, --tag and --sha256 together")
        release = args.tag, args.sha256, args.asset.read_bytes
    else:
        try:
            release = latest(args.game)
        except FileNotFoundError as error:
            if error.filename == "gh":
                parser.error("Install the GitHub CLI (gh) or supply --asset, --tag and --sha256 for an offline import")
            raise
    paths = sync(ROOT, args.game, release)
    print(args.game, release[0], *paths or ["already current"])
    if args.github_output and paths:
        with args.github_output.open("a") as out:
            print(f"tag={release[0]}", f"paths={' '.join(paths)}", sep="\n", file=out)


if __name__ == "__main__":
    main()
