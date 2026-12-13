import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api, LANGS, qs } from "../api";
import { Diff, Icon, Kind, PostSkeletons } from "./ui";

const PAGE = 12;
const DIFFS = ["", "Easy", "Medium", "Hard"];
const SORTS = [
  { v: "top", l: "Most upvoted" },
  { v: "new", l: "Newest" },
];
const EXCERPT = 140;

const excerpt = (s = "") => {
  const t = s.replace(/\s+/g, " ").trim();
  return t.length > EXCERPT ? t.slice(0, EXCERPT).replace(/\s+\S*$/, "") + "…" : t;
};

export default function Explore({ q, tag, setTag, openPost }) {
  const [diff, setDiff] = useState("");
  const [lang, setLang] = useState("");
  const [sort, setSort] = useState("top");
  const [tags, setTags] = useState([]);
  const [tagFilter, setTagFilter] = useState("");
  const [showAllTags, setShowAllTags] = useState(false);
  const [posts, setPosts] = useState([]);
  const [more, setMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const reqId = useRef(0);

  useEffect(() => { api.get("/stats/tags").then(setTags).catch(() => {}); }, []);

  // Ignore responses from outdated requests so fast filter changes never show stale results.
  const load = useCallback(async (skip = 0) => {
    const id = ++reqId.current;
    setLoading(true);
    setError("");
    try {
      const r = await api.get("/posts" + qs({ q, difficulty: diff, language: lang, tag, sort, kind: "solution", limit: PAGE, skip }));
      if (id !== reqId.current) return;
      setPosts((p) => (skip ? [...p, ...r] : r));
      setMore(r.length === PAGE);
    } catch (e) {
      if (id !== reqId.current) return;
      setError(e?.message || "Could not load solutions.");
      if (!skip) { setPosts([]); setMore(false); }
    }
    if (id === reqId.current) setLoading(false);
  }, [q, diff, lang, tag, sort]);

  useEffect(() => {
    const t = setTimeout(() => load(0), 250);
    return () => clearTimeout(t);
  }, [load]);

  const activeCount = [diff, lang, tag].filter(Boolean).length + (sort !== "top" ? 1 : 0);
  const reset = () => { setDiff(""); setLang(""); setSort("top"); setTag(""); setTagFilter(""); };

  const visibleTags = useMemo(() => {
    const needle = tagFilter.trim().toLowerCase();
    let list = needle ? tags.filter((t) => t.tag.toLowerCase().includes(needle)) : tags;
    if (!needle && !showAllTags) {
      const top = list.slice(0, 12);
      if (tag && !top.some((t) => t.tag === tag)) {
        const sel = list.find((t) => t.tag === tag);
        if (sel) top.push(sel);
      }
      list = top;
    }
    return list;
  }, [tags, tagFilter, showAllTags, tag]);

  const onTileKey = (e, p) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openPost(p); } };

  return (
    <>
      <section className="card hero">
        <span className="pillchip"><Icon n="school" /> KEC peer-reviewed solutions</span>
        <h1>Explore problems &amp; peer solutions</h1>
        <p>Optimized algorithms with time and space bounds, explained by KEC seniors and batchmates.</p>
        {q && (
          <p className="mut">
            Showing results for “{q}”{!loading && ` · ${posts.length}${more ? "+" : ""} found`}
          </p>
        )}
      </section>

      <div className="filterbar" role="search" aria-label="Filter solutions">
        <div className="chips">
          {DIFFS.map((d) => (
            <button key={d} aria-pressed={diff === d} className={`fchip ${diff === d ? "on" : ""}`} onClick={() => setDiff(d)}>
              {diff === d && <Icon n="check" />}{d || "All difficulties"}
            </button>
          ))}
          <span className="grow" />
          <select aria-label="Language" value={lang} onChange={(e) => setLang(e.target.value)}>
            <option value="">All languages</option>
            {LANGS.map((l) => <option key={l}>{l}</option>)}
          </select>
          <select aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value)}>
            {SORTS.map((s) => <option key={s.v} value={s.v}>Sort: {s.l}</option>)}
          </select>
          {activeCount > 0 && (
            <button className="fchip" onClick={reset} aria-label="Clear all filters">
              <Icon n="restart_alt" /> Clear ({activeCount})
            </button>
          )}
        </div>

        <div className={`chips ${showAllTags ? "" : "scroll"}`} style={showAllTags ? { flexWrap: "wrap" } : undefined}>
          <button aria-pressed={!tag} className={`fchip ${!tag ? "on" : ""}`} onClick={() => setTag("")}>{!tag && <Icon n="check" />}All topics</button>
          {visibleTags.map((t) => (
            <button key={t.tag} aria-pressed={tag === t.tag} className={`fchip ${tag === t.tag ? "on" : ""}`} onClick={() => setTag(tag === t.tag ? "" : t.tag)}>
              {tag === t.tag && <Icon n="check" />}{t.tag} <small>{t.count}</small>
            </button>
          ))}
          {tags.length > 12 && !tagFilter && (
            <button className="fchip" onClick={() => setShowAllTags((v) => !v)}>
              {showAllTags ? "Show fewer" : `+${tags.length - 12} more`}
            </button>
          )}
          {tags.length > 12 && (
            <input
              aria-label="Find a topic" placeholder="Find a topic" value={tagFilter}
              onChange={(e) => setTagFilter(e.target.value)} style={{ minWidth: 120, maxWidth: 160 }}
            />
          )}
          {tagFilter && !visibleTags.length && <span className="mut">No topic matches “{tagFilter}”.</span>}
        </div>
      </div>

      <div className="grid" aria-busy={loading}>
        {posts.map((p) => (
          <div
            key={p.id} role="button" tabIndex={0}
            className={`card tile ${p.difficulty ? "s-" + p.difficulty : ""}`}
            style={{ cursor: "pointer", textAlign: "left" }}
            onClick={() => openPost(p)} onKeyDown={(e) => onTileKey(e, p)}
            aria-label={`Open ${p.title}`}
          >
            <div className="spread">
              <span className="tilehead"><b>{p.number ? "#" + p.number : ""}</b> <Diff d={p.difficulty} /></span>
              <Kind k={p.kind} />
            </div>
            <h3>{p.title}</h3>
            <div className="mut">{p.user.name}{p.user.department && ` · ${p.user.department}`}</div>
            <div className="cx">
              {p.time_complexity && <span className="chip mono">Time: {p.time_complexity}</span>}
              {p.space_complexity && <span className="chip mono">Space: {p.space_complexity}</span>}
              {p.language && <span className="chip mono">{p.language}</span>}
            </div>
            {!!(p.tags && p.tags.length) && (
              <div className="cx">
                {p.tags.slice(0, 3).map((t) => (
                  <button
                    key={t} className="chip" style={{ cursor: "pointer" }}
                    onClick={(e) => { e.stopPropagation(); setTag(t); }}
                    onKeyDown={(e) => e.stopPropagation()}
                    aria-label={`Filter by ${t}`}
                  >#{t}</button>
                ))}
                {p.tags.length > 3 && <span className="chip">+{p.tags.length - 3}</span>}
              </div>
            )}
            <p className="excerpt">{excerpt(p.explanation)}</p>
            <div className="spread mut tilefoot">
              <span><Icon n="thumb_up" /> {p.upvotes} &nbsp; <Icon n="chat_bubble" /> {p.comment_count}</span>
              <span className="blue">View <Icon n="arrow_forward" /></span>
            </div>
          </div>
        ))}
      </div>

      {loading && !posts.length && <PostSkeletons grid count={6} />}

      {error && (
        <div className="card" role="alert">
          <p className="error">{error}</p>
          <button className="btn tonal" onClick={() => load(posts.length)}><Icon n="refresh" /> Try again</button>
        </div>
      )}

      {!loading && !error && !posts.length && (
        <div className="empty">
          <p>No solutions match these filters.</p>
          {(activeCount > 0 || q) && <button className="btn tonal" onClick={reset}><Icon n="restart_alt" /> Clear filters</button>}
        </div>
      )}

      {more && (
        <button className="btn tonal wide" disabled={loading} onClick={() => load(posts.length)}>
          {loading ? "Loading…" : "Load more"}
        </button>
      )}
      {!more && !loading && posts.length >= PAGE && <p className="mut" style={{ textAlign: "center" }}>You’ve reached the end.</p>}
    </>
  );
}
