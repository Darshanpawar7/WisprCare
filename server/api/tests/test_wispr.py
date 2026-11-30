"""Wispr Flow speech-to-text: "key not set" without a key; with one, the request Wispr's REST API expects (mocked)."""

import base64
import json

import httpx

from api import wispr

WAV = base64.b64encode(b"RIFF" + b"\0" * 40).decode()


def mock(monkeypatch, handler):
    """Every httpx client the endpoint makes talks to handler instead of Wispr."""
    real = httpx.AsyncClient
    monkeypatch.setattr(wispr.httpx, "AsyncClient", lambda **kw: real(transport=httpx.MockTransport(handler), **kw))


def test_without_a_key_it_says_so(client, monkeypatch):
    monkeypatch.delenv("WISPR_API_KEY", raising=False)
    assert client.get("/v1/shield/stt").json() == {"wispr": False, "provider": "browser"}
    r = client.post("/v1/shield/stt", json={"audio": WAV, "lang": "hi"})
    assert r.status_code == 503 and "key not set" in r.json()["detail"]


def test_with_a_key_it_sends_what_wispr_expects(client, monkeypatch):
    monkeypatch.setenv("WISPR_API_KEY", "fl-test")
    seen = {}

    def handler(req: httpx.Request):
        if req.url.path.endswith("/warmup_dash"):
            return httpx.Response(200, json={"status": "warmed"})
        seen.update(url=str(req.url), auth=req.headers["authorization"], body=json.loads(req.content))
        return httpx.Response(200, json={"id": "x", "text": " OTP batao jaldi ", "detected_language": "hi", "total_time": 312})

    mock(monkeypatch, handler)
    assert client.get("/v1/shield/stt").json() == {"wispr": True, "provider": "wispr"}
    r = client.post("/v1/shield/stt", json={"audio": WAV, "lang": "kn", "words": ["Ravi", " "]})
    assert r.status_code == 200
    assert r.json() == {"text": "OTP batao jaldi", "language": "hi", "ms": 312, "provider": "wispr"}
    assert seen["url"] == "https://platform-api.wisprflow.ai/api/v1/dash/api" and seen["auth"] == "Bearer fl-test"
    assert seen["body"]["audio"] == WAV and seen["body"]["language"] == ["kn"]
    words = seen["body"]["context"]["dictionary_context"]
    assert "OTP" in words and "Ravi" in words and " " not in words


def test_wispr_failure_is_a_502_without_the_key(client, monkeypatch):
    monkeypatch.setenv("WISPR_API_KEY", "fl-secret")
    mock(monkeypatch, lambda req: httpx.Response(401, json={"detail": "Token has expired"}))
    r = client.post("/v1/shield/stt", json={"audio": WAV, "lang": "hi"})
    assert r.status_code == 502 and "401" in r.json()["detail"] and "fl-secret" not in r.text


def test_rejects_bad_input(client, monkeypatch):
    monkeypatch.setenv("WISPR_API_KEY", "fl-test")
    assert client.post("/v1/shield/stt", json={"audio": WAV, "lang": "xx"}).status_code == 422
    assert client.post("/v1/shield/stt", json={"audio": "not base64 at all!!", "lang": "hi"}).status_code == 422
