"""Tiny job feed for freshers. Read data/jobs.json, clean it, and filter it."""
import json
import re
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

CITY_ALIASES = {
    "bangalore": "Bengaluru",
    "gurgaon": "Gurugram",
    "delhi": "New Delhi",
    "navi mumbai": "Mumbai",
}

_TRACKING_PARAMS = {"gclid", "fbclid", "mc_cid", "mc_eid"}


def load(path="data/jobs.json"):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def normalize_city(city):
    """Normalize whitespace, casing, and known city aliases."""
    c = " ".join(city.strip().split())
    if not c:
        return c
    return CITY_ALIASES.get(c.casefold(), c.title())


def min_years(experience):
    """Smallest number of years a post accepts. 'Fresher'/'Internship' = 0."""
    e = str(experience).lower()
    if "fresher" in e or "intern" in e:
        return 0
    nums = re.findall(r"\d+(?:\.\d+)?", e)
    if not nums:
        return None
    smallest = min(float(n) for n in nums)
    return int(smallest) if smallest.is_integer() else smallest


def is_fresher(job):
    """A post is for freshers if it accepts 0 or 1 years."""
    y = min_years(job["experience"])
    return y is not None and y <= 1


def _canonical_url(url):
    """Drop common analytics parameters so tracked copies deduplicate."""
    if not url:
        return ""
    parts = urlsplit(url.strip())
    query = sorted(
        (key, value)
        for key, value in parse_qsl(parts.query, keep_blank_values=True)
        if not key.casefold().startswith("utm_") and key.casefold() not in _TRACKING_PARAMS
    )
    return urlunsplit((parts.scheme.casefold(), parts.netloc.casefold(), parts.path.rstrip("/"), urlencode(query), ""))


def dedupe(jobs):
    """Remove duplicate posts using case-insensitive fields and clean URLs."""
    seen_fields, seen_urls, out = set(), set(), []
    for j in jobs:
        company = " ".join(str(j.get("company", "")).split()).casefold()
        title = " ".join(str(j.get("title", "")).split()).casefold()
        city = normalize_city(str(j.get("city", ""))).casefold()
        url = _canonical_url(j.get("url", ""))
        fields_key = (company, title, city)
        # Match the documented company/title/city identity, and also collapse
        # the same URL when its title/company casing or tracking query differs.
        if fields_key not in seen_fields and (not url or url not in seen_urls):
            seen_fields.add(fields_key)
            if url:
                seen_urls.add(url)
            out.append(j)
    return out


def fresher_feed(jobs):
    return [dict(j, city=normalize_city(j["city"])) for j in dedupe(jobs) if is_fresher(j)]
