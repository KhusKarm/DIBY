"""
DIBY Transcript-Grounded Flowchart Generator
------------------------------------------
Fetches the complete timestamped transcript from a YouTube URL,
divides it into chronological segments, cleans the transcript into
readable edited text, and uses Gemini to generate a full-detail
DIBY flowchart JSON + updates content/index.json.

Requirements:
  pip install youtube-transcript-api google-genai

Usage:
  set GEMINI_API_KEY=your_key_here
  python scripts/generate_flow.py "https://youtu.be/5MgBikgcWnY" --id first-20-hours --title "The First 20 Hours" --creator "Josh Kaufman"
"""

import argparse
import json
import os
import re
from pathlib import Path
from urllib.parse import parse_qs, urlparse

from google import genai
from youtube_transcript_api import YouTubeTranscriptApi


def extract_youtube_id(url: str) -> str:
    parsed = urlparse(url)
    if parsed.hostname in ("youtu.be", "www.youtu.be"):
        return parsed.path.lstrip("/")
    if "youtube.com" in (parsed.hostname or ""):
        qs = parse_qs(parsed.query)
        if "v" in qs:
            return qs["v"][0]
    raise ValueError(f"Could not extract YouTube ID from: {url}")


def fmt_timestamp(seconds: float) -> str:
    s = int(seconds)
    h, rem = divmod(s, 3600)
    m, sec = divmod(rem, 60)
    return f"{h}:{m:02d}:{sec:02d}" if h > 0 else f"{m:02d}:{sec:02d}"


def fetch_timestamped_transcript(video_id: str) -> str:
    api = YouTubeTranscriptApi()
    entries = api.fetch(video_id)
    lines = []
    for item in entries:
        ts = fmt_timestamp(item.start)
        text = item.text.replace("\n", " ").strip()
        lines.append(f"[{ts} | {int(item.start)}s] {text}")
    return "\n".join(lines)


def build_prompt(url: str, video_id: str, title: str, creator: str, transcript_text: str) -> str:
    return f"""
You are building a truthful, zero-skipped-parts knowledge flowchart for DIBY (Do It By Yourself).
Analyze the COMPLETE timestamped transcript below and convert it into a structured horizontal flowchart JSON.

Video Title: {title}
Creator: {creator}
YouTube URL: {url}
YouTube ID: {video_id}

STRICT RULES:
1. Cover the ENTIRE video from start to finish without skipping sections.
2. Group nodes logically into 4 to 7 horizontal columns (col: 0..N-1, row: 0..2).
3. For EACH node:
   - `startSec`: exact integer start second from the transcript.
   - `timestamp`: formatted MM:SS or H:MM:SS matching `startSec`.
   - `transcript`: Edited, readable transcript for ONLY that node's time window (fix punctuation, remove filler words like "um/uh", preserve the speaker's real examples and Q&A context cleanly).
   - `detail`: Comprehensive, faithful explanation grounded strictly in that transcript segment.
   - `keyPoints`: 2-3 concrete takeaways from that segment.
   - `references`: 1-2 real, verifiable external reference links (books, papers, official sites, Wikipedia).
4. Return ONLY valid JSON matching this exact top-level structure:
{{
  "id": "slug",
  "title": "{title}",
  "creator": "{creator}",
  "badge": "Video",
  "youtubeId": "{video_id}",
  "youtubeUrl": "{url}",
  "duration": "MM:SS",
  "accent": "#2563eb",
  "summary": "...",
  "columns": [{{"id": 0, "label": "01 • ..."}}],
  "nodes": [
    {{
      "id": "n-01",
      "col": 0,
      "row": 0,
      "color": "#2563eb",
      "icon": "📌",
      "timestamp": "00:00",
      "startSec": 0,
      "category": "01 • Section",
      "title": "...",
      "short": "...",
      "transcript": "...",
      "detail": "...",
      "keyPoints": ["..."],
      "references": [{{"title": "...", "type": "Article", "url": "https://..."}}]
    }}
  ],
  "edges": [["n-01", "n-02"]]
}}

FULL TRANSCRIPT:
{transcript_text}
""".strip()


def main():
    parser = argparse.ArgumentParser(description="Generate a DIBY flowchart from a YouTube URL.")
    parser.add_argument("url", help="YouTube video URL")
    parser.add_argument("--id", required=True, help="Slug ID (e.g. my-video-slug)")
    parser.add_argument("--title", required=True, help="Video title")
    parser.add_argument("--creator", required=True, help="Creator / Speaker")
    parser.add_argument("--badge", default="Video", help="Short badge label")
    args = parser.parse_args()

    api_key = os.environ.get("GEMINI_API_KEY")
    if not api_key:
        raise SystemExit("Error: Set GEMINI_API_KEY environment variable first.")

    video_id = extract_youtube_id(args.url)
    print(f"Fetching transcript for {video_id}...")
    transcript_text = fetch_timestamped_transcript(video_id)

    client = genai.Client(api_key=api_key)
    prompt = build_prompt(args.url, video_id, args.title, args.creator, transcript_text)

    print("Generating structured flowchart with Gemini...")
    response = client.models.generate_content(
        model="gemini-2.5-flash",
        contents=prompt,
        config={"response_mime_type": "application/json"},
    )

    flow_data = json.loads(response.text)
    flow_data["id"] = args.id
    flow_data["badge"] = args.badge

    root = Path(__file__).resolve().parent.parent
    flow_path = root / "content" / "flows" / f"{args.id}.json"
    flow_path.parent.mkdir(parents=True, exist_ok=True)
    flow_path.write_text(json.dumps(flow_data, indent=2, ensure_ascii=False), encoding="utf-8")

    index_path = root / "content" / "index.json"
    catalog = json.loads(index_path.read_text(encoding="utf-8")) if index_path.exists() else []
    entry = {
        "id": args.id,
        "title": flow_data.get("title", args.title),
        "creator": flow_data.get("creator", args.creator),
        "badge": args.badge,
        "duration": flow_data.get("duration", ""),
        "file": f"content/flows/{args.id}.json",
        "is_published": True,
    }
    catalog = [c for c in catalog if c.get("id") != args.id] + [entry]
    index_path.write_text(json.dumps(catalog, indent=2, ensure_ascii=False), encoding="utf-8")

    print(f"Saved {flow_path} ({len(flow_data.get('nodes', []))} nodes) and updated {index_path}.")


if __name__ == "__main__":
    main()
