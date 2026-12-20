"""Exercise the release importer without credentials, network or repository writes."""
import hashlib
import io
import json
import shutil
import tempfile
import unittest
import zipfile
from pathlib import Path
from unittest.mock import Mock, patch

import sync_releases as sync


def package(files):
    stream = io.BytesIO()
    with zipfile.ZipFile(stream, "w") as archive:
        for name, body in files.items():
            archive.writestr(name, body)
    return stream.getvalue()


def release(data, tag="v10.0"):
    return tag, hashlib.sha256(data).hexdigest(), lambda: data


class Releases(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name).resolve()
        self.lock = self.root / sync.LOCK
        self.lock.parent.mkdir()
        self.lock.write_text(json.dumps({slug: {"tag": "v9.0", "sha256": "a" * 64}
                                         for slug in sync.ASSETS}))

    def folder(self, slug):
        dest = self.root / "games" / slug
        shutil.copytree(sync.ROOT / "games" / slug, dest)
        return dest

    def test_published_release_and_exact_zip_member(self):
        folder = self.folder("gritmoon")
        rom = (folder / "gritmoon.gb").read_bytes()
        data = package({"gritmoon-v10.0.gbc": rom, "README.md": "ignore",
                        "../index.html": "ignore", "metadata.json": "ignore"})
        tag, digest, _ = release(data)
        asset = {"id": 13, "name": "gritmoon-v10.0.zip", "digest": "sha256:" + digest,
                 "size": len(data), "state": "uploaded"}
        info = {"published_at": "2026-01-01", "draft": False, "prerelease": False,
                "assets": [asset], "tag_name": tag}
        with patch.object(sync, "api", side_effect=[json.dumps(info), data]) as api:
            paths = sync.sync(self.root, "gritmoon", sync.latest("gritmoon"))
            api.assert_called_with("gritmoon", "assets/13", "application/octet-stream")
        self.assertEqual(paths, ["games/gritmoon/gritmoon.gb", str(sync.LOCK)])
        self.assertFalse((folder.parent / "index.html").exists())
        self.assertFalse((folder / "README.md").exists())
        self.assertEqual(json.loads((folder / "metadata.json").read_bytes())["rom"], "gritmoon.gb")
        download = Mock()
        self.assertEqual(sync.sync(self.root, "gritmoon", (tag, digest, download)), [])
        download.assert_not_called()
        for change in ({"draft": True}, {"prerelease": True}, {"tag_name": "v10.1-rc1"},
                       {"assets": []}, {"assets": [asset, asset]}, {"assets": [dict(asset, digest=None)]}):
            with patch.object(sync, "api", return_value=json.dumps(info | change)), self.assertRaises(ValueError):
                sync.latest("gritmoon")

    def test_immutable_tags_and_checksums(self):
        before = self.lock.read_bytes()
        for tag in ("v9.0", "v8.9", "v10.1", "v10.1/other"):
            with self.assertRaises(ValueError):
                sync.sync(self.root, "gritmoon", (tag, "b" * 64, lambda: b"bad checksum"))
        self.assertEqual(self.lock.read_bytes(), before)

    def test_native_color_releases(self):
        for slug in ("grimfish", "grimgate-dx"):
            folder = self.folder(slug)
            rom = (folder / f"{slug}.gbc").read_bytes()
            for corrupt in (rom[:-1], rom[:-1] + bytes([rom[-1] ^ 1])):
                with self.assertRaises(ValueError):
                    sync.sync(self.root, slug, release(corrupt))
            self.assertIn(f"games/{slug}/{slug}.gbc", sync.sync(self.root, slug, release(rom)))

    def test_wrong_game_and_save_layout(self):
        folder = self.folder("grimfish")
        wrong = (sync.ROOT / "games/grimgate-dx/grimgate-dx.gbc").read_bytes()
        with self.assertRaisesRegex(ValueError, "title"):
            sync.sync(self.root, "grimfish", release(wrong))
        rom = bytearray((folder / "grimfish.gbc").read_bytes())
        rom[0x149] ^= 1
        with self.assertRaisesRegex(ValueError, "save"):
            sync.sync(self.root, "grimfish", release(rom))

    def test_preserve_monitor_and_rewrite_size(self):
        folder = self.folder("comomonos")
        js = (folder / "game.js").read_bytes()
        wasm = (folder / "game.wasm").read_bytes()
        monitor = (folder / "index.html").read_bytes()
        for files in ({"game.js": js}, {"game.wasm": wasm, "game.js": b"no hooks"},
                      {"game.js": js, "game.wasm": b"bad"}):
            with self.assertRaises(ValueError):
                sync.sync(self.root, "comomonos", release(package(files)))
        self.assertEqual((folder / "game.wasm").read_bytes(), wasm)
        small = wasm[:8]
        data = package({"game.js": js, "game.wasm": small, "index.html": b"replace", ".nojekyll": b""})
        sync.sync(self.root, "comomonos", release(data))
        self.assertIn("var BYTES = 8,", (folder / "runtime.html").read_text())
        self.assertEqual((folder / "index.html").read_bytes(), monitor)
        self.assertFalse((folder / ".nojekyll").exists())
