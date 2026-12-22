"""Parsing helpers for the Markdown detail pages exposed by the public feeds."""
from __future__ import annotations

import re

_META_LINE = re.compile(r"^\s*-\s*\*\*(?P<key>[^*]+?)\*\*\s*:?\s*(?P<value>.+?)\s*$")
_LINK = re.compile(r"\[([^\]]+)\]\([^)]+\)")
_DATE = re.compile(r"\b(20\d{2}-\d{2}-\d{2})\b")


def _strip_links(value: str) -> str:
    return _LINK.sub(r"\1", value).strip()


def parse_markdown_detail(text: str) -> dict:
    lines = text.splitlines()
    title = ""
    for line in lines:
        if line.startswith("# "):
            title = line[2:].strip()
            break

    metadata: dict[str, str] = {}
    description_lines: list[str] = []
    in_description = False
    for line in lines:
        stripped = line.strip()
        if stripped.startswith("## "):
            heading = stripped[3:].strip().lower()
            if heading.startswith("description"):
                in_description = True
                continue
            if heading.startswith("postuler") or heading.startswith("candidature"):
                in_description = False
                continue
            if in_description:
                description_lines.append(line)
                continue
            in_description = False
            continue
        if in_description:
            if stripped == "---":
                break
            description_lines.append(line)
            continue
        match = _META_LINE.match(line)
        if match:
            key = match.group("key").strip().rstrip(":").strip().lower()
            value = _strip_links(match.group("value"))
            if key and value:
                metadata[key] = value

    description = "\n".join(description_lines).strip()
    return {
        "title": title,
        "metadata": metadata,
        "description": description,
        "publishedAt": metadata.get("date de publication") or _first_date(metadata.get("publiée le", "")),
        "expiresAt": metadata.get("date d'expiration") or metadata.get("date dexpiration"),
    }


def _first_date(value: str) -> str | None:
    match = _DATE.search(value or "")
    return match.group(1) if match else None


def get_meta(metadata: dict[str, str], *keys: str) -> str | None:
    for key in keys:
        if key in metadata and metadata[key]:
            return metadata[key]
    return None
