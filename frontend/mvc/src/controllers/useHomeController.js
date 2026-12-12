import { useEffect, useState } from "react";
import { usePostList } from "./useFeedController";

export const HOME_TABS = [["new", "Latest"], ["top", "Popular"], ["unanswered", "Unanswered"]];
export const HOME_KINDS = [["", "All posts"], ["solution", "Solutions"], ["question", "Questions"], ["discussion", "Discussions"]];

export function useHomeController(title) {
  const [sort, setSort] = useState("new");
  const [kind, setKind] = useState("");

  useEffect(() => { setKind(""); }, [title]);

  const params = {
    sort,
    kind: title === "discussions" ? (kind || "question,discussion") : kind,
    bookmarked: title === "bookmarks",
  };
  const list = usePostList(params, 15, [sort, kind, title]);
  const kinds = title === "discussions" ? HOME_KINDS.filter(([k]) => k !== "solution") : HOME_KINDS;

  return { sort, setSort, kind, setKind, kinds, ...list };
}
