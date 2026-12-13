import { REPORT_REASONS } from "../../models/constants";
import { useReportController } from "../../controllers/useReportController";
import { Icon } from "./ui";

export default function ReportDialog({ type, id, onClose }) {
  const { reason, setReason, note, setNote, state, err, submit } = useReportController(type, id);
  return (
    <div className="modal over" onClick={onClose}>
      <div className="dialog card" role="dialog" aria-modal="true" aria-label="Report" onClick={(e) => e.stopPropagation()}>
        {state === "done" ? (<>
          <h3><span><Icon n="check_circle" /> Report sent</span></h3>
          <p>Thanks for helping keep KEC LeetBlog respectful. A moderator will review it.</p>
          <button className="btn primary" onClick={onClose}>Done</button>
        </>) : (<>
          <h3><span><Icon n="flag" /> Report this {type}</span></h3>
          <div className="reasons">{REPORT_REASONS.map(([v, l]) => (
            <label key={v} className={`reason ${reason === v ? "on" : ""}`}>
              <input type="radio" name="reason" checked={reason === v} onChange={() => setReason(v)} />{l}</label>))}</div>
          <textarea maxLength={300} placeholder="Add details (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
          {err && <p className="error" role="alert">{err}</p>}
          <div className="row end">
            <button className="btn" onClick={onClose}>Cancel</button>
            <button className="btn primary" disabled={state === "busy"} onClick={submit}>Submit report</button>
          </div>
        </>)}
      </div>
    </div>
  );
}
