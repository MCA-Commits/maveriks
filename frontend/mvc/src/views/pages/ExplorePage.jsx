import { LANGS } from "../../models/constants";
import { useExploreController } from "../../controllers/useExploreController";
import { Diff, Icon, Kind, PostSkeletons } from "../components/ui";

export default function ExplorePage({ q, tag, setTag, openPost }) {
  const { diff, setDiff, lang, setLang, sort, setSort, tags, posts, more, loading, loadMore } = useExploreController({ q, tag });
  return (
    <>
      <section className="card hero">
        <span className="pillchip"><Icon n="school" /> KEC peer-reviewed solutions</span>
        <h1>Explore problems &amp; peer solutions</h1>
        <p>Optimized algorithms with time and space bounds, explained by KEC seniors and batchmates.</p>
        {q && <p className="mut">Showing results for “{q}”</p>}
      </section>
      <div className="filterbar">
        <div className="chips">
          {["", "Easy", "Medium", "Hard"].map((d) => (
            <button key={d} className={`fchip ${diff === d ? "on" : ""}`} onClick={() => setDiff(d)}>{diff === d && <Icon n="check" />}{d || "All difficulties"}</button>))}
          <span className="grow" />
          <select aria-label="Language" value={lang} onChange={(e) => setLang(e.target.value)}><option value="">All languages</option>{LANGS.map((l) => <option key={l}>{l}</option>)}</select>
          <select aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value)}><option value="top">Sort: Most upvoted</option><option value="new">Sort: Newest</option></select>
        </div>
        <div className="chips scroll">
          <button className={`fchip ${!tag ? "on" : ""}`} onClick={() => setTag("")}>{!tag && <Icon n="check" />}All topics</button>
          {tags.map((t) => <button key={t.tag} className={`fchip ${tag === t.tag ? "on" : ""}`} onClick={() => setTag(t.tag)}>{tag === t.tag && <Icon n="check" />}{t.tag} <small>{t.count}</small></button>)}
        </div>
      </div>
      <div className="grid">
        {posts.map((p) => (
          <button key={p.id} className={`card tile ${p.difficulty ? "s-" + p.difficulty : ""}`} onClick={() => openPost(p)}>
            <div className="spread"><span className="tilehead"><b>{p.number ? "#" + p.number : ""}</b> <Diff d={p.difficulty} /></span><Kind k={p.kind} /></div>
            <h3>{p.title}</h3>
            <div className="mut">{p.user.name}{p.user.department && ` · ${p.user.department}`}</div>
            <div className="cx">
              {p.time_complexity && <span className="chip mono">Time: {p.time_complexity}</span>}
              {p.space_complexity && <span className="chip mono">Space: {p.space_complexity}</span>}
              {p.language && <span className="chip mono">{p.language}</span>}
            </div>
            <p className="excerpt">{p.explanation.slice(0, 120)}{p.explanation.length > 120 ? "…" : ""}</p>
            <div className="spread mut tilefoot"><span><Icon n="thumb_up" /> {p.upvotes} &nbsp; <Icon n="chat_bubble" /> {p.comment_count}</span><span className="blue">View <Icon n="arrow_forward" /></span></div>
          </button>
        ))}
      </div>
      {loading && !posts.length && <PostSkeletons grid count={6} />}
      {!loading && !posts.length && <p className="empty">No solutions match these filters.</p>}
      {more && <button className="btn tonal wide" disabled={loading} onClick={loadMore}>Load more</button>}
    </>
  );
}
