import { useEffect, useRef, useState } from "react";
import { MAX_VOICE_SECONDS, blobToBase64, canRecord, pickMime } from "../models/voiceModel";

export function useComposerController(onSubmit) {
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [rec, setRec] = useState(false);
  const [secs, setSecs] = useState(0);
  const [voice, setVoice] = useState(null); // { blob, url, mime, duration }
  const mr = useRef(null), chunks = useRef([]), timer = useRef(null), stream = useRef(null);

  useEffect(() => () => { clearInterval(timer.current); stream.current?.getTracks().forEach((t) => t.stop()); }, []);
  const stop = () => { if (mr.current && mr.current.state !== "inactive") mr.current.stop(); };
  const discard = () => { if (voice) URL.revokeObjectURL(voice.url); setVoice(null); };

  const start = async () => {
    setErr("");
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.current = s;
      const mime = pickMime();
      const m = new MediaRecorder(s, { ...(mime ? { mimeType: mime } : {}), audioBitsPerSecond: 32000 });
      chunks.current = [];
      m.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
      const t0 = Date.now();
      m.onstop = () => {
        clearInterval(timer.current);
        s.getTracks().forEach((t) => t.stop());
        const type = (m.mimeType || mime || "audio/webm").split(";")[0];
        const blob = new Blob(chunks.current, { type });
        setVoice({ blob, url: URL.createObjectURL(blob), mime: type, duration: Math.max(1, Math.round((Date.now() - t0) / 1000)) });
        setRec(false);
      };
      mr.current = m; m.start(); setRec(true); setSecs(0);
      timer.current = setInterval(() => {
        const el = Math.floor((Date.now() - t0) / 1000);
        setSecs(el); if (el >= MAX_VOICE_SECONDS) stop();
      }, 500);
    } catch { setErr("Microphone access was blocked. Allow it in your browser to record a voice reply."); }
  };

  const submit = async () => {
    if (!text.trim() && !voice) return;
    setBusy(true);
    try {
      const v = voice ? { audio: await blobToBase64(voice.blob), audio_mime: voice.mime, duration: voice.duration } : {};
      await onSubmit(text, v);
      setText(""); discard(); setErr("");
    } catch (e) { setErr(e.message); }
    setBusy(false);
  };

  return { text, setText, err, busy, rec, secs, voice, start, stop, discard, submit, canRecord: canRecord() };
}
