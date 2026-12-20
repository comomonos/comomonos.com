"""Catch broken links between the public guides, agent instructions and skill resources."""
from pathlib import Path
import re
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[4]
SKILLS = ROOT / ".agents/skills"
index = (ROOT / "AGENTS.md").read_text()
errors = []
for skill in sorted(SKILLS.glob("*/SKILL.md")):
    if f"({skill.relative_to(ROOT)})" not in index:
        errors.append(f"AGENTS.md is missing {skill.relative_to(ROOT)}")

for doc in sorted([*ROOT.glob("*.md"), *SKILLS.rglob("*.md")]):
    for link in re.findall(r"\]\(([^)\s]+)\)", doc.read_text()):
        url = urlsplit(link)
        if url.scheme or url.netloc:
            continue
        target = (doc.parent / unquote(url.path)).resolve() if url.path else doc
        if not target.is_relative_to(ROOT) or not target.exists():
            errors.append(f"{doc.relative_to(ROOT)} links to missing {link}")
        elif url.fragment and target.suffix == ".md":
            headings = re.findall(r"^#+ (.+)$", target.read_text(), re.MULTILINE)
            anchors = {re.sub(r"[^\w -]", "", h.lower()).replace(" ", "-") for h in headings}
            if unquote(url.fragment) not in anchors:
                errors.append(f"{doc.relative_to(ROOT)} links to missing heading {link}")
if errors:
    raise SystemExit("\n".join(errors))
print("Checked documentation links and project skill index")
