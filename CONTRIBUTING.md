# Contributing

Thank you for helping improve **Awesome Test-Time Adaptation**. Contributions can add landmark papers, correct metadata, repair links, or refine topic tags.

## Single Source of Truth (`data/papers.yml`)

All paper records live in [`data/papers.yml`](data/papers.yml). Do not edit `README.md`, `TOPICS.md`, or `papers-data.js` manually — they are generated automatically by `scripts/build.py`.

To add a paper:

1. Append a structured record to [`data/papers.yml`](data/papers.yml) with verified venue/arXiv/code/project links, full author and institutional affiliation metadata, concise summaries (`en` & `zh`), and an authoritative BibTeX entry.
2. Run the zero-dependency build script locally to preview and update generated files:
   ```bash
   python3 scripts/build.py
   ```
3. Open a pull request (or push to `main` — GitHub Actions also runs `python3 scripts/build.py` automatically and deploys the interactive website).

## Pull Request Checklist

- [ ] I checked `data/papers.yml` for duplicate titles and method names.
- [ ] I verified the exact paper title, authors, affiliations, venue, year, and working URLs.
- [ ] I included a proceedings-verified BibTeX entry.
- [ ] I ran `python3 scripts/build.py` (or verified YAML formatting).

By contributing, you agree that your contribution is made available under the repository's [CC0 1.0 Universal](LICENSE) dedication.
