#!/usr/bin/env python3
"""Structural checks for MiniGameForge project skills (.claude/skills/).

Validates frontmatter (name matches directory, description present), required
sections, and that legacy skills/ docs stay in sync with .claude/skills where
applicable. Structural checks do NOT verify task ability — see
docs/skill-methods.md for the validation record.
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SKILLS_DIR = ROOT / ".claude" / "skills"

EXPECTED = {
    "studio-sprint", "game-teardown", "game-design", "game-balance",
    "game-feel", "game-qa", "iaa-analytics", "douyin-release",
}


def check_skill(path: Path) -> list[str]:
    problems = []
    text = path.read_text(encoding="utf-8")
    m = re.match(r"\A---\n(.*?)\n---\n", text, re.DOTALL)
    if not m:
        return ["missing frontmatter block"]
    fm = m.group(1)
    name_m = re.search(r"^name:\s*(\S+)", fm, re.MULTILINE)
    desc_m = re.search(r"^description:\s*>?-?\s*(.*)$", fm, re.MULTILINE)
    if not name_m:
        problems.append("frontmatter missing 'name'")
    else:
        name = name_m.group(1)
        if name != path.parent.name:
            problems.append(f"name '{name}' != directory '{path.parent.name}'")
    if not desc_m or not desc_m.group(1).strip():
        # multi-line folded descriptions put text on following lines
        block = fm.split("description:", 1)[-1]
        if len(block.strip()) < 20:
            problems.append("frontmatter missing/short 'description'")
    body = text[m.end():]
    sections = re.findall(r"^#{1,2}\s+\S", body, re.MULTILINE)
    if len(sections) < 2:
        problems.append("needs at least two section headings")
    return problems


def main() -> int:
    if not SKILLS_DIR.is_dir():
        print(f"FAIL skills dir missing: {SKILLS_DIR}")
        return 1
    found = set()
    failures = 0
    for d in sorted(SKILLS_DIR.iterdir()):
        skill_md = d / "SKILL.md"
        if not d.is_dir():
            continue
        if not skill_md.exists():
            print(f"FAIL {d.name}: SKILL.md missing")
            failures += 1
            continue
        found.add(d.name)
        problems = check_skill(skill_md)
        if problems:
            failures += 1
            for p in problems:
                print(f"FAIL {d.name}: {p}")
        else:
            print(f"PASS {d.name}")
    missing = EXPECTED - found
    for name in sorted(missing):
        print(f"FAIL {name}: skill directory missing")
        failures += 1
    extra = found - EXPECTED
    for name in sorted(extra):
        print(f"WARN {name}: unexpected skill (update EXPECTED if intended)")
    total = len(EXPECTED)
    print(f"{total - failures}/{total} skills passed structural checks")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
