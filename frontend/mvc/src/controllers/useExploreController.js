import { useEffect, useState } from "react";
import { statsModel } from "../models/statsModel";
import { usePostList } from "./useFeedController";

export function useExploreController({ q, tag }) {
  const [diff, setDiff] = useState("");
  const [lang, setLang] = useState("");
  const [sort, setSort] = useState("top");
  const [tags, setTags] = useState([]);

  useEffect(() => { statsModel.tags().then(setTags).catch(() => {}); }, []);

  const params = { q, difficulty: diff, language: lang, tag, sort, kind: "solution" };
  const list = usePostList(params, 12, [q, diff, lang, tag, sort], 250);

  return { diff, setDiff, lang, setLang, sort, setSort, tags, ...list };
}
