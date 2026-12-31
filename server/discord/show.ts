// how someone did one game, drawn the way the site shows it. The list comes from a player's browser, so every part of it is cleaned
import { DAYS, ITEMS, MATS } from "./days.ts";
type Safe = (s: unknown) => string;

// Rebuild: squares of the bot's own emoji
const rebuild = (list: unknown[], day: number, won: boolean, emoji: Record<string, string>) => {
  if (!DAYS[day - 1]) return null;
  const [w, code] = DAYS[day - 1], all = list.filter(Array.isArray).slice(0, 6).map((g) => (g as unknown[]).map((c) => typeof c === "string" ? c : ""));
  let ans = [...code].map((c) => c === "." ? "" : MATS[parseInt(c, 36)]);
  const last = all.at(-1); if (won && last) ans = last; // a winning guess is the answer, even if the recipes have changed since days.ts was made
  const out: string[] = [];
  for (const x of all.filter((g) => g.length === ans.length)) {
    const mark = x.map((c, i) => c === ans[i] ? "y" : "n"), pool: Record<string, number> = {};
    ans.forEach((c, i) => { if (c && mark[i] !== "y") pool[c] = (pool[c] ?? 0) + 1; });
    x.forEach((c, i) => { if (c && mark[i] === "n" && pool[c] > 0) { pool[c]--; mark[i] = "w"; } });
    const cells = x.map((c, i) => { const n = c ? mark[i] + MATS.indexOf(c) : mark[i] === "y" ? "ey" : "en"; return emoji[n] ? `<:${n}:${emoji[n]}>` : ""; });
    if (cells.some((c) => !c)) return null;
    out.push(Array.from({ length: Math.ceil(cells.length / w) }, (_, r) => cells.slice(r * w, r * w + w).join("")).join("\n"));
  }
  return out.length ? out.join("\n\n") : null;
};

// Item: a row of squares for each guess, one for each thing the site compares
const same = (a: string[], b: string[]) => { const n = a.filter((x) => b.includes(x)).length; return n === a.length && a.length === b.length ? "🟩" : n ? "🟨" : "⬛"; };
const item = (list: unknown[], day: number, won: boolean, safe: Safe) => {
  const find = (n: unknown) => ITEMS.find((x) => x[0] === n), a = won ? find(list.at(-1)) : ITEMS[DAYS[day - 1]?.[2]];
  if (!a) return null;
  const rows = list.slice(0, 8).map((n) => {
    const x = find(n); if (!x) return safe(n);
    const eq = (p: unknown, q: unknown) => p === q ? "🟩" : "⬛";
    return `${eq(x[1], a[1])}${same(x[2], a[2])}${same(x[3], a[3])}${eq(x[4], a[4])}${eq(x[5], a[5])}${eq(x[6], a[6])}${x[0] === a[0] ? "🟩" : x[0][0] === a[0][0] ? "🟨" : "⬛"} ${safe(x[0])}`;
  });
  return `Type · Get it · Made from · Table · Durability · Uses · Letter\n${rows.join("\n")}`;
};

// null when there is nothing that can be shown
export const show = (g: string, list: unknown, day: number, won: boolean, safe: Safe, emoji: Record<string, string> = {}): string | null => {
  if (!Array.isArray(list) || !list.length) return null;
  const word = (x: unknown) => safe(String(x).replace(/^resource_/, "").replace(/_/g, " "));
  if (g === "recipe") return rebuild(list, day, won, emoji);
  if (g === "item") { const t = item(list, day, won, safe); if (t) return t; }
  if (g === "number" || g === "scratch") {
    const d = DAYS[day - 1], v = won ? Number(list.at(-1)) : d?.[g === "number" ? 3 : 5], near = g === "number" && d?.[4] === 1;
    return list.slice(0, 10).map((x) => v == null ? word(x) : (near ? Math.abs(Number(x) - v) < 1 : Number(x) === v) ? `✅ ${word(x)}` : `❌ ${word(x)} (go ${Number(x) < v ? "higher" : "lower"})`).join("\n");
  }
  if (g === "rush") return list.filter((x) => x !== "+" && x !== "*").slice(0, 40).map((x) => `✅ ${word(x)}`).join("\n") || "Nothing made";
  return list.slice(0, 10).map((x, i) => `${won && i === list.length - 1 ? "✅" : "❌"} ${word(x)}`).join("\n");
};
