import { Av, Icon } from "./ui";

export default function TopBar({ me, q, onSearch, searchRef, onCreate, onLogout }) {
  return (
    <header className="top">
      <label className="search"><Icon n="search" />
        <input ref={searchRef} placeholder="Search problems, solutions, tags…" aria-label="Search"
          value={q} onChange={(e) => onSearch(e.target.value)} />
        <kbd>Ctrl K</kbd></label>
      <button className="btn primary" onClick={onCreate}><Icon n="edit" /> Create post</button>
      <div className="me"><Av u={me} /><div><b>{me.name}</b><small>{me.handle}</small></div>
        <button className="iconbtn" title="Sign out" aria-label="Sign out" onClick={onLogout}><Icon n="logout" /></button></div>
    </header>
  );
}
