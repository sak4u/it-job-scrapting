"""Small, dependency-light helpers shared by the data engine."""
from __future__ import annotations

import hashlib
import re
import unicodedata
from datetime import date, datetime, timezone
from typing import Any
from urllib.parse import urlsplit, urlunsplit

from dateutil import parser as date_parser

_ARABIC_DIACRITICS = re.compile(r"[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed]")
_NON_WORD = re.compile(r"[^a-z0-9\u0600-\u06ff+#.]+")
_WS = re.compile(r"\s+")


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def strip_accents(value: str) -> str:
    decomposed = unicodedata.normalize("NFKD", value)
    return "".join(ch for ch in decomposed if not unicodedata.combining(ch))


def normalize_text(value: str | None, *, keep_plus_hash: bool = True) -> str:
    """Lowercase, de-accent, normalise Arabic diacritics and collapse punctuation."""
    if not value:
        return ""
    text = strip_accents(str(value)).lower()
    text = _ARABIC_DIACRITICS.sub("", text)
    text = text.replace("’", "'").replace("`", "'")
    if keep_plus_hash:
        text = text.replace("c++", "cplusplus").replace("c#", "csharp")
        text = text.replace(".net", "dotnet")
    text = _NON_WORD.sub(" ", text)
    text = text.replace("cplusplus", "c++").replace("csharp", "c#").replace("dotnet", ".net")
    return _WS.sub(" ", text).strip()


def slugify(value: str | None) -> str:
    text = strip_accents(value or "").lower()
    text = re.sub(r"[^a-z0-9\u0600-\u06ff]+", "-", text)
    return text.strip("-") or "unknown"


def content_hash(*parts: str | None) -> str:
    payload = "\u241f".join((p or "").strip() for p in parts)
    return hashlib.sha256(payload.encode("utf-8")).hexdigest()


def canonicalize_url(url: str | None) -> str:
    if not url:
        return ""
    parts = urlsplit(url.strip())
    path = re.sub(r"/+$", "", parts.path or "/")
    return urlunsplit((parts.scheme.lower(), parts.netloc.lower(), path, "", ""))


def parse_date(value: Any) -> datetime | None:
    if value in (None, "", "null"):
        return None
    if isinstance(value, datetime):
        return value if value.tzinfo else value.replace(tzinfo=timezone.utc)
    if isinstance(value, date):
        return datetime(value.year, value.month, value.day, tzinfo=timezone.utc)
    try:
        parsed = date_parser.parse(str(value), fuzzy=True)
    except (ValueError, OverflowError, TypeError):
        return None
    return parsed if parsed.tzinfo else parsed.replace(tzinfo=timezone.utc)


def truncate(value: str | None, limit: int) -> str:
    if not value:
        return ""
    return value[:limit]


def to_int(value: Any) -> int | None:
    if value in (None, ""):
        return None
    try:
        return int(float(str(value).replace(" ", "").replace(",", ".")))
    except (ValueError, TypeError):
        return None


def to_float(value: Any) -> float | None:
    if value in (None, ""):
        return None
    try:
        return float(str(value).replace(" ", "").replace(",", "."))
    except (ValueError, TypeError):
        return None
