# FirstStep — Fresher Job Feed

A mobile-first static page for browsing fresher-friendly fictional job listings.

## Run locally

From this directory, start a local static server:

```bash
python -m http.server 8000
```

Open <http://localhost:8000>. The page loads `data/jobs.json`, filters fresher-friendly posts, and supports city and role/company search.

## Python feed checks

```bash
python -m pip install pytest
python -m pytest -q
```

The original feed helpers are in `jobfeed/feed.py`.
