import { useEffect, useRef, useState } from "react";
import { api, timeAgo } from "../api";
import { Icon } from "./ui";
import ReportDialog from "./ReportDialog";

const MAX_SEC = 60;
const MIMES = ["audio/webm;codecs=opus", "audio/ogg;codecs=opus", "audio/mp4"];
const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const toB64 = (blob) => new Promise((res, rej) => {
  const r = new FileReader();
  r.onload = () => res(String(r.result).split(",")[1]);
  r.onerror = rej;
  r.readAsDataURL(blob);
});

function Composer({ placeholder, onSubmit, onCancel }) {
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [rec, setRec] = useState(false);
  const [secs, setSecs] = useState(0);
  const [voice, setVoice] = useState(null); // { blob, url, mime, duration }
  const mr = useRef(null), chunks = useRef([]), timer = useRef(null), stream = useRef(null);
  const canRecord = !!window.MediaRecorder && !!navigator.mediaDevices?.getUserMedia;

  useEffect(() => () => { clearInterval(timer.current); stream.current?.getTracks().forEach((t) => t.stop()); }, []);
  const stop = () => { if (mr.current && mr.current.state !== "inactive") mr.current.stop(); };
  const discard = () => { if (voice) URL.revokeObjectURL(voice.url); setVoice(null); };

  const start = async () => {
    setErr("");
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.current = s;
      const mime = MIMES.find((t) => MediaRecorder.isTypeSupported(t)) || "";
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
        setSecs(el); if (el >= MAX_SEC) stop();
      }, 500);
    } catch { setErr("Microphone access was blocked. Allow it in your browser to record a voice reply."); }
  };

  const go = async () => {
    if (!text.trim() && !voice) return;
    setBusy(true);
    try {
      const v = voice ? { audio: await toB64(voice.blob), audio_mime: voice.mime, duration: voice.duration } : {};
      await onSubmit(text, v);
      setText(""); discard(); setErr("");
    } catch (e) { setErr(e.message); }
    setBusy(false);
  };

  return (
    <div className="cbox">
      <textarea rows={2} placeholder={placeholder} value={text} onChange={(e) => setText(e.target.value)} />
      {rec && <div className="recbar"><span className="recdot" />Recording {fmt(secs)} / {fmt(MAX_SEC)}
        <button className="btn tonal small" onClick={stop}><Icon n="stop" /> Stop</button></div>}
      {voice && <div className="voicepre"><audio controls src={voice.url} />
        <button className="iconbtn" onClick={discard} aria-label="Discard voice note"><Icon n="delete" /></button></div>}
      {err && <p className="error" role="alert">{err}</p>}
      <div className="cactions">
        <button className="btn primary small" disabled={busy || rec} onClick={go}>Post</button>
        {canRecord && !rec && !voice && <button className="btn tonal small" onClick={start}><Icon n="mic" /> Voice reply</button>}
        {onCancel && <button className="link" onClick={onCancel}>Cancel</button>}
      </div>
    </div>
  );
}

function Node({ c, all, me, depth, actions }) {
  const [replying, setReplying] = useState(false);
  const [reporting, setReporting] = useState(false);
  const kids = all.filter((x) => x.parent_id === c.id);
  return (
    <div className="cm">
      <div className="byline"><b>{c.user.name}</b><span>{timeAgo(c.created_at)}</span></div>
      {c.text && <p>{c.text}</p>}
      {c.has_audio && <audio className="voice" controls preload="none" src={`/api/comments/${c.id}/audio`} />}
      <div className="acts">
        <button className={`act ${c.liked ? "on" : ""}`} onClick={() => actions.like(c.id)}><Icon n="thumb_up" /> {c.likes}</button>
        <button className="act" onClick={() => setReplying(!replying)}><Icon n="reply" /> Reply</button>
        {c.user.id === me.id
          ? <button className="act danger" onClick={() => actions.remove(c.id)}><Icon n="delete" /> Delete</button>
          : <button className="act danger" onClick={() => setReporting(true)}><Icon n="flag" /> Report</button>}
      </div>
      {reporting && <ReportDialog type="comment" id={c.id} onClose={() => setReporting(false)} />}
      {replying && (
        <Composer placeholder="Write a reply" onCancel={() => setReplying(false)}
          onSubmit={async (t, v) => { await actions.add(t, c.id, v); setReplying(false); }} />
      )}
      {kids.length > 0 && (
        <div className={depth < 3 ? "kids" : ""}>
          {kids.map((k) => <Node key={k.id} c={k} all={all} me={me} depth={depth + 1} actions={actions} />)}
        </div>
      )}
    </div>
  );
}

export default function Comments({ postId, me, onCount }) {
  const [list, setList] = useState(null);
  useEffect(() => { api.get(`/posts/${postId}/comments`).then(setList).catch(() => setList([])); }, [postId]);
  if (!list) return <p className="sub">Loading…</p>;

  const sync = (next) => { setList(next); onCount(next.length); };
  const actions = {
    add: async (text, parent_id = null, voice = {}) =>
      sync([...list, await api.post(`/posts/${postId}/comments`, { text, parent_id, ...voice })]),
    like: async (id) => {
      const r = await api.post(`/comments/${id}/like`);
      setList((l) => l.map((c) => (c.id === id ? { ...c, ...r } : c)));
    },
    remove: async (id) => {
      await api.del(`/comments/${id}`);
      const gone = new Set([id]);
      let grew = true;
      while (grew) { grew = false; list.forEach((c) => { if (c.parent_id && gone.has(c.parent_id) && !gone.has(c.id)) { gone.add(c.id); grew = true; } }); }
      sync(list.filter((c) => !gone.has(c.id)));
    },
  };

  return (
    <div className="comments">
      <Composer placeholder="Ask a doubt or add a thought" onSubmit={(t, v) => actions.add(t, null, v)} />
      {list.filter((c) => !c.parent_id).map((c) => <Node key={c.id} c={c} all={list} me={me} depth={0} actions={actions} />)}
      {!list.length && <p className="sub">No doubts yet. Be the first to ask.</p>}
    </div>
  );
}
