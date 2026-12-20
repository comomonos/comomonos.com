"""Keep the original validation command working for contributor workflows."""
from pathlib import Path
import runpy

script = Path(__file__).resolve().parents[1] / ".agents/skills/verify-comomonos-site/scripts/check_games.py"
runpy.run_path(str(script), run_name="__main__")
