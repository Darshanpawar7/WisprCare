"use client";
// Speaking and listening: Sarvam voice when the server has a key, else the browser's Web Speech API, else the
// screen alone (scripted demo audio). The page shows which one is active.
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { langInfo, type Lang } from "./languages";
import { MESSAGES } from "./messages";
import { recordUtterance, transcribe, WISPR_CONFIDENCE, wisprReady } from "./wispr";

export type SpeechMode = "Live speech" | "Browser speech" | "Scripted demo audio";
export type Heard = { text: string; confidence: number; final: boolean };

type Rec = {
  lang: string; continuous: boolean; interimResults: boolean; maxAlternatives: number;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string; confidence: number }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null;
  start: () => void; stop: () => void; abort: () => void;
};
const recognitionCtor = (): (new () => Rec) | null => {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
};

/** english: what to say when the browser has no voice for the language (fixed lines find theirs in MESSAGES). */
export type SayOptions = { slow?: boolean; loud?: boolean; onEnd?: () => void; english?: string };

const VOICES_WAIT_MS = 1000;
/** A fixed line (a warning, a question) in English, found by its text in the language it was said in. */
const englishOf = (text: string, lang: Lang) => {
  const hit = Object.values(MESSAGES).find((m) => m[lang] && text.startsWith(m[lang]));
  return hit ? hit.en : undefined;
};

const never = () => () => {};

export function useSpeech() {
  const [sarvam, setSarvam] = useState(false);
  // false on the server and on the first client render, so the two match; then what this browser can really do
  const tts = useSyncExternalStore(never, () => "speechSynthesis" in window, () => false);
  const stt = useSyncExternalStore(never, () => !!recognitionCtor(), () => false);
  const [note, setNote] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const rec = useRef<Rec | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const audioUrl = useRef<string | null>(null);
  const voiceRequest = useRef<AbortController | null>(null);
  const turn = useRef(0); // bumped to cancel whatever is being said, including a voice still loading
  const quietUntil = useRef(0); // while we speak (and just after), what the microphone hears is ourselves

  const releaseAudio = useCallback(() => {
    const current = audio.current;
    audio.current = null;
    if (current) {
      current.pause();
      current.removeAttribute("src");
      current.load();
    }
    if (audioUrl.current) URL.revokeObjectURL(audioUrl.current);
    audioUrl.current = null;
  }, []);

  /** Stop talking now. Nothing queued after the current line will be said. */
  const hush = useCallback(() => {
    turn.current += 1;
    voiceRequest.current?.abort();
    voiceRequest.current = null;
    releaseAudio();
    window.speechSynthesis?.cancel();
    quietUntil.current = 0;
  }, [releaseAudio]);

  useEffect(() => { fetch("/api/v1/shield/voice").then((r) => (r.ok ? r.json() : null)).then((d) => setSarvam(!!d?.available)).catch(() => {}); }, []);
  // speech-to-text: Wispr Flow when the server has its key, else the browser's own recognition
  const [wispr, setWispr] = useState(false);
  const wisprRun = useRef<AbortController | null>(null);
  useEffect(() => { wisprReady().then(setWispr); }, []);

  const browserSay = useCallback(function sayIt(text: string, lang: Lang, o: SayOptions, done: () => void, waited = false) {
    if (!tts) { done(); return; }
    const info = langInfo(lang);
    const voices = speechSynthesis.getVoices();
    // Chrome fills its voice list a moment after the page opens: wait for it once, briefly, before giving up on a voice
    if (!voices.length && !waited) {
      let fired = false;
      const go = () => { if (fired) return; fired = true; sayIt(text, lang, o, done, true); };
      speechSynthesis.addEventListener("voiceschanged", go, { once: true });
      window.setTimeout(go, VOICES_WAIT_MS);
      return;
    }
    let voice = voices.find((v) => v.lang === info.bcp47) ?? voices.find((v) => v.lang.startsWith(lang));
    let line = text, bcp47 = info.bcp47;
    if (voices.length && !voice) {
      // no voice for her language (Kannada, Tamil... on most Windows browsers): say it in English rather than stay silent
      const english = o.english ?? englishOf(text, lang);
      const en = voices.find((v) => v.lang === "en-IN") ?? voices.find((v) => v.lang.startsWith("en"));
      if (!english || !en) {
        setNote(`This browser has no ${info.name} voice, so the words are on screen.`);
        const words = text.trim().split(/\s+/).filter(Boolean).length;
        window.setTimeout(done, Math.min(6000, 1200 + words * 300));
        return;
      }
      setNote(`This browser has no ${info.name} voice, so I said it in English. The ${info.name} words are on screen.`);
      voice = en; line = english; bcp47 = en.lang;
    }
    const u = new SpeechSynthesisUtterance(line);
    u.lang = bcp47;
    if (voice) u.voice = voice;
    u.rate = o.slow ? 0.7 : 0.95;
    u.volume = o.loud ? 1 : 0.85;
    u.onend = done;
    u.onerror = done; // the voice failed: carry on, the words are on screen
    speechSynthesis.speak(u);
  }, [tts]);

  const speak = useCallback(async (text: string, lang: Lang, o: SayOptions = {}) => {
    hush();
    const mine = turn.current;
    quietUntil.current = Date.now() + 2000 + text.length * 120; // at most; shortened when the voice ends
    const done = () => {
      if (mine !== turn.current) return;
      quietUntil.current = Date.now() + 700;
      o.onEnd?.();
    };
    if (sarvam) {
      const controller = new AbortController();
      voiceRequest.current = controller;
      try {
        const r = await fetch("/api/v1/shield/tts", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: text.slice(0, 300), lang }), signal: controller.signal });
        if (r.ok) {
          const blob = await r.blob();
          if (mine !== turn.current) return;
          const url = URL.createObjectURL(blob);
          let a: HTMLAudioElement;
          try { a = new Audio(url); }
          catch (error) { URL.revokeObjectURL(url); throw error; }
          a.playbackRate = o.slow ? 0.8 : 1;
          let playResolved = false;
          let released = false;
          const release = () => {
            if (released) return;
            released = true;
            if (audio.current === a) audio.current = null;
            if (audioUrl.current === url) audioUrl.current = null;
            URL.revokeObjectURL(url);
          };
          a.onended = () => { release(); done(); };
          a.onerror = () => {
            release();
            if (playResolved && mine === turn.current) {
              setNote("The Sarvam voice could not play, so the browser voice is speaking.");
              browserSay(text, lang, o, done);
            }
          };
          audio.current = a;
          audioUrl.current = url;
          try {
            await a.play();
            playResolved = true;
            return;
          } catch {
            release();
          }
        }
      } catch {} finally {
        if (voiceRequest.current === controller) voiceRequest.current = null;
      }
      if (mine !== turn.current) return;
      setNote("The Sarvam voice did not answer, so the browser voice is speaking.");
    }
    browserSay(text, lang, o, done);
  }, [sarvam, browserSay, hush]);

  const stop = useCallback(() => {
    const r = rec.current;
    rec.current = null;
    try { r?.abort(); } catch {}
    wisprRun.current?.abort();
    wisprRun.current = null;
    setListening(false);
  }, []);

  /** Listen until stop(). Chrome ends a session after a pause, so it is restarted while we still want it. */
  const browserListen = useCallback((lang: Lang, onHeard: (h: Heard) => void) => {
    const Ctor = recognitionCtor();
    if (!Ctor) { setNote("This browser cannot listen. Use the buttons or the scripted demo."); return false; }
    hush(); // pressing the microphone means: stop talking and listen
    const previous = rec.current;
    rec.current = null;
    try { previous?.abort(); } catch {}
    const r = new Ctor();
    r.lang = langInfo(lang).bcp47;
    r.continuous = true;
    r.interimResults = false;
    r.maxAlternatives = 1;
    r.onresult = (e) => {
      if (rec.current !== r || Date.now() < quietUntil.current) return;
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const alt = e.results[i][0];
        // Some browser recognizers report 0 when confidence is unavailable. Keep it low so
        // uncertain speech cannot silently become consent for a call, ride, or message.
        const confidence = Number.isFinite(alt.confidence) ? Math.max(0, Math.min(1, alt.confidence)) : 0;
        onHeard({ text: alt.transcript, confidence, final: e.results[i].isFinal });
      }
    };
    r.onerror = (e) => {
      if (rec.current !== r) return;
      if (e.error === "language-not-supported") { setNote(`Listening in ${langInfo(lang).name} is not available here, so English (India) is used.`); r.lang = "en-IN"; return; }
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        setNote("The microphone is blocked. Use the buttons instead.");
        rec.current = null;
        setListening(false);
      } else if (e.error === "audio-capture" || e.error === "network") {
        setNote(e.error === "network" ? "Speech recognition lost its connection. Use the buttons or try again." : "No microphone was found. Check it and try again.");
        rec.current = null;
        setListening(false);
      }
    };
    r.onend = () => {
      if (rec.current !== r) return;
      try { r.start(); }
      catch {
        rec.current = null;
        setListening(false);
        setNote("Listening stopped. Use the microphone button to try again.");
      }
    };
    rec.current = r;
    try { r.start(); }
    catch {
      rec.current = null;
      setListening(false);
      setNote("Could not start the microphone. Check its permission and try again.");
      return false;
    }
    setListening(true);
    return true;
  }, [hush]);

  /** With Wispr Flow: record one utterance, send it, and again, until stop(). If Wispr fails, the browser takes over. */
  const listen = useCallback((lang: Lang, onHeard: (h: Heard) => void, words: string[] = []) => {
    if (!wispr) return browserListen(lang, onHeard);
    stop();
    hush(); // pressing the microphone means: stop talking and listen
    const run = new AbortController();
    wisprRun.current = run;
    setListening(true);
    (async () => {
      while (!run.signal.aborted) {
        let audio: string | null;
        try { audio = await recordUtterance(run.signal); }
        catch { setNote("The microphone is blocked. Use the buttons instead."); break; }
        // nothing was said, or it was stopped, or what it heard was our own voice
        if (!audio || run.signal.aborted || Date.now() < quietUntil.current) continue;
        try {
          const text = (await transcribe(audio, lang, words)).trim();
          if (text && !run.signal.aborted) onHeard({ text, confidence: WISPR_CONFIDENCE, final: true });
        } catch {
          if (run.signal.aborted) break;
          setNote("Wispr Flow did not answer, so the browser is listening instead.");
          if (wisprRun.current === run) wisprRun.current = null;
          browserListen(lang, onHeard);
          return;
        }
      }
      if (wisprRun.current === run) { wisprRun.current = null; setListening(false); }
    })();
    return true;
  }, [wispr, browserListen, stop, hush]);

  // leaving the page (Next keeps it alive but hidden): stop the microphone and the voice
  useEffect(() => () => { stop(); hush(); }, [stop, hush]);

  const mode: SpeechMode = sarvam ? "Live speech" : tts || stt ? "Browser speech" : "Scripted demo audio";
  /** Who turns her speech into text, shown while the microphone is on. */
  const ears = wispr ? "Wispr Flow" : stt ? "the browser's speech recognition" : null;
  return { mode, ears, note, listening, canListen: stt || wispr, speak, listen, stop, hush };
}

/** Buzz the phone (hard-of-hearing profile and every High warning), where the browser allows it. */
export const vibrate = (pattern: number[] = [400, 120, 400, 120, 400]) => { try { navigator.vibrate?.(pattern); } catch {} };
