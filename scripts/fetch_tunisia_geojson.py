"""Fetch and simplify Tunisia ADM1 boundaries for the frontend choropleth map.

Source: geoBoundaries gbOpen TUN ADM1 (OpenStreetMap / Wambacher), ODbL 1.0.
Run: python scripts/fetch_tunisia_geojson.py
"""
from __future__ import annotations

import json
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "frontend" / "src" / "data" / "tunisia-governorates.json"
META_URL = "https://www.geoboundaries.org/api/current/gbOpen/TUN/ADM1/"
NAME_FIXES = {"El Kef": "Le Kef", "Kebili": "Kébili", "Medenine": "Médenine", "Beja": "Béja", "Manouba": "La Manouba"}
TOLERANCE = 0.012


def perpendicular_distance(point, start, end):
    if start == end:
        return ((point[0] - start[0]) ** 2 + (point[1] - start[1]) ** 2) ** 0.5
    x0, y0 = point
    x1, y1 = start
    x2, y2 = end
    num = abs((y2 - y1) * x0 - (x2 - x1) * y0 + x2 * y1 - y2 * x1)
    den = ((y2 - y1) ** 2 + (x2 - x1) ** 2) ** 0.5
    return num / den if den else 0.0


def simplify(points, tolerance):
    if len(points) < 3:
        return points
    stack = [(0, len(points) - 1)]
    keep = [False] * len(points)
    keep[0] = keep[-1] = True
    while stack:
        first, last = stack.pop()
        max_dist, index = 0.0, None
        for i in range(first + 1, last):
            dist = perpendicular_distance(points[i], points[first], points[last])
            if dist > max_dist:
                max_dist, index = dist, i
        if index is not None and max_dist > tolerance:
            keep[index] = True
            stack.append((first, index))
            stack.append((index, last))
    return [p for p, k in zip(points, keep) if k]


def clean_ring(ring, tolerance):
    simplified = simplify([(float(x), float(y)) for x, y, *_ in ring], tolerance)
    if len(simplified) < 4:
        return None
    if simplified[0] != simplified[-1]:
        simplified.append(simplified[0])
    coords = [[round(x, 3), round(y, 3)] for x, y in simplified]
    area = abs(sum(coords[i][0] * coords[i + 1][1] - coords[i + 1][0] * coords[i][1] for i in range(len(coords) - 1)) / 2)
    return coords, area


def fetch_json(url, timeout=60):
    request = urllib.request.Request(url, headers={"User-Agent": "JMIT/1.0 (Tunisia map display; research)"})
    with urllib.request.urlopen(request, timeout=timeout) as response:
        return json.loads(response.read())


def main():
    meta = fetch_json(META_URL, timeout=30)
    geojson = fetch_json(meta["gjDownloadURL"], timeout=90)
    features = []
    for feature in geojson["features"]:
        name = NAME_FIXES.get(feature["properties"]["shapeName"], feature["properties"]["shapeName"])
        geometry = feature["geometry"]
        polygon_groups = geometry["coordinates"] if geometry["type"] == "MultiPolygon" else [geometry["coordinates"]]
        polygons = []
        for polygon in polygon_groups:
            outer = clean_ring(polygon[0], TOLERANCE)
            if not outer:
                continue
            coords, area = outer
            holes = []
            for hole in polygon[1:]:
                cleaned = clean_ring(hole, TOLERANCE * 2)
                if cleaned and cleaned[1] > 0.002:
                    holes.append(cleaned[0])
            polygons.append((area, [coords, *holes]))
        polygons.sort(key=lambda item: item[0], reverse=True)
        kept = [rings for area, rings in polygons if area >= 0.01][:4] or [polygons[0][1]]
        features.append({
            "type": "Feature",
            "properties": {"name": name, "iso": feature["properties"]["shapeISO"]},
            "geometry": {"type": "MultiPolygon", "coordinates": kept},
        })
    OUT.write_text(json.dumps({
        "type": "FeatureCollection",
        "attribution": "geoBoundaries gbOpen TUN ADM1 (OpenStreetMap / Wambacher), ODbL 1.0; simplified for display",
        "features": features,
    }, ensure_ascii=False, separators=(",", ":")))
    print(f"Wrote {len(features)} governorates, {OUT.stat().st_size / 1024:.1f} KB")


if __name__ == "__main__":
    main()
