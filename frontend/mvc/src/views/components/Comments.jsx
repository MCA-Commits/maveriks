import { useState } from "react";
import { timeAgo } from "../../models/dateUtils";
import { commentModel } from "../../models/commentModel";
import { MAX_VOICE_SECONDS, formatClock } from "../../models/voiceModel";
import { useCommentsController } from "../../controllers/useCommentsController";
import { useComposerController } from "../../controllers/useComposerController";
import { Icon } from "./ui";
import ReportDialog from "./ReportDialog";

function Composer({ placeholder, onSubmit, onCancel }) {
  const c = useComposerController(onSubmit);
  return (
    <div className="cbox">
      <textarea rows={2} placeholder={placeholder} value={c.text} onChange={(e) => c.setText(e.target.value)} />
      {c.rec && <div className="recbar"><span className="recdot" />Recording {formatClock(c.secs)} / {formatClock(MAX_VOICE_SECONDS)}
        <button className="btn tonal small" onClick={c.stop}><Icon n="stop" /> Stop</button></div>}
      {c.voice && <div className="voicepre"><audio controls src={c.voice.url} />
        <button className="iconbtn" onClick={c.discard} aria-label="Discard voice note"><Icon n="delete" /></button></div>}
      {c.err && <p className="error" role="alert">{c.err}</p>}
      <div className="cactions">
        <button className="btn primary small" disabled={c.busy || c.rec} onClick={c.submit}>Post</button>
        {c.canRecord && !c.rec && !c.voice && <button className="btn tonal small" onClick={c.start}><Icon n="mic" /> Voice reply</button>}
        {onCancel && <button className="link" onClick={onCancel}>Cancel</button>}
      </div>
    </div>
  );
}

function CommentNode({ c, all, me, depth, actions }) {
  const [replying, setReplying] = useState(false);
  const [reporting, setReporting] = useState(false);
  const kids = all.filter((x) => x.parent_id === c.id);
  return (
    <div className="cm">
      <div className="byline"><b>{c.user.name}</b><span>{timeAgo(c.created_at)}</span></div>
      {c.text && <p>{c.text}</p>}
      {c.has_audio && <audio className="voice" controls preload="none" src={commentModel.audioUrl(c.id)} />}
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
          {kids.map((k) => <CommentNode key={k.id} c={k} all={all} me={me} depth={depth + 1} actions={actions} />)}
        </div>
      )}
    </div>
  );
}

export default function Comments({ postId, me, onCount }) {
  const { list, roots, actions } = useCommentsController(postId, onCount);
  if (!list) return <p className="sub">Loading…</p>;
  return (
    <div className="comments">
      <Composer placeholder="Ask a doubt or add a thought" onSubmit={(t, v) => actions.add(t, null, v)} />
      {roots.map((c) => <CommentNode key={c.id} c={c} all={list} me={me} depth={0} actions={actions} />)}
      {!list.length && <p className="sub">No doubts yet. Be the first to ask.</p>}
    </div>
  );
}
