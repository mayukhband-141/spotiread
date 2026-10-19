<div align="center">

# SpotiRead

**Read and listen at the same time — with an AI directing the performance.**

SpotiRead combines three proven techniques into a single flow:

1. **Simultaneous reading + listening (read-along)** — hearing a word while your eyes track it is the classic dual-channel learning trick behind language-learning apps, audiobooks-with-text, and kids' read-along stories. Input through two senses lands harder than either alone.
2. **Word-by-word karaoke sync (Spotify lyrics pattern)** — the exact engagement mechanic that makes Spotify lyrics addictive: every word lights up as it's spoken, your eye never wanders, and you can tap any word to jump there.
3. **LLM emotion annotation (local Ollama)** — while you read, Ollama analyzes your text *sentence by sentence* — detecting emotion, injecting dramatic pauses, and directing rate, pitch, and delivery — so the narration performs instead of droning.

Paste a speech, poem, article, or lyrics. SpotiRead narrates it with neural TTS, highlights each word in real time, and tints every line with the emotion the AI detected in it. Three techniques, one drill, zero setup.

[![Python](https://img.shields.io/badge/Python-3.9%2B-3776AB?logo=python&logoColor=white)](https://python.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-server-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![edge-tts](https://img.shields.io/badge/TTS-edge--tts-blue)](https://github.com/rany2/edge-tts)
[![Ollama](https://img.shields.io/badge/AI-Ollama-fff?logo=ollama&logoColor=black)](https://ollama.com)

</div>

---

## Features

- **Word-by-word karaoke highlighting** — synced to millisecond word boundaries from edge-tts, with click-to-seek on any word or line
- **Ollama Emotion Director** (optional) — a local LLM analyzes your text and returns:
  - overall mood, speech-rate and pitch adjustments, and a director's note
  - per-sentence emotion annotations (joy, awe, melancholy, urgency…) with inline SVG emotion icons and CSS tints
  - deterministic dramatic pauses injected without breaking read-along sync
- **Neural voices** — Microsoft edge-tts (studio quality, free), with the browser Web Speech API as an offline fallback
- **Reading modes** — Bionic Reading, Focus Spotlight, and dyslexia-friendly Lexend font
- **Spotify-grade UI** — playback bar with scrubber, speed control, volume, auto-scroll, fullscreen immersion, and six mood themes
- **Ollama pipeline HUD** — live progress panel showing connect → direct → annotate with a streaming log

## Quick Start

### One-click (Windows)

Double-click **`start.bat`** — it installs dependencies if missing and launches the app.

### Manual

```bash
pip install -r requirements.txt
python server.py
```

Open **http://localhost:8000** in your browser.

### Optional: enable the AI director

```bash
ollama pull gemma3:4b   # or any chat model
ollama serve            # if not already running
```

Then click **Direct with Ollama** in the app. Without Ollama everything still works — you just get standard narration.

## How it works

```
Browser (app.js)                  FastAPI (server.py)              Ollama
─────────────────                 ───────────────────              ──────
paste text ──────────────────►  /api/tts (edge-tts)
             ◄── audio + word timestamps ──┘
             karaoke highlight via rAF sync loop

click "Direct with Ollama" ───►  /api/ollama/status  ────────────►  /api/tags
                            ──►  /api/ollama/direct  ────────────►  /api/generate
                                 (mood / rate / pitch,                │
                                  deterministic pauses)  ◄────────────┘
                            ──►  /api/ollama/annotate ────────────►  /api/generate
                                 (batched, max 3 in flight,           │
                                  neutral fallback on error)  ◄───────┘
```

Timestamps are aligned to document words by ordinal position with a tolerance window, so repeated words and boundary glitches never desync the highlight. All blocking Ollama calls run off the asyncio event loop, so TTS and static serving never stall.

## API

| Endpoint | Method | Description |
|---|---|---|
| `/api/tts` | POST | Synthesize speech, returns base64 mp3 + word timestamps |
| `/api/voices` | GET | List available edge-tts voices |
| `/api/ollama/status` | GET | Check Ollama availability and installed models |
| `/api/ollama/direct` | POST | Mood / rate / pitch direction for a text sample |
| `/api/ollama/annotate` | POST | Per-sentence emotion annotations (batched) |
| `/api/health` | GET | Server health |

## Project structure

```
spotifyXstudy/
├── server.py          # FastAPI: TTS, Ollama director, static hosting
├── app.js             # Karaoke engine, sync loop, pipeline HUD, UI
├── index.html         # App shell
├── style.css          # Spotify-style themes & emotion tints
├── start.bat          # One-click Windows launcher
├── requirements.txt   # fastapi, uvicorn, edge-tts
└── test_boundary.py   # edge-tts word-boundary smoke test
```

## Tech stack

**Backend** — Python, FastAPI, uvicorn, edge-tts
**Frontend** — Vanilla JS (no build step), Web Audio & Speech APIs
**AI** — Ollama (gemma3:4b by default), strict-JSON prompts with graceful fallbacks

---

<div align="center">
Made for readers who want their texts to <em>perform</em>.
</div>
