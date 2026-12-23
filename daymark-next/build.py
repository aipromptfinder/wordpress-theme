"""Assemble the self-contained Daymark Next review prototype.

Everything is embedded in one HTML file: CSS, JavaScript, editorial data and
WebP photography (as data URIs). Re-run from this directory with `python build.py`.
"""
from pathlib import Path
import base64
import json
import re

HERE = Path(__file__).resolve().parent
OLD = HERE.parent / "daymark-html"
PHOTOS = OLD / "media"

EDITIONS = ("bedroom", "recipe", "prompts", "coloring")

PHOTO_KEYS = [
    f"{kind}-{i}"
    for kind in ("bedroom", "recipe", "prompts", "coloring", "story-detail")
    for i in range(6)
] + ["guide-mira"]

CSS_ORDER = [
    "core.css", "home.css", "room.css", "food.css", "prompt.css",
    "paint.css", "pin.css", "explore.css", "draft.css", "themes.css",
    "extras.css",
]
JS_ORDER = [
    "app.js", "content.js", "home.js", "room.js", "food.js", "prompt.js",
    "paint.js", "pin.js", "explore.js", "draft.js",
    "navigator.js", "artifacts.js", "review.js",
]

PLACEHOLDER_RE = re.compile(r"/\*styles\*/|<!--photos-->|/\*data\*/|/\*scripts\*/")


def read(name: str) -> str:
    return (HERE / name).read_text(encoding="utf-8")


def safe_script_json(value) -> str:
    return json.dumps(value, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")


def extract_balanced(src: str, start_idx: int, open_ch: str, close_ch: str) -> str:
    depth = 0
    in_str = None
    escaped = False
    for i in range(start_idx, len(src)):
        ch = src[i]
        if in_str:
            if escaped:
                escaped = False
            elif ch == "\\":
                escaped = True
            elif ch == in_str:
                in_str = None
            continue
        if ch in ("'", '"', "`"):
            in_str = ch
        elif ch == open_ch:
            depth += 1
        elif ch == close_ch:
            depth -= 1
            if depth == 0:
                return src[start_idx : i + 1]
    raise ValueError(f"Unbalanced {open_ch}{close_ch} starting at index {start_idx}")


def verify_navigator_reachability(nav_src: str) -> None:
    """Assert that every guide index 0..5 in every edition is reachable from NAVIGATOR picks."""
    nav_match = re.search(r"const\s+NAVIGATOR\s*=\s*\{", nav_src)
    assert nav_match, "Could not locate const NAVIGATOR in navigator.js"
    nav_body = extract_balanced(nav_src, nav_match.end() - 1, "{", "}")

    for edition in EDITIONS:
        ed_match = re.search(rf"\b{edition}\s*:\s*\{{", nav_body)
        assert ed_match, f"Missing edition '{edition}' in NAVIGATOR"
        ed_body = extract_balanced(nav_body, ed_match.end() - 1, "{", "}")
        picks_match = re.search(r"\bpicks\s*:\s*\[", ed_body)
        assert picks_match, f"Missing picks array for '{edition}' in NAVIGATOR"
        picks_body = extract_balanced(ed_body, picks_match.end() - 1, "[", "]")

        seen = set()
        depth = 0
        in_str = None
        escaped = False
        i = 0
        while i < len(picks_body):
            ch = picks_body[i]
            if in_str:
                if escaped:
                    escaped = False
                elif ch == "\\":
                    escaped = True
                elif ch == in_str:
                    in_str = None
                i += 1
                continue
            if ch in ("'", '"', "`"):
                in_str = ch
            elif ch == "[":
                depth += 1
                if depth == 2:
                    num_match = re.match(r"\[\s*([0-5])\s*,", picks_body[i:])
                    assert num_match, f"Invalid pick entry in NAVIGATOR.{edition} at offset {i}"
                    seen.add(int(num_match.group(1)))
            elif ch == "]":
                depth -= 1
            i += 1

        missing = set(range(6)) - seen
        assert not missing, (
            f"NAVIGATOR.{edition} leaves guide(s) unreachable: {sorted(missing)} (found {sorted(seen)})"
        )


def main() -> None:
    assert len(PHOTO_KEYS) == 31, f"Expected 31 PHOTO_KEYS, got {len(PHOTO_KEYS)}"
    template = read("index.template.html")
    css = "\n".join(f"/* ---- {name} ---- */\n{read(name)}" for name in CSS_ORDER)

    photos = []
    total_bytes = 0
    for key in PHOTO_KEYS:
        file = PHOTOS / f"{key}.webp"
        raw = file.read_bytes()
        total_bytes += len(raw)
        uri = "data:image/webp;base64," + base64.b64encode(raw).decode("ascii")
        photos.append(f'<img id="{key}" alt="" src="{uri}">')
    photos_html = "".join(photos)

    stories = json.loads((OLD / "stories.json").read_text(encoding="utf-8"))
    alt = json.loads(read("alt.json"))
    notes = json.loads(read("notes.json"))
    missing = [key for key in PHOTO_KEYS if key not in alt]
    assert not missing, f"Missing alt text for: {missing}"

    verify_navigator_reachability(read("navigator.js"))

    data = (
        "const stories=" + safe_script_json(stories) + ";\n"
        "const ALT=" + safe_script_json(alt) + ";\n"
        "const NOTES=" + safe_script_json(notes) + ";\n"
    )
    scripts = "\n".join(f"/* ---- {name} ---- */\n{read(name)}" for name in JS_ORDER)
    scripts += "\n/* ---- boot ---- */\ninitDaymark();\n"

    replacements = {
        "/*styles*/": css,
        "<!--photos-->": photos_html,
        "/*data*/": data,
        "/*scripts*/": scripts,
    }
    page = PLACEHOLDER_RE.sub(lambda m: replacements[m.group(0)], template)

    out = HERE / "Daymark.html"
    out.write_text(page, encoding="utf-8")
    print(
        f"Built {out.name}: {len(page):,} chars · {len(PHOTO_KEYS)} embedded photos "
        f"({total_bytes / 1024:.0f} KB raw) · navigator 24/24 reachable"
    )


if __name__ == "__main__":
    main()
