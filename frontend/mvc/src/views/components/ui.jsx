export const Icon = ({ n }) => <span className="ms" aria-hidden="true">{n}</span>;
export const Av = ({ u, size = 36 }) => (
  <span className="av" style={{ width: size, height: size, fontSize: size * 0.42 }}>{(u?.name || "?").slice(0, 1).toUpperCase()}</span>
);
export const Diff = ({ d }) => (d ? <span className={`chip d-${d}`}>{d}</span> : null);
export const Kind = ({ k }) => <span className={`chip k-${k}`}>{k}</span>;
export const Tags = ({ tags, onTag }) => (
  <div className="tags">{tags.map((t) => <button key={t} className="tagbtn" onClick={() => onTag?.(t)}>#{t}</button>)}</div>
);
