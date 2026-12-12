export const LANGS = ["Python 3", "Java", "C++", "C", "JavaScript", "TypeScript", "Go", "Rust", "Kotlin", "C#"];
export const TAGS = ["Arrays", "Two Pointers", "Sorting", "Hashing", "Binary Search", "Dynamic Programming", "Graphs", "Trees", "Sliding Window", "Stack", "Linked List", "Strings", "Greedy", "Backtracking"];
export const DEPTS = ["CSE", "IT", "AI&DS", "ECE", "EEE", "MECH", "CIVIL", "MCA", "Other"];

const EXT = { python: "py", java: "java", "c++": "cpp", c: "c", javascript: "js", typescript: "ts", go: "go", rust: "rs", kotlin: "kt", "c#": "cs" };
export const ext = (l) => EXT[(l || "").split(" ")[0].toLowerCase()] || "txt";

export const REPORT_REASONS = [
  ["spam", "Spam or self-promotion"], ["harassment", "Harassment or abuse"], ["inappropriate", "Inappropriate content"],
  ["plagiarism", "Copied solution (plagiarism)"], ["other", "Something else"],
];
export const POST_KINDS = ["solution", "question", "discussion"];
export const BADGE_DESC = {
  7: "Publish daily for 7 straight calendar days.",
  30: "Publish without a break for 30 consecutive days.",
  50: "Reach 50 consecutive active days.",
  100: "Reach triple digits: 100 days straight.",
  200: "Unbroken publishing rhythm for 200 days.",
  365: "A full year without dropping the flame.",
};
