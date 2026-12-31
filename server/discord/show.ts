// how someone did one game, drawn the way the site shows it. The list comes from a player's browser, so every part of it is cleaned
import { DAYS, ITEMS, MATS } from "./days.ts";
import { PICS } from "./pics.ts";
type Safe = (s: unknown) => string;

// Rebuild and Make it: squares of the bot's own emoji. Each guess is marked against its own target grid.
// blank is the square for one that was left empty and is not marked
const squares = (pairs: [string[], string[]][], w: number, emoji: Record<string, string>, blank?: string) => {
  const out: string[] = [];
  for (const [x, ans] of pairs) {
    const mark = x.map((c, i) => c === ans[i] ? "y" : "n"), pool: Record<string, number> = {};
    ans.forEach((c, i) => { if (c && mark[i] !== "y") pool[c] = (pool[c] ?? 0) + 1; });
    x.forEach((c, i) => { if (c && mark[i] === "n" && pool[c] > 0) { pool[c]--; mark[i] = "w"; } });
    const cells = x.map((c, i) => { const n = c ? mark[i] + MATS.indexOf(c) : blank ?? (mark[i] === "y" ? "ey" : "en"); return emoji[n] ? `<:${n}:${emoji[n]}>` : ""; });
    if (cells.some((c) => !c)) return null;
    out.push(Array.from({ length: Math.ceil(cells.length / w) }, (_, r) => cells.slice(r * w, r * w + w).join("")).join("\n"));
  }
  return out.length ? out.join("\n\n") : null;
};
const grid = (g: unknown) => (Array.isArray(g) ? g.slice(0, 20) : []).map((c) => typeof c === "string" ? c : "");
const rebuild = (list: unknown[], day: number, won: boolean, emoji: Record<string, string>) => {
  if (!DAYS[day - 1]) return null;
  const [w, code] = DAYS[day - 1], all = list.filter(Array.isArray).slice(0, 6).map(grid);
  let ans = [...code].map((c) => c === "." ? "" : MATS[parseInt(c, 36)]);
  const last = all.at(-1); if (won && last) ans = last; // a winning guess is the answer, even if the recipes have changed since days.ts was made
  return squares(all.filter((g) => g.length === ans.length).map((g) => [g, ans]), w, emoji);
};

// an item or block's own emoji and a space, or nothing if it has none
export const pic = (n: unknown, emoji: Record<string, string>) => { const e = PICS[String(n)]; return e && emoji[e] ? `<:${e}:${emoji[e]}> ` : ""; };

// Item: a row of squares for each guess, one for each thing the site compares
const same = (a: string[], b: string[]) => { const n = a.filter((x) => b.includes(x)).length; return n === a.length && a.length === b.length ? "🟩" : n ? "🟨" : "⬛"; };
const find = (n: unknown) => ITEMS.find((x) => x[0] === n);
const item = (list: unknown[], a: typeof ITEMS[number] | undefined, safe: Safe) => {
  if (!a) return null;
  const rows = list.slice(0, 8).map((n) => {
    const x = find(n); if (!x) return safe(n);
    const eq = (p: unknown, q: unknown) => p === q ? "🟩" : "⬛";
    return `${eq(x[1], a[1])}${same(x[2], a[2])}${same(x[3], a[3])}${eq(x[4], a[4])}${eq(x[5], a[5])}${eq(x[6], a[6])}${x[0] === a[0] ? "🟩" : x[0][0] === a[0][0] ? "🟨" : "⬛"} ${safe(x[0])}`;
  });
  return `Type · Get it · Made from · Table · Durability · Uses · Letter\n${rows.join("\n")}`;
};

const numbers = (list: unknown[], v: number | undefined, near: boolean, word: Safe) => list.slice(0, 10).map((x) => v == null ? word(x) : (near ? Math.abs(Number(x) - v) < 1 : Number(x) === v) ? `✅ ${word(x)}` : `❌ ${word(x)} (go ${Number(x) < v ? "higher" : "lower"})`).join("\n");

// null when there is nothing that can be shown
export const show = (g: string, list: unknown, day: number, won: boolean, safe: Safe, emoji: Record<string, string> = {}): string | null => {
  if (!Array.isArray(list) || !list.length) return null;
  const word = (x: unknown) => safe(String(x).replace(/^resource_/, "").replace(/_/g, " "));
  if (g === "recipe") return rebuild(list, day, won, emoji);
  if (g === "item") { const t = item(list, won ? find(list.at(-1)) : ITEMS[DAYS[day - 1]?.[2]], safe); if (t) return t; }
  if (g === "number" || g === "scratch") {
    const d = DAYS[day - 1], v = won ? Number(list.at(-1)) : d?.[g === "number" ? 3 : 5], near = g === "number" && d?.[4] === 1;
    return numbers(list, v, near, word);
  }
  if (g === "rush") return list.filter((x) => x !== "+" && x !== "*").slice(0, 40).map((x) => `✅ ${word(x)}`).join("\n") || "Nothing made";
  return list.slice(0, 10).map((x, i) => `${won && i === list.length - 1 ? "✅" : "❌"} ${word(x)}`).join("\n");
};

// a practice game. There is no day to look the answer up by, so the page sends what each guess is marked against
// deno-lint-ignore no-explicit-any
export const practiced = (g: string, how: any, won: boolean, safe: Safe, emoji: Record<string, string> = {}): string | null => {
  const list: unknown[] = Array.isArray(how?.l) ? how.l : [];
  if (!list.length) return null;
  const plain: Safe = (x) => safe(String(x).replace(/^resource_/, "").replace(/_/g, " ")), t = Array.isArray(how.t) ? how.t : [];
  const word: Safe = (x) => pic(x, emoji) + plain(x);
  if (g === "recipe" || g === "make") {
    const w = Number(how.w); if (!(w >= 1 && w <= 5)) return null;
    return squares(list.slice(0, 6).map((x, i) => [grid(x), grid(t[i])]), w, emoji, g === "make" ? "ee" : undefined);
  }
  if (g === "item") { const r = item(list, find(how.a), word); if (r) return r; }
  if (g === "number" || g === "scratch") return numbers(list, typeof how.v === "number" ? how.v : undefined, how.k === "dmg", plain);
  const names = (x: unknown) => (Array.isArray(x) ? x.slice(0, 8) : []);
  if (g === "order") return list.slice(0, 3).map((x) => names(x).map((n, i) => `${n === t[i] ? "✅" : "❌"} ${word(n)}`).join("\n")).join("\n\n");
  if (g === "links") return list.slice(0, 12).map((x, i) => `${t[i] === true ? "✅" : "❌"} ${names(x).map(word).join(", ")}`).join("\n");
  return show(g, list, 0, won, word);
};

// a finished daily game, in colours only: no names, numbers or pictures, so nothing gives the answer away
export const colours = (g: string, list: unknown, day: number, won: boolean): string | null => {
  if (!Array.isArray(list) || !list.length) return null;
  const SQ: Record<string, string> = { y: "🟩", w: "🟨", n: "⬛" };
  if (g === "recipe") {
    if (!DAYS[day - 1]) return null;
    const [w] = DAYS[day - 1], all = list.filter(Array.isArray).slice(0, 6).map(grid);
    let ans = [...DAYS[day - 1][1]].map((c) => c === "." ? "" : MATS[parseInt(c, 36)]);
    const last = all.at(-1); if (won && last) ans = last;
    return all.filter((x) => x.length === ans.length).map((x) => {
      const mark = x.map((c, i) => c === ans[i] ? "y" : "n"), pool: Record<string, number> = {};
      ans.forEach((c, i) => { if (c && mark[i] !== "y") pool[c] = (pool[c] ?? 0) + 1; });
      x.forEach((c, i) => { if (c && mark[i] === "n" && pool[c] > 0) { pool[c]--; mark[i] = "w"; } });
      return Array.from({ length: Math.ceil(x.length / w) }, (_, r) => mark.slice(r * w, r * w + w).map((m) => SQ[m]).join("")).join("\n");
    }).join("\n\n") || null;
  }
  if (g === "item") {
    const a = won ? find(list.at(-1)) : ITEMS[DAYS[day - 1]?.[2]];
    const rows = item(list, a, () => "");
    return rows ? rows.split("\n").slice(1).map((r) => r.trim()).join("\n") : null;
  }
  if (g === "number" || g === "scratch") {
    const v = won ? Number(list.at(-1)) : DAYS[day - 1]?.[g === "number" ? 3 : 5], near = g === "number" && DAYS[day - 1]?.[4] === 1;
    if (v == null) return null;
    return list.slice(0, 10).map((x) => (near ? Math.abs(Number(x) - v) < 1 : Number(x) === v) ? "✅" : Number(x) < v ? "⬆️ higher" : "⬇️ lower").join("\n");
  }
  if (g === "rush") return "✅".repeat(Math.min(10, list.filter((x) => x !== "+" && x !== "*").length)) || "❌";
  return list.slice(0, 10).map((_, i) => won && i === list.length - 1 ? "✅" : "❌").join("");
};
