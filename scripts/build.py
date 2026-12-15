#!/usr/bin/env python3
"""
Zero-dependency compiler for Awesome Test-Time Adaptation.

Reads `data/papers.yml` and `data/taxonomy.json`, then generates:
  1. `papers-data.js` (consumed by the standalone interactive website)
  2. `README.md` (GitHub year-by-year paper index with shields & links)
  3. `TOPICS.md` (GitHub topic-grouped index)
  4. Content-hash cache busters (`?v=xxxxxxxx`) in `index.html`

Usage:
    python3 scripts/build.py
"""

from __future__ import annotations

import hashlib
import html
import json
import math
import re
import shutil
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
DATA_YML_PATH = ROOT / "data" / "papers.yml"
TAXONOMY_PATH = ROOT / "data" / "taxonomy.json"
OUT_JS_PATH = ROOT / "papers-data.js"
README_PATH = ROOT / "README.md"
TOPICS_PATH = ROOT / "TOPICS.md"
ASSETS_DIR = ROOT / "assets"
ASSETS_UI_DIR = ASSETS_DIR / "ui"
INDEX_HTML_PATH = ROOT / "index.html"
STYLES_CSS_PATH = ROOT / "styles.css"
APP_JS_PATH = ROOT / "app.js"

SITE_URL = "https://0917ray.github.io/Awesome-Test-Time-Adaptation/"
REPO_URL = "https://github.com/0917Ray/Awesome-Test-Time-Adaptation"


def unquote(val: str) -> Any:
    s = val.strip()
    if len(s) >= 2 and ((s[0] == '"' and s[-1] == '"') or (s[0] == "'" and s[-1] == "'")):
        inner = s[1:-1]
        return inner.replace('\\"', '"').replace("\\\\", "\\")
    if s == "true":
        return True
    if s == "false":
        return False
    if re.fullmatch(r"-?\d+", s):
        return int(s)
    return s


def parse_papers_yml(yml_text: str) -> list[dict[str, Any]]:
    """Minimal, deterministic parser for list-of-records YAML with lists & `|` blocks."""
    records: list[dict[str, Any]] = []
    current: dict[str, Any] | None = None
    active_list_key: str | None = None
    active_block_key: str | None = None
    block_indent: int | None = None
    block_lines: list[str] = []

    def flush_block() -> None:
        nonlocal active_block_key, block_indent, block_lines
        if current is not None and active_block_key is not None:
            current[active_block_key] = "\n".join(block_lines).strip()
        active_block_key = None
        block_indent = None
        block_lines = []

    for raw_line in yml_text.splitlines():
        if active_block_key is not None:
            if not raw_line.strip():
                block_lines.append("")
                continue
            leading = len(raw_line) - len(raw_line.lstrip(" "))
            if leading >= (block_indent or 4):
                if block_indent is None:
                    block_indent = leading
                block_lines.append(raw_line[block_indent:])
                continue
            flush_block()

        stripped = raw_line.strip()
        if not stripped or stripped.startswith("#"):
            continue

        leading = len(raw_line) - len(raw_line.lstrip(" "))

        # Top-level list item: `- id: ...`
        if leading == 0 and raw_line.startswith("- "):
            active_list_key = None
            current = {}
            records.append(current)
            rest = raw_line[2:].strip()
            if ":" in rest:
                k, v = rest.split(":", 1)
                current[k.strip()] = unquote(v)
            continue

        if current is None:
            continue

        # Nested list item: `    - "..."`
        if stripped.startswith("- ") and active_list_key is not None and leading >= 2:
            current[active_list_key].append(unquote(stripped[2:]))
            continue

        active_list_key = None
        if ":" in stripped:
            k, v = stripped.split(":", 1)
            key = k.strip()
            val = v.strip()
            if val == "|":
                active_block_key = key
                block_indent = None
                block_lines = []
            elif val == "":
                active_list_key = key
                current[key] = []
            else:
                current[key] = unquote(val)

    flush_block()
    return records


def strip_html(text: str) -> str:
    return re.sub(r"<[^>]+>", "", text or "").strip()


def html_to_md(text: str) -> str:
    s = text or ""
    s = re.sub(r"<(?:strong|b)>(.*?)</(?:strong|b)>", r"**\1**", s, flags=re.DOTALL)
    s = re.sub(r"<(?:em|i)>(.*?)</(?:em|i)>", r"*\1*", s, flags=re.DOTALL)
    return re.sub(r"<[^>]+>", "", s).strip()


def venue_badge(p: dict[str, Any]) -> str:
    venue_url = str(p.get("venue_url") or "")
    short = str(p.get("venue_short_label") or p.get("venue") or "Paper")
    if not venue_url:
        return ""
    if "openreview.net" in venue_url:
        return f"[![OpenReview](https://img.shields.io/badge/Paper-OpenReview-8c1b13)]({venue_url})"
    if "mlr.press" in venue_url:
        return f"[![PMLR](https://img.shields.io/badge/Paper-PMLR-0085ca)]({venue_url})"
    if "neurips.cc" in venue_url:
        return f"[![NeurIPS](https://img.shields.io/badge/Paper-NeurIPS-652c8f)]({venue_url})"
    if "thecvf.com" in venue_url:
        return f"[![CVF](https://img.shields.io/badge/Paper-{p.get('venue', 'CVF')}-005a9c)]({venue_url})"
    return f"[![{short}](https://img.shields.io/badge/Paper-{short}-005a9c)]({venue_url})"


# Calibrated 15px SVG text advance widths (per 100px) in SF Pro Text / Segoe UI / Helvetica
CHAR_ADVANCE_500: dict[str, float] = {
    "0": 63.2, "1": 46.5, "2": 60.1, "3": 62.5, "4": 64.3, "5": 61.8, "6": 63.6, "7": 56.6, "8": 64.2, "9": 63.6,
    "A": 67.7, "B": 65.3, "C": 70.8, "D": 71.8, "E": 58.9, "F": 56.5, "G": 73.5, "H": 74.0, "I": 26.9, "J": 54.3,
    "K": 65.9, "L": 56.0, "M": 86.9, "N": 73.5, "O": 76.0, "P": 63.2, "Q": 76.0, "R": 65.1, "S": 63.4, "T": 62.7,
    "U": 72.9, "V": 67.4, "W": 96.6, "X": 68.0, "Y": 65.7, "Z": 65.1, "a": 54.9, "b": 61.0, "c": 55.3, "d": 61.0,
    "e": 56.6, "f": 36.1, "g": 60.5, "h": 58.8, "i": 24.5, "j": 24.5, "k": 54.7, "l": 25.1, "m": 87.5, "n": 58.2,
    "o": 58.4, "p": 60.6, "q": 60.6, "r": 38.3, "s": 52.2, "t": 36.4, "u": 58.2, "v": 54.0, "w": 78.3, "x": 52.7,
    "y": 54.5, "z": 53.2, " ": 25.7, "-": 46.0, "_": 58.2, ".": 29.8, "/": 30.0, ":": 29.8, "&": 70.6, "(": 38.1,
    ")": 38.1, "[": 38.1, "]": 38.1, "↗": 75.9,
}
CHAR_ADVANCE_600: dict[str, float] = {
    "0": 65.1, "1": 48.0, "2": 61.5, "3": 64.0, "4": 65.6, "5": 63.2, "6": 65.2, "7": 57.7, "8": 65.9, "9": 65.2,
    "A": 69.7, "B": 66.6, "C": 71.8, "D": 72.5, "E": 59.8, "F": 57.3, "G": 74.1, "H": 75.4, "I": 28.5, "J": 56.5,
    "K": 67.7, "L": 57.0, "M": 88.0, "N": 74.4, "O": 76.6, "P": 64.5, "Q": 76.6, "R": 66.5, "S": 64.7, "T": 63.5,
    "U": 73.6, "V": 69.0, "W": 98.0, "X": 69.7, "Y": 67.5, "Z": 65.5, "a": 56.1, "b": 62.4, "c": 56.3, "d": 62.4,
    "e": 57.5, "f": 37.7, "g": 61.8, "h": 60.2, "i": 25.8, "j": 25.7, "k": 56.7, "l": 26.6, "m": 89.6, "n": 59.7,
    "o": 59.4, "p": 61.9, "q": 61.9, "r": 40.1, "s": 53.6, "t": 38.0, "u": 59.7, "v": 55.4, "w": 80.7, "x": 54.7,
    "y": 56.4, "z": 54.2, " ": 25.0, "-": 46.5, "_": 59.7, ".": 31.5, "/": 31.3, ":": 31.5, "&": 71.8, "(": 39.8,
    ")": 39.8, "[": 39.8, "]": 39.8, "↗": 77.1,
}


def measure_text_px(text: str, font_size: float, weight: int = 500) -> float:
    table = CHAR_ADVANCE_600 if weight >= 600 else CHAR_ADVANCE_500
    total_100 = sum(table.get(ch, 58.0) for ch in text)
    return (total_100 / 100.0) * font_size


def slugify(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")


def clean_topic_scope(desc: str) -> str:
    s = (desc or "").strip().rstrip(".")
    s = re.sub(r"^Methods\s+(?:capable\s+of\s+)?", "", s, flags=re.IGNORECASE)
    if s:
        s = s[0].upper() + s[1:]
    return s


def group_wrap_tokens(label: str) -> list[str]:
    """Split multi-word labels into natural wrappable tokens (keeping '&' or '↗' attached)."""
    raw = label.split(" ")
    if len(raw) <= 1:
        return [label]
    tokens: list[str] = []
    for part in raw:
        if not part:
            continue
        if tokens and part in {"&", "↗"}:
            tokens[-1] = f"{tokens[-1]} {part}"
        else:
            tokens.append(part)
    return tokens


def build_inline_text_svg(
    label: str,
    *,
    dark: bool,
    role: str = "glaze",
    weight: int = 500,
    font_size: float = 16.0,
    underline: bool = True,
    mono: bool = False,
) -> tuple[str, int, int]:
    """Pure editorial inline text SVG (zero boxy borders), matching styles.css at native 16px."""
    if role == "focal":
        fg = "#CC95A1" if dark else "#971B49"
        rule = ""
    else:
        fg = "#35B8BC" if dark else "#02797C"
        rule = "rgba(53,184,188,0.38)" if dark else "rgba(2,121,124,0.32)"

    if mono:
        font_family = "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, monospace"
        text_w = len(label) * font_size * 0.61
    else:
        font_family = "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans', Helvetica, Arial, sans-serif"
        text_w = measure_text_px(label, font_size, weight=weight)

    height = 22
    width = max(10, int(math.ceil(text_w + 1.0)))
    baseline_y = 15.8
    underline_el = (
        f'<line x1="0" y1="19.0" x2="{text_w:.1f}" y2="19.0" stroke="{rule}" stroke-width="1"/>'
        if (underline and rule)
        else ""
    )
    text_esc = html.escape(label, quote=True)
    svg = (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" '
        f'viewBox="0 0 {width} {height}" role="img" aria-label="{text_esc}">'
        f'<text x="0" y="{baseline_y}" fill="{fg}" font-family="{font_family}" '
        f'font-size="{font_size}" font-weight="{weight}">{text_esc}</text>'
        f"{underline_el}"
        f"</svg>\n"
    )
    return svg, width, height


class InlineSvgRegistry:
    """Writes deduplicated light/dark inline typographic SVGs into assets/ui/."""

    def __init__(self) -> None:
        self.dims: dict[str, tuple[int, int]] = {}

    def ensure_pair(
        self,
        key: str,
        label: str,
        *,
        role: str = "glaze",
        weight: int = 500,
        font_size: float = 15.0,
        underline: bool = True,
        mono: bool = False,
    ) -> tuple[str, int, int]:
        if key not in self.dims:
            svg_l, width, height = build_inline_text_svg(
                label, dark=False, role=role, weight=weight, font_size=font_size, underline=underline, mono=mono
            )
            svg_d, _, _ = build_inline_text_svg(
                label, dark=True, role=role, weight=weight, font_size=font_size, underline=underline, mono=mono
            )
            (ASSETS_UI_DIR / f"{key}-light.svg").write_text(svg_l, encoding="utf-8")
            (ASSETS_UI_DIR / f"{key}-dark.svg").write_text(svg_d, encoding="utf-8")
            self.dims[key] = (width, height)
        w, h = self.dims[key]
        return key, w, h

    def link(
        self,
        key: str,
        label: str,
        href: str,
        *,
        weight: int = 500,
        font_size: float = 16.0,
        underline: bool = True,
        mono: bool = False,
        wrappable: bool = False,
    ) -> str:
        href_esc = html.escape(href, quote=True)
        tokens = group_wrap_tokens(label) if wrappable else [label]
        parts: list[str] = []
        for idx, tok in enumerate(tokens):
            tok_key = key if len(tokens) == 1 else f"{key}-{idx}"
            k, w, h = self.ensure_pair(
                tok_key, tok, role="glaze", weight=weight, font_size=font_size, underline=underline, mono=mono
            )
            alt = html.escape(tok, quote=True)
            parts.append(
                f"<picture>"
                f'<source media="(prefers-color-scheme: dark)" srcset="assets/ui/{k}-dark.svg">'
                f'<img alt="{alt}" src="assets/ui/{k}-light.svg" width="{w}" height="{h}" align="absmiddle">'
                f"</picture>"
            )
        inner = " ".join(parts)
        return f'<a href="{href_esc}">{inner}</a>'

    def honor_text(self, honor_short: str, *, font_size: float = 16.0, parens: bool = True) -> str:
        if not honor_short:
            return ""
        label = f"({honor_short})" if parens else honor_short
        p_tag = "p" if parens else "np"
        key = f"honor-{slugify(honor_short)}-{p_tag}-{int(font_size * 10)}"
        k, w, h = self.ensure_pair(
            key, label, role="focal", weight=600, font_size=font_size, underline=False
        )
        alt = html.escape(label, quote=True)
        return (
            f" <picture>"
            f'<source media="(prefers-color-scheme: dark)" srcset="assets/ui/{k}-dark.svg">'
            f'<img alt="{alt}" src="assets/ui/{k}-light.svg" width="{w}" height="{h}" align="absmiddle">'
            f"</picture>"
        )


def build_masthead_svg(papers: list[dict[str, Any]], topics_meta: list[dict[str, str]], dark: bool) -> str:
    # Exact tokens from styles.css: Pure Editorial Print Sheet
    if dark:
        bg = "#0C1415"
        hairline = "#1E3133"
        glaze = "#35B8BC"
        glaze_deep = "#68D3D6"
        focal = "#CC95A1"
        ink_strong = "#F0F7F7"
        ink_body = "#BDD0D1"
        ink_muted = "#829D9F"
    else:
        bg = "#FFFFFF"
        hairline = "#E3EDED"
        glaze = "#02797C"
        glaze_deep = "#004E51"
        focal = "#971B49"
        ink_strong = "#0C1B1C"
        ink_body = "#324648"
        ink_muted = "#60787A"

    years = sorted({int(p["year"]) for p in papers})
    year_span = f"{years[0]}–{years[-1]}" if len(years) > 1 else (str(years[0]) if years else "")
    count_str = f"{len(papers)} Landmark Papers"
    meta_right = html.escape(f"{count_str}  ·  {year_span}  ·  Proceedings-Verified", quote=True)

    active_topics = [
        tm["en"]
        for tm in topics_meta
        if any(tm["id"] in (p.get("topics") or []) for p in papers)
    ]
    sep = "  ·  "
    max_topic_px = 766.0
    topic_lines: list[str] = []
    cur_items: list[str] = []
    for tp in active_topics:
        candidate = sep.join(cur_items + [tp])
        if cur_items and measure_text_px(candidate, 12.2, weight=500) > max_topic_px:
            topic_lines.append(sep.join(cur_items))
            cur_items = [tp]
        else:
            cur_items.append(tp)
    if cur_items:
        topic_lines.append(sep.join(cur_items))
    if not topic_lines:
        topic_lines = [""]

    extra_h = max(0, len(topic_lines) - 1) * 18
    svg_h = 212 + extra_h
    first_topic_y = 191 if len(topic_lines) == 1 else 188
    topic_text_els = "\n  ".join(
        f'<text x="114" y="{first_topic_y + idx * 18}" font-family="{{font_stack}}" font-size="12.2" font-weight="500" fill="{ink_muted}">{html.escape(line, quote=True)}</text>'
        for idx, line in enumerate(topic_lines)
    )
    font_stack = "Sora, -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans', Helvetica, Arial, sans-serif"
    topic_text_els = topic_text_els.replace("{font_stack}", font_stack)

    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="920" height="{svg_h}" viewBox="0 0 920 {svg_h}" role="img" aria-label="Awesome Test-Time Adaptation">
  <rect width="920" height="{svg_h}" fill="{bg}"/>
  <rect x="0" y="0" width="920" height="3" fill="{glaze}"/>
  <line x1="0" y1="45" x2="920" y2="45" stroke="{hairline}" stroke-width="1"/>

  <text x="28" y="28" font-family="{font_stack}" font-size="15" font-weight="700" letter-spacing="-0.4">
    <tspan fill="{glaze}">R\\</tspan>
    <tspan dx="6" fill="{ink_strong}" font-weight="600">Awesome TTA</tspan>
  </text>

  <text x="892" y="27.5" text-anchor="end" font-family="{font_stack}" font-size="12" font-weight="500" fill="{ink_muted}">
    <tspan fill="{focal}" font-size="9.5" dy="-0.5">●</tspan>
    <tspan dx="5" dy="0.5">{meta_right}</tspan>
  </text>

  <text x="28" y="100" font-family="{font_stack}" font-size="33" font-weight="700" letter-spacing="-0.9" fill="{ink_strong}">Awesome Test-Time Adaptation</text>
  <text x="28" y="133" font-family="{font_stack}" font-size="14.2" font-weight="400" fill="{ink_body}">A curated, proceedings-verified collection of landmark Test-Time Adaptation (TTA) papers, takeaways, and one-click BibTeX.</text>

  <line x1="0" y1="164" x2="920" y2="164" stroke="{hairline}" stroke-width="1"/>
  <text x="28" y="{first_topic_y}" font-family="{font_stack}" font-size="11" font-weight="700" letter-spacing="1.1" fill="{glaze_deep}">TAXONOMY</text>
  {topic_text_els}

  <rect x="0" y="{svg_h - 3}" width="920" height="3" fill="{glaze}"/>
</svg>
"""


def prepare_svg_dirs(papers: list[dict[str, Any]], topics_meta: list[dict[str, str]]) -> None:
    if ASSETS_DIR.exists():
        shutil.rmtree(ASSETS_DIR)
    ASSETS_UI_DIR.mkdir(parents=True, exist_ok=True)
    (ASSETS_DIR / "masthead-light.svg").write_text(build_masthead_svg(papers, topics_meta, dark=False), encoding="utf-8")
    (ASSETS_DIR / "masthead-dark.svg").write_text(build_masthead_svg(papers, topics_meta, dark=True), encoding="utf-8")


def generate_readme(papers: list[dict[str, Any]], topics_meta: list[dict[str, str]], ui: InlineSvgRegistry) -> str:
    years = sorted({int(p["year"]) for p in papers}, reverse=True)
    by_year: dict[int, list[dict[str, Any]]] = {y: [] for y in years}
    for p in papers:
        by_year[int(p["year"])].append(p)

    year_lines = []
    for y in years:
        method_links = []
        for item in by_year[y]:
            m_link = ui.link(f"method-{item['id']}", item["method"], f"#{item['id']}", weight=500, font_size=16.0)
            honor_inline = ui.honor_text(str(item.get("honor_short") or ""), font_size=15.5, parens=False)
            venue_part = f"({item['venue']}{honor_inline})" if honor_inline else f"*({item['venue']})*"
            method_links.append(f"{m_link} {venue_part}")
        count_label = "1 paper" if len(by_year[y]) == 1 else f"{len(by_year[y])} papers"
        y_link = ui.link(f"year-{y}", str(y), f"#year-{y}", weight=600, font_size=16.0)
        year_lines.append(f"- {y_link} · *{count_label}* — " + " · ".join(method_links))
    year_index_md = "\n".join(year_lines)

    topic_rows = []
    for tm in topics_meta:
        tid = tm["id"]
        matched = [p for p in papers if tid in (p.get("topics") or [])]
        if matched:
            anchor = slugify(tid)
            scope = clean_topic_scope(tm.get("desc", ""))
            methods_md = " · ".join(
                ui.link(f"method-{p['id']}", p["method"], f"#{p['id']}", weight=500, font_size=16.0)
                for p in matched
            )
            topic_link = ui.link(
                f"topic-{anchor}", tm["en"], f"TOPICS.md#{anchor}", weight=600, font_size=16.0, wrappable=True
            )
            topic_rows.append(f"| {topic_link} | {scope} | {methods_md} |")
    topic_table = "\n".join(topic_rows)

    year_sections = []
    for y in years:
        entries_md = []
        for p in by_year[y]:
            honor_inline = ui.honor_text(str(p.get("honor_short") or ""), font_size=16.0)
            topic_chips = " ".join(f"`{tp}`" for tp in (p.get("topics") or []))

            links = []
            if p.get("venue_url"):
                links.append(ui.link("action-paper", "Paper", str(p["venue_url"]), weight=500, font_size=16.0))
            if p.get("arxiv_url"):
                links.append(ui.link("action-arxiv", "arXiv", str(p["arxiv_url"]), weight=500, font_size=16.0))
            if p.get("code_url"):
                links.append(ui.link("action-code", "Code", str(p["code_url"]), weight=500, font_size=16.0))
            if p.get("project_url"):
                links.append(ui.link("action-project", "Project", str(p["project_url"]), weight=500, font_size=16.0))
            links_str = f" · {' · '.join(links)}" if links else ""

            mechanism_plain = strip_html(str(p.get("mechanism_en") or "Core idea & metadata"))
            mechanism_html = html.escape(mechanism_plain, quote=False)
            authors_escaped = str(p.get("authors_en") or "").replace("*", r"\*")
            affiliations_md = f" *({p['affiliations_en']})*" if p.get("affiliations_en") else ""
            summary_md = html_to_md(str(p.get("takeaway_en") or p.get("mechanism_en") or ""))

            quote_lines = [f"  > **Authors:** {authors_escaped}{affiliations_md}"]
            if topic_chips:
                quote_lines.extend(["  >", f"  > **Topics:** {topic_chips}"])
            if summary_md:
                quote_lines.extend(["  >", f"  > {summary_md}"])
            quote_block = "\n".join(quote_lines)

            entry = (
                f'<a id="{p["id"]}"></a>\n'
                f"- **{p['method']}** · *{p['title']}* · **{p['venue']} {p['year']}**{honor_inline}{links_str}\n"
                f"  <details>\n"
                f"  <summary>Details · <i>{mechanism_html}</i></summary>\n\n"
                f"{quote_block}\n\n"
                f"  </details>"
            )
            entries_md.append(entry)

        sec = f'<a id="year-{y}"></a>\n\n### {y}\n\n' + "\n\n".join(entries_md)
        year_sections.append(sec)

    papers_by_year_md = "\n\n".join(year_sections)

    nav_bar = " · ".join([
        ui.link("nav-explorer", "Interactive Web Explorer ↗", SITE_URL, weight=600, font_size=16.0),
        ui.link("nav-cite", "Citation", "#citation", weight=600, font_size=16.0),
        ui.link("nav-topic", "By Topic", "#by-topic", weight=600, font_size=16.0),
        ui.link("nav-year", "By Year", "#by-year", weight=600, font_size=16.0),
        ui.link("nav-papers", "Papers", "#papers-by-year", weight=600, font_size=16.0),
        ui.link("nav-contrib", "Contributing", "#contributing--updating", weight=600, font_size=16.0),
    ])
    explorer_inline = ui.link("inline-explorer", "Awesome TTA Web Explorer", SITE_URL, weight=600, font_size=16.0)
    topics_doc_inline = ui.link("inline-topics-md", "TOPICS.md", "TOPICS.md", weight=600, font_size=16.0)
    papers_yml_inline = ui.link("inline-papers-yml", "data/papers.yml", "data/papers.yml", weight=500, font_size=14.5, mono=True)
    site_inline = ui.link("inline-website", "interactive website", SITE_URL, weight=500, font_size=16.0)
    contrib_doc_inline = ui.link("inline-contributing-md", "CONTRIBUTING.md", "CONTRIBUTING.md", weight=500, font_size=16.0)

    return f"""<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/masthead-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="assets/masthead-light.svg">
  <img alt="Awesome Test-Time Adaptation" src="assets/masthead-light.svg" width="100%">
</picture>

<br>

[![Interactive Explorer](https://img.shields.io/badge/Interactive_Explorer-Website_%E2%86%97-971B49?style=flat-square&labelColor=0C1B1C)]({SITE_URL})
[![Awesome](https://img.shields.io/badge/Awesome-TTA-02797C?style=flat-square&labelColor=0C1B1C)](https://awesome.re)
[![GitHub stars](https://img.shields.io/github/stars/0917Ray/Awesome-Test-Time-Adaptation?style=flat-square&label=Stars&labelColor=0C1B1C&color=004E51)]({REPO_URL}/stargazers)
[![Last commit](https://img.shields.io/github/last-commit/0917Ray/Awesome-Test-Time-Adaptation?style=flat-square&label=Updated&labelColor=0C1B1C&color=324648)]({REPO_URL}/commits/main)
[![License: CC0-1.0](https://img.shields.io/badge/License-CC0_1.0-60787A?style=flat-square&labelColor=0C1B1C)](LICENSE)

{nav_bar}

</div>

---

## Citation

If this collection helps your research, please consider citing:

```bibtex
@misc{{fang2026awesometta,
  title        = {{Awesome Test-Time Adaptation}},
  author       = {{Changrui Fang}},
  year         = {{2026}},
  howpublished = {{\\url{{{REPO_URL}}}}}
}}
```

---

## Browse & Taxonomy

> **Interactive Multi-Axis Filter:** Visit the {explorer_inline} to filter simultaneously across **years**, **venues**, and **research topics**, switch between **EN / 中文**, and copy verified **BibTeX** in one click.

### By Topic

See {topics_doc_inline} for the complete topic-grouped index.

| Topic | Focus & Formulation | Methods |
| :--- | :--- | :--- |
{topic_table}

### By Year

{year_index_md}

---

## Papers by Year

{papers_by_year_md}

---

## Contributing & Updating

All paper records live in a single structured file: {papers_yml_inline}.
Run `python3 scripts/build.py` locally (or push directly to `main`) to automatically regenerate `README.md`, `TOPICS.md`, SVG header assets, and the {site_inline}. See {contrib_doc_inline} for details.
"""


def generate_topics_md(papers: list[dict[str, Any]], topics_meta: list[dict[str, str]]) -> str:
    sections = []
    for tm in topics_meta:
        tid = tm["id"]
        matched = [p for p in papers if tid in (p.get("topics") or [])]
        if not matched:
            continue
        anchor = re.sub(r"[^a-z0-9]+", "-", tid.lower()).strip("-")
        items = []
        for p in sorted(matched, key=lambda x: (-int(x["year"]), x["method"])):
            honor = f", {p['honor_short']}" if p.get("honor_short") else ""
            items.append(
                f"- [**{p['method']}**](README.md#{p['id']}) (*{p['title']}*, {p['venue']} {p['year']}{honor}) — {p['mechanism_en']}."
            )
        sec = (
            f'<a id="{anchor}"></a>\n\n'
            f"## {tm['en']}\n\n"
            f"{tm.get('desc', '')}\n\n"
            + "\n".join(items)
        )
        sections.append(sec)

    body = "\n\n".join(sections)
    return f"""# Topics in Test-Time Adaptation

Topic-oriented index generated automatically from [`data/papers.yml`](data/papers.yml). You can also filter by multiple topics interactively on the [Awesome TTA Website]({SITE_URL}).

{body}
"""


def main() -> None:
    taxonomy = json.loads(TAXONOMY_PATH.read_text(encoding="utf-8"))
    papers = parse_papers_yml(DATA_YML_PATH.read_text(encoding="utf-8"))

    # Keep chronological order (timeline) as canonical index order
    papers.sort(key=lambda p: int(p.get("year", 0)))

    topics_list: list[dict[str, str]] = list(taxonomy.get("topics", []))
    known_topics = {t["id"] for t in topics_list}
    for p in papers:
        for tp in p.get("topics", []):
            if tp not in known_topics:
                topics_list.append({"id": tp, "en": tp, "zh": tp, "icon": "🧩", "desc": ""})
                known_topics.add(tp)

    js_output = (
        "// Auto-generated by scripts/build.py - edit data/papers.yml instead.\n\n"
        f"window.SITE_I18N = {json.dumps(taxonomy['site_i18n'], ensure_ascii=False, indent=2)};\n"
        "window.SITE_I18N.en.showingCount = function (s, t) { return s + ' / ' + t + (t === 1 ? ' paper' : ' papers'); };\n"
        "window.SITE_I18N.zh.showingCount = function (s, t) { return '共展示 ' + s + ' / ' + t + ' 篇论文'; };\n\n"
        f"window.TOPIC_TAXONOMY = {json.dumps(topics_list, ensure_ascii=False, indent=2)};\n\n"
        f"window.VENUE_TAXONOMY = {json.dumps(taxonomy.get('venues', []), ensure_ascii=False, indent=2)};\n\n"
        f"window.PAPERS_DATA = {json.dumps(papers, ensure_ascii=False, indent=2)};\n"
    )
    OUT_JS_PATH.write_text(js_output, encoding="utf-8")

    prepare_svg_dirs(papers, topics_list)
    ui = InlineSvgRegistry()
    README_PATH.write_text(generate_readme(papers, topics_list, ui), encoding="utf-8")
    TOPICS_PATH.write_text(generate_topics_md(papers, topics_list), encoding="utf-8")

    hasher = hashlib.sha256()
    hasher.update(js_output.encode("utf-8"))
    if STYLES_CSS_PATH.exists():
        hasher.update(STYLES_CSS_PATH.read_bytes())
    if APP_JS_PATH.exists():
        hasher.update(APP_JS_PATH.read_bytes())
    ver = hasher.hexdigest()[:8]

    if INDEX_HTML_PATH.exists():
        idx_html = INDEX_HTML_PATH.read_text(encoding="utf-8")
        idx_html = re.sub(r'href="\./styles\.css(?:\?v=[^"]*)?"', f'href="./styles.css?v={ver}"', idx_html)
        idx_html = re.sub(r'src="\./papers-data\.js(?:\?v=[^"]*)?"', f'src="./papers-data.js?v={ver}"', idx_html)
        idx_html = re.sub(r'src="\./app\.js(?:\?v=[^"]*)?"', f'src="./app.js?v={ver}"', idx_html)
        INDEX_HTML_PATH.write_text(idx_html, encoding="utf-8")

    print(f"Built {len(papers)} papers -> papers-data.js, README.md, TOPICS.md (v={ver}).")


if __name__ == "__main__":
    main()
