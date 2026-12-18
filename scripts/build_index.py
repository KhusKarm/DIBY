"""
DIBY Auto-Index Builder
-----------------------
Scans content/flows/*.json and automatically generates:
  1. content/index.json        (Home Page catalog)
  2. content/search-index.json (Answer-First Step + Video Search Index)

Run anytime you add or edit a flowchart JSON:
  python scripts/build_index.py
"""

import json
import re
from pathlib import Path

CATEGORY_MAP = {
    "first-20-hours": "Focus & Skills",
    "master-your-sleep": "Health & Sleep",
    "huberman-mentally-dangerous": "Focus & Skills",
    "sahar-yousef-focus": "Focus & Skills",
    "boring-business-masterclass": "Business & Wealth",
    "why-dollar-global-currency": "Geopolitics & Society",
    "naxalism-in-india": "Geopolitics & Society",
    "hamas-israel-conflict": "Geopolitics & Society",
    "reality-of-reservation": "Geopolitics & Society",
    "why-is-iran-at-war": "Geopolitics & Society",
    "not-take-things-personally": "Focus & Skills",
    "master-procrastinator": "Focus & Skills",
    "start-with-why": "Business & Wealth",
    "sleep-is-your-superpower": "Health & Sleep",
    "david-goggins-inner-strength": "Focus & Skills",
    "controlling-your-dopamine": "Focus & Skills",
    "science-of-muscle-growth": "Health & Sleep",
    "making-breaking-habits": "Focus & Skills",
    "indian-geography-oneshot": "Education & UPSC",
}

SYNONYMS = {
    "caffeine": "coffee tea morning drink",
    "adenosine": "sleepiness tired coffee crash",
    "hypertrophy": "build body muscle workout strength",
    "cortisol": "stress morning wake up energy",
    "dopamine": "motivation focus reward addiction",
    "petrodollar": "oil saudi dollar currency",
    "ukulele": "music guitar instrument chords",
    "msme": "small business loan startup factory",
}


def enrich_keywords(text: str) -> str:
    lower = text.lower()
    extras = []
    for key, syn in SYNONYMS.items():
        if key in lower:
            extras.append(syn)
    return " ".join(extras)


def main():
    root = Path(__file__).resolve().parent.parent
    flows_dir = root / "content" / "flows"
    index_path = root / "content" / "index.json"
    search_path = root / "content" / "search-index.json"

    existing_order = []
    existing_meta = {}
    if index_path.exists():
        for item in json.loads(index_path.read_text(encoding="utf-8")):
            existing_order.append(item["id"])
            existing_meta[item["id"]] = item

    flow_files = {p.stem: p for p in flows_dir.glob("*.json")}
    ordered_ids = [fid for fid in existing_order if fid in flow_files] + sorted(
        fid for fid in flow_files if fid not in existing_order
    )

    catalog = []
    search_steps = []

    for fid in ordered_ids:
        fpath = flow_files[fid]
        data = json.loads(fpath.read_text(encoding="utf-8"))
        prev = existing_meta.get(fid, {})
        nodes = data.get("nodes", [])
        topic_group = prev.get("topicGroup") or CATEGORY_MAP.get(fid, "General")

        catalog.append({
            "id": fid,
            "title": data.get("title", prev.get("title", fid)),
            "creator": data.get("creator", prev.get("creator", "")),
            "badge": data.get("badge", prev.get("badge", "Video")),
            "duration": data.get("duration", prev.get("duration", "")),
            "topicGroup": topic_group,
            "nodeCount": len(nodes),
            "summary": data.get("summary", ""),
            "file": f"content/flows/{fpath.name}",
            "is_published": prev.get("is_published", True),
        })

        for idx, node in enumerate(nodes):
            combined = " ".join([
                node.get("title", ""),
                node.get("short", ""),
                node.get("detail", ""),
                " ".join(node.get("keyPoints", [])),
            ])
            search_steps.append({
                "flowId": fid,
                "flowTitle": data.get("title", ""),
                "creator": data.get("creator", ""),
                "badge": data.get("badge", ""),
                "topicGroup": topic_group,
                "step": idx + 1,
                "nodeId": node.get("id", ""),
                "category": node.get("category", ""),
                "timestamp": node.get("timestamp", "00:00"),
                "title": node.get("title", ""),
                "short": node.get("short", ""),
                "keyPoints": node.get("keyPoints", []),
                "keywords": enrich_keywords(combined),
            })

    index_path.write_text(json.dumps(catalog, indent=2, ensure_ascii=False), encoding="utf-8")
    search_payload = {"flows": catalog, "steps": search_steps}
    search_path.write_text(json.dumps(search_payload, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"Built index.json ({len(catalog)} flows) & search-index.json ({len(search_steps)} steps).")


if __name__ == "__main__":
    main()
