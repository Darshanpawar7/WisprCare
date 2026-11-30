"""Call Shield (web prototype): spoken warnings in a Sarvam (or ElevenLabs) voice when a key is set.

GET  /v1/shield/voice          -> {"available": bool}
POST /v1/shield/tts {text,lang} -> a 16 kHz WAV; 503 "key not set" without a voice key (the page then uses the browser's voice)
"""

import io
import logging
import wave

from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import Response
from pydantic import BaseModel, Field

log = logging.getLogger("api.shield")
router = APIRouter(prefix="/v1/shield", tags=["call shield"])
LANGS = ("hi", "bn", "ta", "te", "kn", "ml", "mr", "gu", "pa", "or", "en")


class Say(BaseModel):
    text: str = Field(min_length=1, max_length=300)
    lang: str = "hi"


def has_voice(request: Request) -> bool:
    return bool(request.app.state.v.real.get("tts"))


def wav(pcm: bytes, rate: int = 16000) -> bytes:
    buf = io.BytesIO()
    with wave.open(buf, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(rate)
        w.writeframes(pcm)
    return buf.getvalue()


@router.get("/voice")
def voice(request: Request):
    return {"available": has_voice(request)}


@router.post("/tts")
async def tts(say: Say, request: Request):
    if say.lang not in LANGS:
        raise HTTPException(422, f"unknown language {say.lang!r}")
    if not has_voice(request):
        raise HTTPException(503, "key not set: add SARVAM_API_KEY to .env for the Sarvam voice")

    async def chunks():
        yield say.text

    try:
        code = "od-IN" if say.lang == "or" else f"{say.lang}-IN"  # Sarvam writes Odia as od-IN
        pcm = b"".join([c async for c in request.app.state.v.tts.stream(chunks(), code, "son")])
    except Exception:
        log.exception("shield tts failed")
        raise HTTPException(502, "the voice service did not answer")
    if not pcm:
        raise HTTPException(502, "the voice service returned no audio")
    return Response(wav(pcm), media_type="audio/wav")
