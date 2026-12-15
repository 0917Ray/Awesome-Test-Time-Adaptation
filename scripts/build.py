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
import json
import re
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
DATA_YML_PATH = ROOT / "data" / "papers.yml"
TAXONOMY_PATH = ROOT / "data" / "taxonomy.json"
OUT_JS_PATH = ROOT / "papers-data.js"
README_PATH = ROOT / "README.md"
TOPICS_PATH = ROOT / "TOPICS.md"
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


def generate_readme(papers: list[dict[str, Any]], topics_meta: list[dict[str, str]]) -> str:
    years = sorted({int(p["year"]) for p in papers}, reverse=True)
    by_year: dict[int, list[dict[str, Any]]] = {y: [] for y in years}
    for p in papers:
        by_year[int(p["year"])].append(p)

    year_rows = []
    for y in years:
        methods = ", ".join(item["method"] for item in by_year[y])
        year_rows.append(f"| [{y}](#year-{y}) | {len(by_year[y])} | {methods} |")
    year_table = "\n".join(year_rows)

    topic_rows = []
    for tm in topics_meta:
        tid = tm["id"]
        matched = [p["method"] for p in papers if tid in (p.get("topics") or [])]
        if matched:
            anchor = re.sub(r"[^a-z0-9]+", "-", tid.lower()).strip("-")
            topic_rows.append(
                f"| {tm.get('icon', '🧩')} | [{tm['en']}](TOPICS.md#{anchor}) | {', '.join(matched)} |"
            )
    topic_table = "\n".join(topic_rows)

    year_sections = []
    for y in years:
        entries_md = []
        for p in by_year[y]:
            star = "⭐ " if p.get("landmark") else ""
            honor = f" ({p['honor_short']})" if p.get("honor_short") else ""
            topic_chips = " ".join(f"`{tp}`" for tp in (p.get("topics") or []))
            badges = []
            if p.get("arxiv_url"):
                badges.append(
                    f"[![arXiv](https://img.shields.io/badge/arXiv-{p['arxiv_id']}-b31b1b?logo=arxiv&logoColor=white)]({p['arxiv_url']})"
                )
            vb = venue_badge(p)
            if vb:
                badges.append(vb)
            if p.get("code_url"):
                badges.append(
                    f"[![Code](https://img.shields.io/badge/Code-GitHub-181717?logo=github)]({p['code_url']})"
                )
            if p.get("project_url"):
                badges.append(
                    f"[![Project](https://img.shields.io/badge/Project-Website-0969da?logo=googlechrome&logoColor=white)]({p['project_url']})"
                )
            badges_str = " ".join(badges)
            summary_plain = strip_html(str(p.get("takeaway_en") or p.get("mechanism_en") or ""))

            entry = (
                f'<a id="{p["id"]}"></a>\n'
                f"- {star}**{p['method']}** - *{p['title']}*. **{p['venue']} {p['year']}{honor}**. {topic_chips}\n"
                f"  {badges_str}\n"
                f"  - *Authors:* {p['authors_en']} ({p['affiliations_en']})\n"
                f"  - {summary_plain}"
            )
            entries_md.append(entry)

        sec = f'<a id="year-{y}"></a>\n\n### 🗓️ {y}\n\n' + "\n\n".join(entries_md)
        year_sections.append(sec)

    papers_by_year_md = "\n\n".join(year_sections)

    return f"""<div align="center">

# 🧭 Awesome Test-Time Adaptation

[![Awesome](https://awesome.re/badge-flat2.svg)](https://awesome.re)
[![Website](https://img.shields.io/badge/Website-Interactive%20Explorer-02797C?logo=googlechrome&logoColor=white)]({SITE_URL})
[![GitHub stars](https://img.shields.io/github/stars/0917Ray/Awesome-Test-Time-Adaptation?style=social)]({REPO_URL}/stargazers)
[![Last commit](https://img.shields.io/github/last-commit/0917Ray/Awesome-Test-Time-Adaptation?logo=github)]({REPO_URL}/commits/main)
[![License: CC0-1.0](https://img.shields.io/badge/License-CC0--1.0-blue.svg)](LICENSE)

**A curated, proceedings-verified collection of landmark Test-Time Adaptation (TTA) papers.**

🌐 **Interactive Website (Multi-Select Filter, Search & One-Click BibTeX):** [{SITE_URL}]({SITE_URL})

</div>

---

## 🔎 Browse Options

> 💡 **Tip:** Visit the [**Interactive Web Explorer**]({SITE_URL}) to filter papers simultaneously across multiple **years**, **venues**, and **research topics**, switch between **English / 中文**, and copy verified **BibTeX** citations in one click.

### 🗓️ By Year

| Year | Papers | Methods |
| --- | :---: | --- |
{year_table}

### 🧩 By Topic

See [TOPICS.md](TOPICS.md) for the full topic-grouped index:

| Icon | Topic | Methods |
| --- | --- | --- |
{topic_table}

---

## 📚 Papers by Year

{papers_by_year_md}

---

## 🤝 Contributing & Updating

All paper records live in a single structured file: [`data/papers.yml`](data/papers.yml).
Run `python3 scripts/build.py` locally (or push directly to `main`) to automatically regenerate `README.md`, `TOPICS.md`, and the [interactive website]({SITE_URL}). See [CONTRIBUTING.md](CONTRIBUTING.md) for details.

## 📝 Citation

If this collection helps your research, please consider citing:

```bibtex
@misc{{fang2026awesometta,
  title        = {{Awesome Test-Time Adaptation}},
  author       = {{Changrui Fang}},
  year         = {{2026}},
  howpublished = {{\\url{{{REPO_URL}}}}}
}}
```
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
            f"## {tm.get('icon', '🧩')} {tm['en']}\n\n"
            f"{tm.get('desc', '')}\n\n"
            + "\n".join(items)
        )
        sections.append(sec)

    body = "\n\n".join(sections)
    return f"""# 🧩 Topics in Test-Time Adaptation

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

    README_PATH.write_text(generate_readme(papers, topics_list), encoding="utf-8")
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
