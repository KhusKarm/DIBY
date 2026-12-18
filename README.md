# DIBY — Do It By Yourself

DIBY turns long videos into step-by-step, timestamped knowledge maps. Search a question, topic, or creator to find relevant answers, then explore a flowchart with video clips, edited transcripts, key points, and references.

## Features

- Search across video flowcharts and individual steps.
- Explore connected, timestamped flowchart nodes.
- Open the matching video segment and transcript.
- Browse the prebuilt library by topic and creator.
- Save flowcharts to a personal library stored in this browser.
- Switch between light, dark, and dull-view themes.
- Share a link to a specific step.
- Use the implementation playbook to turn ideas into actions.

## Run locally

DIBY is a static site and does not require a build step. From the project root, start a local web server:

```bash
python -m http.server 8000
```

Then open [http://localhost:8000](http://localhost:8000).

## Content tools

The flowcharts are stored in `content/flows/`. After adding or editing a flowchart, rebuild the catalog and search index:

```bash
python scripts/build_index.py
```

To generate a flowchart from a YouTube video, install the generator dependencies:

```bash
pip install youtube-transcript-api google-genai
```

Set a Gemini API key, then run the generator with the video URL and metadata:

```powershell
$env:GEMINI_API_KEY = "your-api-key"
python scripts/generate_flow.py "https://youtu.be/VIDEO_ID" --id "my-video" --title "Video title" --creator "Creator name"
python scripts/build_index.py
```

To populate or refresh transcripts for existing flowcharts:

```bash
pip install youtube-transcript-api
python scripts/fetch_transcript.py content/flows/my-video.json
```

## Deploy

The repository includes a GitHub Actions workflow at `.github/workflows/pages.yml` that deploys the site when changes are pushed to `main`.

To enable deployment, open the repository's **Settings → Pages**, set **Build and deployment → Source** to **GitHub Actions**, and push to `main` or run the workflow manually from the **Actions** tab.

Saved flowcharts are stored in the browser's local storage and are not synced across devices.
