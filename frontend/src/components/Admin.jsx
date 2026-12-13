import { useEffect, useState } from "react";
import { api, timeAgo } from "../api";
import { Icon } from "./ui";

export default function Admin() {
  const [rows, setRows] = useState(null);
  const load = () => api.get("/admin/reports").then(setRows).catch(() => setRows([]));
  useEffect(() => { load(); }, []);
  const act = async (id, action) => {
    if (action === "remove" && !confirm("Remove this content permanently?")) return;
    await api.post(`/admin/reports/${id}/resolve`, { action }); load();
  };
  return (
    <>
      <section className="card hero">
        <span className="pillchip"><Icon n="shield" /> Moderation</span>
        <h1>Reported content</h1>
        <p>Review reports from students. Removing content deletes it for everyone.</p>
      </section>
      {!rows && <p className="mut">Loading…</p>}
      {rows?.map((r) => (
        <section className="card" key={r.id}>
          <div className="spread">
            <div className="chips"><span className="chip k-question">{r.target_type}</span><span className="chip d-Hard">{r.reason}</span>
              <span className="mut">by {r.reporter} · {timeAgo(r.created_at)}</span></div>
          </div>
          {r.preview === null ? <p className="mut">This content has already been removed.</p> : (<>
            <p className="mut">Posted by {r.author}</p>
            {r.title && <h3>{r.title}</h3>}
            <p className="prose">{r.preview}</p>
          </>)}
          {r.note && <p className="mut">Reporter note: {r.note}</p>}
          <div className="row end">
            <button className="btn tonal" onClick={() => act(r.id, "dismiss")}>Dismiss</button>
            <button className="btn danger" onClick={() => act(r.id, "remove")}><Icon n="delete" /> Remove content</button>
          </div>
        </section>
      ))}
      {rows && !rows.length && <p className="empty">No open reports. All clear.</p>}
    </>
  );
}
