import asyncio
import base64
import json
import os
import re
import urllib.request
from typing import List, Optional, Tuple
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

try:
    import edge_tts
    EDGE_TTS_AVAILABLE = True
except ImportError:
    EDGE_TTS_AVAILABLE = False

OLLAMA_URL = os.environ.get("OLLAMA_URL", "http://localhost:11434")

app = FastAPI(title="SpotiRead - Voice & Lyrics Studio with Ollama Direction")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class TTSRequest(BaseModel):
    text: str
    voice: Optional[str] = "en-US-ChristopherNeural"
    rate: Optional[str] = "+0%"

class WordTimestamp(BaseModel):
    text: str
    start: float
    end: float

class TTSResponse(BaseModel):
    audio_base64: str
    mime: str
    timestamps: List[WordTimestamp]
    duration: float

class OllamaDirectRequest(BaseModel):
    text: str
    model: Optional[str] = "gemma3:4b"

class OllamaDirectResponse(BaseModel):
    mood: str
    rate: str
    pitch: str
    director_notes: str
    enhanced_text: str
    model_used: str

class AnnotateRequest(BaseModel):
    sentences: List[str]
    model: Optional[str] = "gemma3:4b"

class SentenceAnnotation(BaseModel):
    index: int
    emotion: str          # e.g. "joy", "sadness", "anger", "fear", "surprise", "neutral", "awe", "urgency"
    emoji: str            # single emoji representing the emotion
    intensity: float      # 0.0 - 1.0
    rate_delta: str       # e.g. "-10%", "+0%", "+15%"
    pitch_delta: str      # e.g. "-2Hz", "+0Hz", "+3Hz"
    note: str             # 1-phrase delivery note

class AnnotateResponse(BaseModel):
    annotations: List[SentenceAnnotation]
    overall_mood: str
    model_used: str

DEFAULT_VOICES = [
    {"id": "en-US-ChristopherNeural", "name": "Christopher (US Male - Natural)", "gender": "Male", "locale": "en-US"},
    {"id": "en-US-JennyNeural", "name": "Jenny (US Female - Natural)", "gender": "Female", "locale": "en-US"},
    {"id": "en-US-GuyNeural", "name": "Guy (US Male - Casual)", "gender": "Male", "locale": "en-US"},
    {"id": "en-US-AriaNeural", "name": "Aria (US Female - Crisp)", "gender": "Female", "locale": "en-US"},
    {"id": "en-GB-SoniaNeural", "name": "Sonia (UK Female - Elegant)", "gender": "Female", "locale": "en-GB"},
    {"id": "en-GB-RyanNeural", "name": "Ryan (UK Male - Narrator)", "gender": "Male", "locale": "en-GB"},
    {"id": "en-AU-WilliamNeural", "name": "William (AU Male - Smooth)", "gender": "Male", "locale": "en-AU"},
    {"id": "en-IN-NeerjaNeural", "name": "Neerja (Indian Female - Expressive)", "gender": "Female", "locale": "en-IN"},
    {"id": "en-IN-PrabhatNeural", "name": "Prabhat (Indian Male - Deep)", "gender": "Male", "locale": "en-IN"}
]

@app.get("/api/health")
async def health():
    return {
        "status": "online",
        "engine": "edge-tts" if EDGE_TTS_AVAILABLE else "fallback-needed",
        "edge_tts_available": EDGE_TTS_AVAILABLE
    }

@app.get("/api/voices")
async def get_voices():
    if not EDGE_TTS_AVAILABLE:
        return {"voices": DEFAULT_VOICES, "backend": "offline"}
    try:
        voices = await edge_tts.list_voices()
        english_voices = [
            {"id": v["ShortName"], "name": f"{v['FriendlyName']} ({v['Gender']})", "gender": v["Gender"], "locale": v["Locale"]}
            for v in voices if v["Locale"].startswith("en-")
        ]
        return {"voices": english_voices if english_voices else DEFAULT_VOICES, "backend": "edge-tts"}
    except Exception:
        return {"voices": DEFAULT_VOICES, "backend": "default"}

@app.post("/api/tts", response_model=TTSResponse)
async def generate_speech(req: TTSRequest):
    if not EDGE_TTS_AVAILABLE:
        raise HTTPException(
            status_code=503,
            detail="edge-tts package is not installed. Run 'pip install edge-tts' to enable server neural synthesis."
        )

    clean_text = req.text.strip()
    if not clean_text:
        raise HTTPException(status_code=400, detail="Text cannot be empty.")

    try:
        communicate = edge_tts.Communicate(
            clean_text,
            req.voice or "en-US-ChristopherNeural",
            rate=req.rate or "+0%",
            boundary="WordBoundary"
        )
        audio_chunks = []
        timestamps = []
        
        async for chunk in communicate.stream():
            if chunk["type"] == "audio":
                audio_chunks.append(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                offset_sec = chunk["offset"] / 10_000_000.0
                duration_sec = chunk["duration"] / 10_000_000.0
                timestamps.append(WordTimestamp(
                    text=chunk["text"],
                    start=round(offset_sec, 3),
                    end=round(offset_sec + duration_sec, 3)
                ))

        raw_audio = b"".join(audio_chunks)
        if not raw_audio:
            raise HTTPException(status_code=500, detail="Failed to synthesize audio stream.")

        audio_b64 = base64.b64encode(raw_audio).decode("utf-8")
        last_word_end = timestamps[-1].end if timestamps else 0.0
        total_duration = _estimate_mp3_duration(raw_audio, last_word_end)

        return TTSResponse(
            audio_base64=audio_b64,
            mime="audio/mp3",
            timestamps=timestamps,
            duration=total_duration
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"TTS generation error: {str(e)}")

# =========================================================
# Ollama AI Voice & Emotion Director Endpoints
# =========================================================

ANALYSIS_SAMPLE_CHARS = 1500
ANNOTATE_BATCH_SIZE = 12
ANNOTATE_CONCURRENCY = 3
SENT_SNIPPET_CHARS = 160
VALID_EMOTIONS = {
    "joy", "sadness", "anger", "fear", "surprise", "awe",
    "urgency", "contemplative", "melancholy", "neutral", "inspiring", "playful"
}
RATE_RE = re.compile(r"^[+-]\d{1,3}%$")
PITCH_RE = re.compile(r"^[+-]\d{1,3}Hz$")
EMOJI_RE = re.compile(
    "[\U0001F000-\U0001FAFF\u2600-\u27BF\u2B00-\u2BFF\uFE0F\u2190-\u21FF\u2700-\u27BF]+"
)

_MP3_BITRATE_V1L3 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320]
_MP3_BITRATE_V2L3 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160]


def _strip_emoji(value) -> str:
    """Remove emoji/dingbat runes so the UI can render SVG icons instead."""
    return EMOJI_RE.sub("", str(value or "")).strip()


def _estimate_mp3_duration(data: bytes, fallback: float) -> float:
    """Estimate CBR mp3 duration from the first frame header's bitrate.

    edge-tts emits CBR mp3, so len(bits)/bitrate is accurate enough for a
    progress bar. Falls back to the last word-boundary timestamp if no
    parsable frame is found.
    """
    n = len(data)
    for i in range(min(n - 4, 65536)):
        b0, b1 = data[i], data[i + 1]
        if b0 != 0xFF or (b1 & 0xE0) != 0xE0:
            continue
        version = (b1 >> 3) & 0x03  # 3=MPEG1, 2=MPEG2, 0=MPEG2.5
        layer = (b1 >> 1) & 0x03    # 1=Layer III
        if version == 1 or layer == 0:
            continue
        b2 = data[i + 2]
        bitrate_idx = (b2 >> 4) & 0x0F
        sr_idx = (b2 >> 2) & 0x03
        if bitrate_idx in (0, 15) or sr_idx == 3:
            continue
        table = _MP3_BITRATE_V1L3 if version == 3 else _MP3_BITRATE_V2L3
        bitrate = table[bitrate_idx] * 1000
        if bitrate > 0:
            return round(n * 8 / bitrate, 3)
    return fallback


def _clamp(value: float, low: float, high: float) -> float:
    return max(low, min(high, value))


def _as_int(value, default: int = -1) -> int:
    try:
        return int(value)
    except (TypeError, ValueError):
        return default


def _as_float(value, default: float = 0.5) -> float:
    try:
        return float(value)
    except (TypeError, ValueError):
        return default


def _sanitize_rate(value: str) -> str:
    value = str(value or "").strip()
    return value if RATE_RE.match(value) else "+0%"


def _sanitize_pitch(value: str) -> str:
    value = str(value or "").strip()
    return value if PITCH_RE.match(value) else "+0Hz"


def _neutral_annotation(index: int) -> SentenceAnnotation:
    return SentenceAnnotation(
        index=index, emotion="neutral", emoji="",
        intensity=0.5, rate_delta="+0%", pitch_delta="+0Hz",
        note="Deliver naturally"
    )


def _enhance_text_deterministic(text: str) -> str:
    """Add narrator-style pauses without mangling pre-existing ellipses.

    The old `.replace(". ", "... ")` chain turned every existing "... " into
    "......", which shifted word counts/timestamps and broke read-along sync.
    """
    text = re.sub(r"(?<!\.)\.(?!\.)\s+", "... ", text)
    text = re.sub(r"(?<!!)!(?!!)\s+", "!... ", text)
    text = re.sub(r"(?<!\?)\?(?!\?)\s+", "?... ", text)
    return text


def _call_ollama_sync(payload: dict, timeout: int) -> dict:
    req = urllib.request.Request(
        f"{OLLAMA_URL}/api/generate",
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"}
    )
    with urllib.request.urlopen(req, timeout=timeout) as res:
        return json.loads(res.read().decode("utf-8"))


async def call_ollama(payload: dict, timeout: int = 30) -> dict:
    """Run the blocking urllib call off the event loop.

    Previously these calls ran directly inside `async def` handlers, so a long
    Ollama generation froze the whole server (TTS/health requests stalled).
    """
    return await asyncio.to_thread(_call_ollama_sync, payload, timeout)


def _fetch_ollama_tags_sync() -> list:
    req = urllib.request.Request(f"{OLLAMA_URL}/api/tags")
    with urllib.request.urlopen(req, timeout=3) as res:
        data = json.loads(res.read().decode("utf-8"))
    return [m.get("name") for m in data.get("models", [])]


@app.get("/api/ollama/status")
async def ollama_status():
    try:
        models = await asyncio.to_thread(_fetch_ollama_tags_sync)
        return {
            "available": True,
            "url": OLLAMA_URL,
            "models": models,
            "default_model": "gemma3:4b" if "gemma3:4b" in models else (models[0] if models else "")
        }
    except Exception as e:
        return {
            "available": False,
            "url": OLLAMA_URL,
            "error": str(e),
            "models": []
        }

@app.post("/api/ollama/direct", response_model=OllamaDirectResponse)
async def direct_speech(req_data: OllamaDirectRequest):
    text = req_data.text.strip()
    if not text:
        raise HTTPException(status_code=400, detail="Text cannot be empty.")

    target_model = req_data.model or "gemma3:4b"

    # Only a sample is analysed. The model used to have to re-emit the entire
    # text inside enhanced_text, which made large bodies O(text length) slow.
    sample = text[:ANALYSIS_SAMPLE_CHARS]
    truncated = len(text) > ANALYSIS_SAMPLE_CHARS

    prompt = f"""You are a master Audio & Voice Acting Director.
Analyze this text and decide how it should be narrated for expressive, natural Text-to-Speech.

TEXT{" (first part of a longer text)" if truncated else ""}:
\"\"\"{sample}\"\"\"

INSTRUCTIONS:
1. Identify the emotional mood and delivery style (e.g. "Inspiring & Philosophical", "Melancholy & Whispered", "Dynamic & Urgent", "Contemplative & Warm", "Playful & Vibrant").
2. Suggest speech rate change (e.g. "-10%", "-5%", "+0%", "+10%") to match the mood.
3. Suggest speech pitch adjustment (e.g. "-2Hz", "+0Hz", "+3Hz").
4. Provide a 1-sentence director's note advising how the voice should perform it (tone, attitude, breath).

Return STRICTLY a JSON object matching this structure:
{{
  "mood": "Detected mood with emoji",
  "rate": "-5%",
  "pitch": "+0Hz",
  "director_notes": "Advice on tone and delivery style"
}}
"""

    payload = {
        "model": target_model,
        "prompt": prompt,
        "stream": False,
        "format": "json",
        "options": {"temperature": 0.3, "num_predict": 160}
    }

    enhanced = _enhance_text_deterministic(text)

    try:
        res_data = await call_ollama(payload, timeout=30)
        parsed = json.loads(res_data.get("response", "{}"))

        return OllamaDirectResponse(
            mood=_strip_emoji(parsed.get("mood")) or "Expressive & Natural",
            rate=_sanitize_rate(parsed.get("rate", "+0%")),
            pitch=_sanitize_pitch(parsed.get("pitch", "+0Hz")),
            director_notes=_strip_emoji(parsed.get("director_notes")) or "Delivered with clear emotion and balanced cadence.",
            enhanced_text=enhanced,
            model_used=target_model
        )
    except Exception as e:
        # Fallback if Ollama encounters a timeout or syntax issue
        return OllamaDirectResponse(
            mood="Natural Storyteller",
            rate="+0%",
            pitch="+0Hz",
            director_notes=f"Voice directed with standard conversational pauses (Ollama notice: {str(e)[:40]}).",
            enhanced_text=enhanced,
            model_used=target_model
        )


async def _annotate_batch(target_model: str, start_idx: int, batch: List[str]) -> Tuple[List[SentenceAnnotation], Optional[str]]:
    numbered = "\n".join(
        f"{i}. {s[:SENT_SNIPPET_CHARS]}" for i, s in enumerate(batch)
    )

    prompt = f"""You are an expert in emotional text analysis and expressive speech narration.
Analyze each sentence below and return a JSON object with per-sentence emotional annotations.

SENTENCES:
{numbered}

For EACH sentence position (0-based, as numbered above), return:
- index: (integer, matches the number shown above)
- emotion: one of [joy, sadness, anger, fear, surprise, awe, urgency, contemplative, melancholy, neutral, inspiring, playful]
- intensity: float from 0.0 (very mild) to 1.0 (very intense)
- rate_delta: TTS speed adjustment string, e.g. "-15%", "-5%", "+0%", "+10%", "+20%"
- pitch_delta: TTS pitch adjustment, e.g. "-3Hz", "+0Hz", "+2Hz"
- note: one short phrase describing how voice should deliver it (max 8 words)

Also return:
- overall_mood: a 2-4 word overall description of the full text (plain text, no emoji)

Return STRICTLY valid JSON:
{{
  "overall_mood": "...",
  "annotations": [
    {{"index": 0, "emotion": "inspiring", "intensity": 0.8, "rate_delta": "-5%", "pitch_delta": "+1Hz", "note": "Steady and warm"}}
  ]
}}
"""

    payload = {
        "model": target_model,
        "prompt": prompt,
        "stream": False,
        "format": "json",
        "options": {"temperature": 0.2, "num_predict": 100 * len(batch) + 200}
    }

    res_data = await call_ollama(payload, timeout=45)
    parsed = json.loads(res_data.get("response", "{}"))
    raw_list = parsed.get("annotations", [])
    if not isinstance(raw_list, list):
        raw_list = []

    annotations: List[SentenceAnnotation] = []
    for pos in range(len(batch)):
        # Prefer the entry whose index matches the position; fall back to order.
        raw = next(
            (r for r in raw_list if isinstance(r, dict) and _as_int(r.get("index"), -2) == pos),
            None
        )
        if raw is None and pos < len(raw_list) and isinstance(raw_list[pos], dict):
            raw = raw_list[pos]
        raw = raw or {}

        emotion = str(raw.get("emotion", "neutral")).lower().strip()
        if emotion not in VALID_EMOTIONS:
            emotion = "neutral"

        annotations.append(SentenceAnnotation(
            index=start_idx + pos,
            emotion=emotion,
            emoji="",
            intensity=_clamp(_as_float(raw.get("intensity"), 0.5), 0.0, 1.0),
            rate_delta=_sanitize_rate(raw.get("rate_delta", "+0%")),
            pitch_delta=_sanitize_pitch(raw.get("pitch_delta", "+0Hz")),
            note=_strip_emoji(raw.get("note"))[:80] or "Deliver naturally"
        ))

    return annotations, _strip_emoji(parsed.get("overall_mood"))


@app.post("/api/ollama/annotate", response_model=AnnotateResponse)
async def annotate_sentences(req_data: AnnotateRequest):
    sentences = req_data.sentences
    if not sentences:
        raise HTTPException(status_code=400, detail="No sentences provided.")

    target_model = req_data.model or "gemma3:4b"

    # Annotate in small batches so large bodies stay within the model context
    # window and don't produce truncated/invalid JSON (which silently fell back
    # to all-neutral annotations before).
    batches = [
        (start, sentences[start:start + ANNOTATE_BATCH_SIZE])
        for start in range(0, len(sentences), ANNOTATE_BATCH_SIZE)
    ]

    # Cap in-flight requests: Ollama serializes on one GPU, so flooding it
    # with one request per batch just queues them until the 45s timeout kills
    # the stragglers (they fell back to neutral annotations).
    sem = asyncio.Semaphore(ANNOTATE_CONCURRENCY)

    async def _run_batch(start: int, batch: List[str]):
        async with sem:
            return await _annotate_batch(target_model, start, batch)

    results = await asyncio.gather(
        *[_run_batch(start, batch) for start, batch in batches],
        return_exceptions=True
    )

    annotations: List[SentenceAnnotation] = []
    overall_mood: Optional[str] = None

    for (start, batch), result in zip(batches, results):
        if isinstance(result, Exception):
            annotations.extend(_neutral_annotation(start + i) for i in range(len(batch)))
            continue
        batch_annotations, batch_mood = result
        annotations.extend(batch_annotations)
        if overall_mood is None and batch_mood:
            overall_mood = batch_mood

    annotations.sort(key=lambda a: a.index)

    return AnnotateResponse(
        annotations=annotations,
        overall_mood=overall_mood or "Natural Storyteller",
        model_used=target_model
    )


# Mount current directory for static frontend files
static_dir = os.path.dirname(os.path.abspath(__file__))
app.mount("/", StaticFiles(directory=static_dir, html=True), name="static")

if __name__ == "__main__":
    import uvicorn
    print("=============================================================")
    print(" SpotiRead Studio + Ollama Director on http://localhost:8000")
    print(" Open http://localhost:8000 in your browser!")
    print("=============================================================")
    uvicorn.run("server:app", host="127.0.0.1", port=8000, reload=True)
