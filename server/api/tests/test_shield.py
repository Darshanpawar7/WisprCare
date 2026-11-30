"""Call Shield voice endpoint: says "key not set" without a voice key, returns a WAV with one."""

import io
import wave

from api.app import app


def test_without_a_key_it_says_so(client):
    assert client.get("/v1/shield/voice").json() == {"available": False}
    r = client.post("/v1/shield/tts", json={"text": "नमस्ते", "lang": "hi"})
    assert r.status_code == 503 and "key not set" in r.json()["detail"]


def test_with_a_voice_it_returns_wav(client, monkeypatch):
    monkeypatch.setitem(app.state.v.real, "tts", True)
    r = client.post("/v1/shield/tts", json={"text": "Banks never ask for an OTP.", "lang": "en"})
    assert r.status_code == 200 and r.headers["content-type"] == "audio/wav"
    with wave.open(io.BytesIO(r.content)) as w:
        assert w.getframerate() == 16000 and w.getnframes() > 0


def test_rejects_unknown_language(client):
    assert client.post("/v1/shield/tts", json={"text": "hi", "lang": "xx"}).status_code == 422
