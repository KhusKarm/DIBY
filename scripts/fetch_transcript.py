"""
Fetch & Slice Real YouTube Transcripts (No API Key Required)
----------------------------------------------------------
Reads a DIBY flowchart JSON (e.g. content/flows/first-20-hours.json),
fetches the real YouTube captions via youtube-transcript-api (trying English
first, then any available language), slices captions into each node's
[startSec, nextNodeStartSec] window, cleans basic spacing/tags, and saves
the `transcript` field onto every node.
"""

import json
import re
import sys
from pathlib import Path
from youtube_transcript_api import YouTubeTranscriptApi


def clean_caption_text(raw: str) -> str:
    text = re.sub(r"\[[^\]]+\]", "", raw)  # remove [Music], [Applause], etc.
    text = re.sub(r"\s+", " ", text).strip()
    return text


def populate_flow_transcript(flow_path: Path) -> dict:
    data = json.loads(flow_path.read_text(encoding="utf-8"))
    video_id = data["youtubeId"]

    api = YouTubeTranscriptApi()
    try:
        entries = api.fetch(video_id, languages=["en", "en-US", "en-GB", "hi"])
    except Exception:
        transcript_list = api.list(video_id)
        first = next(iter(transcript_list))
        entries = first.fetch()

    items = [{"start": float(e.start), "text": clean_caption_text(e.text)} for e in entries]
    nodes = data["nodes"]

    # Sort nodes by startSec to slice accurately, while preserving original order
    sorted_nodes = sorted(nodes, key=lambda n: n["startSec"])
    for idx, node in enumerate(sorted_nodes):
        s = node["startSec"]
        e = sorted_nodes[idx + 1]["startSec"] if idx + 1 < len(sorted_nodes) else 10**9
        seg_lines = [it["text"] for it in items if s <= it["start"] < e and it["text"]]
        joined = " ".join(seg_lines).strip()
        if joined:
            # Capitalize first character and break into readable paragraphs every ~4 sentences
            joined = joined[0].upper() + joined[1:]
            node["transcript"] = joined

    flow_path.write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding="utf-8")
    return {
        "file": flow_path.name,
        "videoId": video_id,
        "captions": len(items),
        "nodes_with_transcript": sum(1 for n in nodes if n.get("transcript")),
        "total_nodes": len(nodes),
    }


if __name__ == "__main__":
    root = Path(__file__).resolve().parent.parent
    targets = sys.argv[1:]
    if not targets:
        targets = [str(p) for p in sorted((root / "content" / "flows").glob("*.json"))]

    for t in targets:
        p = Path(t)
        if not p.is_absolute():
            p = root / t
        try:
            res = populate_flow_transcript(p)
            print("OK:", res)
        except Exception as exc:
            print("ERR:", p.name, exc)
