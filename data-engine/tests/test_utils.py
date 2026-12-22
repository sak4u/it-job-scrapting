from datetime import datetime, timezone

from app.utils import canonicalize_url, content_hash, normalize_text, parse_date, slugify, to_float, to_int


def test_normalize_text_preserves_technical_tokens_and_arabic():
    assert normalize_text("Développeur C++ / C# .NET (Full-Stack)") == "developpeur c++ c# .net full stack"
    assert normalize_text("  React.js, Node.js  ") == "react.js node.js"
    assert normalize_text("مطور واجهات أمامية") == "مطور واجهات امامية"
    assert normalize_text(None) == ""


def test_slugify_and_canonical_url():
    assert slugify("Développeur Back-End / API") == "developpeur-back-end-api"
    assert slugify("") == "unknown"
    assert canonicalize_url("HTTPS://Example.com/Job/123/?utm_source=x#apply") == "https://example.com/Job/123"


def test_content_hash_is_stable_and_field_separated():
    first = content_hash("titre", "entreprise", "description")
    assert first == content_hash("titre", "entreprise", "description")
    assert first != content_hash("titre entreprise", "description", "")
    assert len(first) == 64


def test_parse_date_handles_timezones_and_invalid_values():
    parsed = parse_date("2026-12-21")
    assert parsed == datetime(2026, 12, 21, tzinfo=timezone.utc)
    assert parse_date(None) is None
    assert parse_date("not a date") is None
    assert parse_date(datetime(2026, 1, 1)).tzinfo is not None


def test_numeric_coercion_rejects_garbage():
    assert to_int("1 200") == 1200
    assert to_int("abc") is None
    assert to_float("1 200,50") == 1200.5
    assert to_float("") is None
