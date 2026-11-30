"""Wispr Flow speech-to-text for the elder's microphone on the Call Shield web screens.

GET  /v1/shield/stt                    -> {"wispr": bool, "provider": "wispr" | "browser"}
POST /v1/shield/stt {audio, lang, words} -> {"text", "language", "ms", "provider": "wispr"}

audio is one utterance as base64 16 kHz mono 16-bit WAV, the format Wispr's REST API takes. The key stays here on the
server. Without WISPR_API_KEY the POST answers 503 "key not set" and the page listens with the browser's own speech
recognition instead.

Wispr's API (https://api-docs.wisprflow.ai): POST {base}/api with "Authorization: Bearer <key>" and
{"audio", "language": [ISO 639-1], "context": {...}}; the answer has "text", "detected_language" and "total_time" (ms).
Its docs name no Indian languages yet, so until we have a key this is tested against a mocked API only.
"""

import asyncio
import base64
import binascii
import logging
import os

import httpx
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

log = logging.getLogger("api.wispr")
router = APIRouter(prefix="/v1/shield", tags=["call shield"])

BASE = os.environ.get("WISPR_API_URL", "https://platform-api.wisprflow.ai/api/v1/dash")
LANGS = ("hi", "bn", "ta", "te", "kn", "ml", "mr", "gu", "pa", "or", "en")
TIMEOUT_S = 15
WARM_TIMEOUT_S = 5
MAX_AUDIO_B64 = 25 * 1024 * 1024 * 4 // 3  # Wispr takes at most 25 MB of audio; base64 is 4/3 of that
# Wispr's dictionary_context: words it should spell right. What scammers ask for, and the assistant's own name.
WORDS = ["OTP", "UPI", "PIN", "KYC", "CVV", "Aadhaar", "CBI", "RBI", "digital arrest", "WisprCare"]
WARMING: set[asyncio.Task] = set()


def key() -> str:
    return os.environ.get("WISPR_API_KEY", "").strip()


def headers() -> dict:
    return {"Authorization": f"Bearer {key()}"}


class Clip(BaseModel):
    audio: str = Field(min_length=16, max_length=MAX_AUDIO_B64)
    lang: str = "hi"
    words: list[str] = Field(default_factory=list, max_length=20)  # e.g. her children's names


async def warm():
    """Wispr suggests a warm-up call before the first transcription, to cut its latency."""
    try:
        async with httpx.AsyncClient(timeout=WARM_TIMEOUT_S) as c:
            await c.get(f"{BASE}/warmup_dash", headers=headers())
    except httpx.HTTPError as e:
        log.info("wispr warm-up failed (%s)", type(e).__name__)


@router.get("/stt")
async def stt_status():
    on = bool(key())
    if on:  # the page asks this when it opens, shortly before the elder speaks
        t = asyncio.create_task(warm())
        WARMING.add(t)
        t.add_done_callback(WARMING.discard)
    return {"wispr": on, "provider": "wispr" if on else "browser"}


@router.post("/stt")
async def transcribe(clip: Clip):
    if clip.lang not in LANGS:
        raise HTTPException(422, f"unknown language {clip.lang!r}")
    if not key():
        raise HTTPException(503, "key not set: add WISPR_API_KEY to .env for Wispr Flow speech-to-text")
    try:
        base64.b64decode(clip.audio, validate=True)
    except (binascii.Error, ValueError):
        raise HTTPException(422, "audio must be base64 WAV")
    names = [w.strip()[:40] for w in clip.words if w.strip()]
    body = {
        "audio": clip.audio,
        "language": [clip.lang],
        "context": {"app": {"name": "WisprCare", "type": "other"}, "dictionary_context": WORDS + names},
    }
    try:
        async with httpx.AsyncClient(timeout=TIMEOUT_S) as c:
            r = await c.post(f"{BASE}/api", json=body, headers=headers())
    except httpx.HTTPError as e:
        log.warning("wispr unreachable (%s)", type(e).__name__)
        raise HTTPException(502, "Wispr Flow did not answer")
    if r.status_code != 200:
        log.warning("wispr answered %s", r.status_code)  # never the key or the audio
        raise HTTPException(502, f"Wispr Flow answered {r.status_code}")
    d = r.json()
    text = str(d.get("text") or "").strip()
    return {"text": text, "language": d.get("detected_language"), "ms": d.get("total_time"), "provider": "wispr"}
