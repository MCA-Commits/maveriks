import { useState } from "react";
import { Icon } from "./ui";

const KEY = import.meta.env.VITE_WEB3FORMS_ACCESS_KEY;
const CATS = ["Suggestion", "Bug", "Other"];

export default function Feedback({ me, view, onClose }) {
  const [cat, setCat] = useState("Suggestion");
  const [msg, setMsg] = useState("");
  const [state, setState] = useState("form");
  const [err, setErr] = useState("");

  const send = async () => {
    if (msg.trim().length < 10) return setErr("Please write at least 10 characters.");
    setState("busy"); setErr("");
    try {
      const res = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          access_key: KEY, subject: `KEC LeetBlog feedback: ${cat}`, from_name: me.name, email: me.email,
          category: cat, message: msg.trim(), page: view, botcheck: "",
        }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.message || "Could not send feedback.");
      setState("done");
    } catch (e) { setErr(e.message || "Could not send feedback. Try again."); setState("form"); }
  };

  return (
    <div className="modal over" onClick={onClose}>
      <div className="dialog card" role="dialog" aria-modal="true" aria-label="Send feedback" onClick={(e) => e.stopPropagation()}>
        {state === "done" ? (<>
          <h3><span><Icon n="check_circle" /> Thank you</span></h3>
          <p>Your feedback was sent. We read every message.</p>
          <button className="btn primary" onClick={onClose}>Close</button>
        </>) : (<>
          <h3><span><Icon n="feedback" /> Send feedback</span></h3>
          {!KEY && <p className="error">Feedback isn't set up yet. Add VITE_WEB3FORMS_ACCESS_KEY to frontend/.env.</p>}
          <div className="chips">{CATS.map((c) => (
            <button key={c} className={`fchip ${cat === c ? "on" : ""}`} onClick={() => setCat(c)}>{cat === c && <Icon n="check" />}{c}</button>))}</div>
          <textarea maxLength={2000} placeholder="What could be better? Ideas, problems, anything." value={msg} onChange={(e) => setMsg(e.target.value)} />
          <p className="mut">Sent with your name and {me.email} so we can reply.</p>
          {err && <p className="error" role="alert">{err}</p>}
          <div className="row end">
            <button className="btn" onClick={onClose}>Cancel</button>
            <button className="btn primary" disabled={state === "busy" || !KEY} onClick={send}><Icon n="send" /> {state === "busy" ? "Sending…" : "Send"}</button>
          </div>
        </>)}
      </div>
    </div>
  );
}
