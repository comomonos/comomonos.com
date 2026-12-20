import tempfile
import unittest
from pathlib import Path

from prepare_preview import prepare


class PreviewTest(unittest.TestCase):
    base = "/site-previews/pr-42"

    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.site = self.root / "site"
        self.site.mkdir()

    def test_only_local_site_paths_change(self):
        original = """<head></head><a href="/">Home</a><a href="/#games">Back</a>
        <a href="https://example.org/games/">External</a><img src="//example.org/a.png">
        <a data-game="{&quot;url&quot;:&quot;/games/demo/&quot;}" href="/games/demo/"></a>"""
        (self.site / "index.html").write_text(original)
        (self.site / "player.js").write_text("import '/assets/audio.js'; const path = '/games/' + id + '/';")
        (self.site / "style.css").write_text("url(/assets/grain.svg)")
        (self.site / "game.gb").write_bytes(b"\xff'/games/'")
        (self.site / "CNAME").write_text("comomonos.com")
        prepare(self.site, self.root, self.base)
        preview = self.root / self.base[1:]
        self.assertEqual((self.site / "index.html").read_text(), original)
        self.assertFalse((preview / "CNAME").exists())
        self.assertEqual((preview / "game.gb").read_bytes(), (self.site / "game.gb").read_bytes())
        html = (preview / "index.html").read_text()
        self.assertIn(f'href="{self.base}/"', html)
        self.assertIn(f'href="{self.base}/#games"', html)
        self.assertEqual(html.count(self.base + "/games/demo/"), 2)
        self.assertIn("https://example.org/games/", html)
        self.assertIn("//example.org/a.png", html)
        self.assertEqual((preview / "player.js").read_text(),
                         f"import '{self.base}/assets/audio.js'; const path = '{self.base}/games/' + id + '/';")
        self.assertEqual((preview / "style.css").read_text(), f"url({self.base}/assets/grain.svg)")

    def test_reject_unsafe_destinations(self):
        for root, base in [(self.site, self.base), (self.root, "/site-previews/pr-1/../other")]:
            with self.assertRaises(ValueError):
                prepare(self.site, root, base)
