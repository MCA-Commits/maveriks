import { Icon } from "./ui";

const COMMUNITY = [["home", "Home", "home"], ["explore", "Explore", "explore"], ["discussions", "Discussions", "forum"], ["bookmarks", "Bookmarks", "bookmark"]];
const PROGRESS = [["streak", "My streak", "local_fire_department"]];

export default function Sidebar({ view, go, admin, onFeedback }) {
  const item = ([id, label, icon]) => (
    <button key={id} className={`nav ${view === id ? "on" : ""}`} onClick={() => go(id)} aria-label={label}>
      <Icon n={icon} /><span>{label}</span>
    </button>
  );
  return (
    <aside>
      <div className="logo"><span className="logomark"><Icon n="code" /></span><div>KEC LeetBlog<small>Kongu Engineering College</small></div></div>
      <p className="grp">Community</p>{COMMUNITY.slice(0, 2).map(item)}
      <button className="nav nav-create" onClick={() => go("create", { kind: "solution" })} aria-label="Create post"><Icon n="add" /><span>Create</span></button>
      {COMMUNITY.slice(2).map(item)}
      <p className="grp">Your progress</p>{PROGRESS.map(item)}{admin && item(["admin", "Moderation", "shield"])}
      <p className="grp">Help</p>
      <button className="nav help" onClick={onFeedback}><Icon n="feedback" /><span>Send feedback</span></button>
      <p className="foot">Built for KEC coders · v2.0</p>
    </aside>
  );
}
