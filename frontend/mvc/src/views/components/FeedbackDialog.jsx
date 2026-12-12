import { FEEDBACK_CATEGORIES } from "../../models/feedbackModel";
import { useFeedbackController } from "../../controllers/useFeedbackController";
import { Icon } from "./ui";

export default function FeedbackDialog({ me, view, onClose }) {
  const { cat, setCat, msg, setMsg, state, err, send, configured } = useFeedbackController({ me, view });
  return (
    <div className="modal over" onClick={onClose}>
      <div className="dialog card" role="dialog" aria-modal="true" aria-label="Send feedback" onClick={(e) => e.stopPropagation()}>
        {state === "done" ? (<>
          <h3><span><Icon n="check_circle" /> Thank you</span></h3>
          <p>Your feedback was sent. We read every message.</p>
          <button className="btn primary" onClick={onClose}>Close</button>
        </>) : (<>
          <h3><span><Icon n="feedback" /> Send feedback</span></h3>
          {!configured && <p className="error">Feedback isn't set up yet. Add VITE_WEB3FORMS_ACCESS_KEY to frontend/.env.</p>}
          <div className="chips">{FEEDBACK_CATEGORIES.map((c) => (
            <button key={c} className={`fchip ${cat === c ? "on" : ""}`} onClick={() => setCat(c)}>{cat === c && <Icon n="check" />}{c}</button>))}</div>
          <textarea maxLength={2000} placeholder="What could be better? Ideas, problems, anything." value={msg} onChange={(e) => setMsg(e.target.value)} />
          <p className="mut">Sent with your name and {me.email} so we can reply.</p>
          {err && <p className="error" role="alert">{err}</p>}
          <div className="row end">
            <button className="btn" onClick={onClose}>Cancel</button>
            <button className="btn primary" disabled={state === "busy" || !configured} onClick={send}><Icon n="send" /> {state === "busy" ? "Sending…" : "Send"}</button>
          </div>
        </>)}
      </div>
    </div>
  );
}
