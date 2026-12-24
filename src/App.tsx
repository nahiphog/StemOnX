import { useMemo, useState, type ChangeEvent, type CSSProperties } from "react";
import postsJson from "./data/posts.json";
import { SNAPSHOT, SNAPSHOT_LABEL } from "./data/snapshot";
import type { LinkKind, Post, Subject } from "./types";

const POSTS = postsJson as Post[];

const SUBJECT_LABEL: Record<Subject, string> = { Math: "Math", Science: "Science", CS: "Computer Science" };

interface Palette { main: string; alt: string; glow: string }
const SUBJECT_PALETTE: Record<Subject, Palette> = {
  Math: { main: "#FBBF24", alt: "#F59E0B", glow: "rgba(251,191,36,0.35)" },
  Science: { main: "#34D399", alt: "#2DD4BF", glow: "rgba(52,211,153,0.35)" },
  CS: { main: "#60A5FA", alt: "#A78BFA", glow: "rgba(129,140,248,0.38)" },
};
const ALL_GRAD = "linear-gradient(135deg, #6366F1, #8B5CF6)";
const LINK_STYLE: Record<LinkKind, { fg: string; icon: string }> = {
  arxiv: { fg: "#FB7185", icon: "📄" },
  repo: { fg: "#A78BFA", icon: "⌥" },
  journal: { fg: "#2DD4BF", icon: "📰" },
  article: { fg: "#38BDF8", icon: "📑" },
  video: { fg: "#7DD3FC", icon: "▶" },
  source: { fg: "#93C5FD", icon: "🔗" },
};

const C = {
  bg: "#0B0F1E",
  panel: "#121830",
  panel2: "#182040",
  line: "rgba(148,163,216,0.14)",
  lineStrong: "rgba(148,163,216,0.28)",
  text: "#F3F5FC",
  sub: "#B9C1DA",
  dim: "#8B94B5",
  accent: "#8AB4FF",
  like: "#FB7185",
  repost: "#34D399",
  view: "#38BDF8",
  quote: "#C4B5FD",
};

const FONT_SANS = "var(--font-sans)";
const FONT_MONO = "var(--font-mono)";

type SortKey = "rising" | "liked" | "viewed" | "latest";
type SubjectFilter = "All" | Subject;

function hoursSince(iso: string): number { return (Date.parse(SNAPSHOT) - Date.parse(iso)) / 3.6e6; }
function engagement(p: Post): number { return p.likes + 2 * p.reposts + p.quotes + p.replies; }
function velocity(p: Post): number { return engagement(p) / Math.max(hoursSince(p.createdAt), 0.5); }
function hasPaperOrRepo(p: Post): boolean { return p.links.some(l => l.kind === "arxiv" || l.kind === "repo" || l.kind === "journal"); }

function compact(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(n >= 10_000_000 ? 1 : 2).replace(/\.0+$/, "") + "M";
  if (n >= 10_000) return (n / 1000).toFixed(1).replace(/\.0$/, "") + "K";
  return n.toLocaleString("en-GB");
}
function age(iso: string): string {
  const h = hoursSince(iso);
  if (h < 1) return Math.max(1, Math.round(h * 60)) + "m ago";
  const hh = Math.floor(h); const mm = Math.round((h - hh) * 60);
  return mm > 0 && hh < 24 ? hh + "h " + mm + "m ago" : hh + "h ago";
}
function myt(iso: string): string {
  return new Date(iso).toLocaleString("en-GB", { timeZone: "Asia/Kuala_Lumpur", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true }).replace(/\b(am|pm)\b/i, s => s.toUpperCase()) + " MYT";
}
function velLabel(v: number): string { return v >= 100 ? Math.round(v).toLocaleString("en-GB") : v.toFixed(1); }
function tint(hex: string, alpha: string): string { return hex + alpha; }

const CSS = `
.stem-row { transition: background 160ms ease, transform 160ms ease, box-shadow 160ms ease; }
.stem-row:hover { background: rgba(129,140,248,0.07); transform: translateY(-1px); box-shadow: 0 6px 18px rgba(5,8,20,0.35); }
.stem-pill { transition: background 140ms ease, border-color 140ms ease, color 140ms ease, box-shadow 140ms ease; }
.stem-pill:hover { border-color: rgba(168,180,230,0.5) !important; color: #F3F5FC !important; }
.stem-link { transition: filter 140ms ease, transform 140ms ease; }
.stem-link:hover { filter: brightness(1.25); transform: translateY(-1px); }
.stem-kpi { transition: transform 160ms ease, box-shadow 160ms ease; }
.stem-kpi:hover { transform: translateY(-2px); box-shadow: 0 10px 24px rgba(5,8,20,0.45); }
.stem-search:focus { border-color: #8B5CF6 !important; box-shadow: 0 0 0 3px rgba(139,92,246,0.25); }
.stem-xlink:hover { text-decoration: underline !important; }
`;

export default function App() {
  const mono = FONT_MONO;
  const [subject, setSubject] = useState<SubjectFilter>("All");
  const [papersOnly, setPapersOnly] = useState(false);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("rising");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const risingRank = useMemo(() => {
    const m: Record<string, number> = {};
    [...POSTS].sort((a, b) => velocity(b) - velocity(a)).forEach((p, i) => { m[p.id] = i + 1; });
    return m;
  }, []);
  const maxVel = useMemo(() => Math.max(...POSTS.map(velocity)), []);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = POSTS.filter(p =>
      (subject === "All" || p.subject === subject) &&
      (!papersOnly || hasPaperOrRepo(p)) &&
      (q === "" || (p.text + " " + p.name + " @" + p.username + " " + SUBJECT_LABEL[p.subject] + " " + p.links.map(l => l.url + " " + l.label).join(" ")).toLowerCase().includes(q))
    );
    const cmp: Record<SortKey, (a: Post, b: Post) => number> = {
      rising: (a, b) => velocity(b) - velocity(a),
      liked: (a, b) => b.likes - a.likes,
      viewed: (a, b) => b.views - a.views,
      latest: (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
    };
    return list.sort(cmp[sort]);
  }, [subject, papersOnly, query, sort]);

  const paperRepoCount = POSTS.filter(hasPaperOrRepo).length;
  const counts: Record<Subject, number> = { Math: 0, Science: 0, CS: 0 };
  POSTS.forEach(p => { counts[p.subject] += 1; });
  const medianVel = (s: Subject) => { const v = POSTS.filter(p => p.subject === s).map(velocity).sort((a, b) => a - b); return (v[Math.floor((v.length - 1) / 2)] + v[Math.ceil((v.length - 1) / 2)]) / 2; };
  const topCategory = (["Math", "Science", "CS"] as Subject[]).sort((a, b) => medianVel(b) - medianVel(a))[0];

  const stats: { label: string; value: string; detail: string; color: string; icon: string; }[] = [
    { label: "Posts tracked", value: String(POSTS.length), detail: counts.Math + " Math · " + counts.Science + " Science · " + counts.CS + " CS", color: "#818CF8", icon: "≡" },
    { label: "With paper / repo links", value: String(paperRepoCount), detail: "arXiv, GitHub or journal links", color: "#FB7185", icon: "📄" },
    { label: "Top rising category", value: SUBJECT_LABEL[topCategory], detail: "Median " + velLabel(medianVel(topCategory)) + " engagements/h", color: SUBJECT_PALETTE[topCategory].main, icon: "↗" },
    { label: "Last updated", value: "8:34 AM", detail: "23 Dec 2026 · MYT (UTC+8)", color: "#2DD4BF", icon: "◷" },
  ];

  const pill = (active: boolean, activeBg: string, activeGlow: string): CSSProperties => ({
    fontFamily: mono, fontSize: 12, padding: "5px 12px", borderRadius: 999, cursor: "pointer",
    border: "1px solid " + (active ? "transparent" : C.lineStrong),
    background: active ? activeBg : "rgba(255,255,255,0.02)",
    color: active ? "#0B0F1E" : C.sub,
    fontWeight: active ? 700 : 500,
    boxShadow: active ? "0 0 14px " + activeGlow : "none",
  });
  const controlLabel: CSSProperties = { fontFamily: mono, fontSize: 11, color: C.dim, textTransform: "uppercase", letterSpacing: 0.6 };

  return (
    <div className="page-shell">
      <header className="page-header">
        <h1 className="page-title">STEM on X: fastest-rising posts</h1>
        <p className="page-summary">Math, Science and Computer Science posts from the last 24 hours, ranked by engagement velocity.</p>
      </header>
      <style>{CSS}</style>
      <div style={{
        background: "radial-gradient(1200px 380px at 8% -10%, rgba(99,102,241,0.22), transparent 60%), radial-gradient(900px 320px at 95% 0%, rgba(45,212,191,0.12), transparent 60%), " + C.bg,
        color: C.text, borderRadius: 18, border: "1px solid " + C.line, padding: "18px 18px 8px", fontFamily: FONT_SANS,
        boxShadow: "0 12px 40px rgba(5,8,20,0.35)",
      }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginBottom: 14 }}>
          {stats.map(st => (
            <div key={st.label} className="stem-kpi" style={{
              flex: "1 1 170px", position: "relative", overflow: "hidden",
              background: "linear-gradient(150deg, " + tint(st.color, "26") + " 0%, " + C.panel + " 55%, " + C.panel + " 100%)",
              border: "1px solid " + tint(st.color, "40"), borderRadius: 14, padding: "12px 14px",
            }}>
              <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 3, background: "linear-gradient(90deg, " + st.color + ", " + tint(st.color, "00") + ")" }} />
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 24, height: 24, borderRadius: 8, background: tint(st.color, "2E"), color: st.color, fontSize: 13, boxShadow: "0 0 10px " + tint(st.color, "33") }}>{st.icon}</span>
                <span style={{ ...controlLabel, color: st.color }}>{st.label}</span>
              </div>
              <div style={{ fontFamily: mono, fontSize: 24, fontWeight: 700, color: C.text, marginTop: 6 }}>{st.value}</div>
              {st.label === "Posts tracked" ? (
                <div style={{ display: "flex", gap: 8, marginTop: 3, fontSize: 12, fontFamily: mono }}>
                  <span style={{ color: SUBJECT_PALETTE.Math.main }}>● {counts.Math} Math</span>
                  <span style={{ color: SUBJECT_PALETTE.Science.main }}>● {counts.Science} Science</span>
                  <span style={{ color: SUBJECT_PALETTE.CS.main }}>● {counts.CS} CS</span>
                </div>
              ) : (
                <div style={{ fontSize: 12, color: C.sub, marginTop: 3 }}>{st.detail}</div>
              )}
            </div>
          ))}
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12, padding: "10px 14px", background: "linear-gradient(180deg, " + C.panel2 + ", " + C.panel + ")", border: "1px solid " + C.line, borderRadius: 14, marginBottom: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
            <span style={controlLabel}>Subject</span>
            {(["All", "Math", "Science", "CS"] as SubjectFilter[]).map(sb => {
              const bg = sb === "All" ? ALL_GRAD : "linear-gradient(135deg, " + SUBJECT_PALETTE[sb].main + ", " + SUBJECT_PALETTE[sb].alt + ")";
              const glow = sb === "All" ? "rgba(139,92,246,0.4)" : SUBJECT_PALETTE[sb].glow;
              const st = pill(subject === sb, bg, glow);
              return (
                <button key={sb} type="button" className="stem-pill" onClick={() => setSubject(sb)} style={sb === "All" && subject === sb ? { ...st, color: "#FFFFFF" } : st}>
                  {sb === "All" ? "All" : SUBJECT_LABEL[sb]}
                </button>
              );
            })}
          </div>
          <button type="button" className="stem-pill" onClick={() => setPapersOnly(!papersOnly)} aria-pressed={papersOnly}
            style={{ ...pill(papersOnly, "linear-gradient(135deg, #FB7185, #F472B6)", "rgba(251,113,133,0.4)"), color: papersOnly ? "#1A0A10" : "#FDA4AF", borderColor: papersOnly ? "transparent" : "rgba(251,113,133,0.45)" }}>
            {papersOnly ? "☑" : "☐"} Papers & repos only
          </button>
          <input
            type="text"
            className="stem-search"
            value={query}
            placeholder="Search posts, authors, links…"
            onChange={(e: ChangeEvent<HTMLInputElement>) => setQuery(e.target.value)}
            style={{ flex: "1 1 200px", minWidth: 160, background: "rgba(11,15,30,0.7)", color: C.text, border: "1px solid " + C.lineStrong, borderRadius: 999, padding: "7px 14px", fontSize: 13, outline: "none", transition: "border-color 140ms ease, box-shadow 140ms ease" }}
          />
          <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
            <span style={controlLabel}>Sort</span>
            {([["rising", "Fastest rising"], ["liked", "Most liked"], ["viewed", "Most viewed"], ["latest", "Latest"]] as [SortKey, string][]).map(([k, l]) => {
              const st = pill(sort === k, "linear-gradient(135deg, #38BDF8, #818CF8)", "rgba(99,102,241,0.4)");
              return <button key={k} type="button" className="stem-pill" onClick={() => setSort(k)} style={sort === k ? { ...st, color: "#FFFFFF" } : st}>{l}</button>;
            })}
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8, fontFamily: mono, fontSize: 11, color: C.dim, padding: "0 6px 8px" }}>
          <span>Showing <span style={{ color: C.accent }}>{visible.length}</span> of {POSTS.length} · velocity = (likes + 2×reposts + quotes + replies) ÷ hours since posting</span>
          <span>Snapshot <span style={{ color: "#2DD4BF" }}>{SNAPSHOT_LABEL}</span></span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {visible.length === 0 ? (
            <div style={{ padding: "28px 12px", textAlign: "center", color: C.sub, fontSize: 14, background: C.panel, borderRadius: 12 }}>
              No posts match these filters.{" "}
              <button type="button" className="stem-pill" onClick={() => { setSubject("All"); setPapersOnly(false); setQuery(""); }} style={{ ...pill(false, ALL_GRAD, "transparent"), marginLeft: 8 }}>Reset filters</button>
            </div>
          ) : visible.map((p, i) => {
            const v = velocity(p);
            const long = p.text.length > 280;
            const open = !!expanded[p.id];
            const body = long && !open ? p.text.slice(0, 260).trimEnd() + "…" : p.text;
            const pal = SUBJECT_PALETTE[p.subject];
            const top3 = i < 3 && sort === "rising";
            return (
              <div key={p.id} className="stem-row" style={{
                display: "grid", gridTemplateColumns: "46px 1fr", gap: 12, padding: "12px 12px 12px 14px",
                background: "linear-gradient(90deg, " + tint(pal.main, "12") + " 0%, " + C.panel + " 22%)",
                border: "1px solid " + C.line, borderLeft: "3px solid " + pal.main, borderRadius: 12,
              }}>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3 }}>
                  <div style={{
                    fontFamily: mono, fontSize: 14, fontWeight: 700, minWidth: 34, height: 30, padding: "0 6px", borderRadius: 9,
                    display: "inline-flex", alignItems: "center", justifyContent: "center",
                    color: top3 ? "#0B0F1E" : pal.main,
                    background: top3 ? "linear-gradient(135deg, " + pal.main + ", " + pal.alt + ")" : tint(pal.main, "1F"),
                    border: "1px solid " + tint(pal.main, top3 ? "00" : "55"),
                    boxShadow: top3 ? "0 0 14px " + pal.glow : "none",
                  }}>{i + 1}</div>
                  {sort !== "rising" && <div style={{ fontFamily: mono, fontSize: 10, color: C.dim }} title="Rank by fastest rising">↑#{risingRank[p.id]}</div>}
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, fontSize: 13 }}>
                    <span style={{ fontFamily: mono, fontSize: 11, fontWeight: 600, color: pal.main, background: tint(pal.main, "1F"), border: "1px solid " + tint(pal.main, "4D"), borderRadius: 999, padding: "1px 8px" }}>{SUBJECT_LABEL[p.subject]}</span>
                    <a href={"https://x.com/" + p.username} target="_blank" rel="noreferrer" className="stem-xlink" style={{ color: C.text, fontWeight: 600, textDecoration: "none" }}>{p.name}</a>
                    <span style={{ fontFamily: mono, color: C.dim }}>@{p.username}</span>
                    <span style={{ color: C.dim }}>·</span>
                    <span style={{ fontFamily: mono, color: "#C4B5FD" }} title={myt(p.createdAt)}>{age(p.createdAt)}</span>
                    <a href={"https://x.com/" + p.username + "/status/" + p.id} target="_blank" rel="noreferrer" className="stem-xlink" style={{ marginLeft: "auto", fontFamily: mono, fontSize: 12, color: C.accent, textDecoration: "none" }}>View on X ↗</a>
                  </div>
                  <div style={{ fontSize: 14, lineHeight: 1.5, color: C.text, margin: "6px 0", whiteSpace: "pre-line" }}>
                    {body}
                    {long && <button type="button" onClick={() => setExpanded({ ...expanded, [p.id]: !open })} style={{ background: "none", border: "none", color: C.accent, cursor: "pointer", fontSize: 13, padding: "0 0 0 6px" }}>{open ? "Show less" : "Show more"}</button>}
                  </div>
                  {p.links.length > 0 && (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6, margin: "4px 0 8px" }}>
                      {p.links.map(l => {
                        const ls = LINK_STYLE[l.kind];
                        return (
                          <a key={l.url} href={l.url} target="_blank" rel="noreferrer" title={l.url} className="stem-link"
                            style={{ fontFamily: mono, fontSize: 12, fontWeight: 500, color: ls.fg, border: "1px solid " + tint(ls.fg, "59"), background: "linear-gradient(135deg, " + tint(ls.fg, "2B") + ", " + tint(ls.fg, "12") + ")", borderRadius: 999, padding: "3px 10px", textDecoration: "none", maxWidth: "100%", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {ls.icon} {l.label} ↗
                          </a>
                        );
                      })}
                    </div>
                  )}
                  <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, fontFamily: mono, fontSize: 12 }}>
                    <span title="Likes" style={{ display: "inline-flex", gap: 5, alignItems: "center", background: tint(C.like, "17"), borderRadius: 999, padding: "2px 8px" }}><span style={{ color: C.like }}>♥</span><span style={{ color: C.text }}>{compact(p.likes)}</span><span style={{ color: C.dim }}>likes</span></span>
                    <span title="Reposts" style={{ display: "inline-flex", gap: 5, alignItems: "center", background: tint(C.repost, "17"), borderRadius: 999, padding: "2px 8px" }}><span style={{ color: C.repost }}>↻</span><span style={{ color: C.text }}>{compact(p.reposts)}</span><span style={{ color: C.dim }}>reposts</span></span>
                    <span title="Views" style={{ display: "inline-flex", gap: 5, alignItems: "center", background: tint(C.view, "17"), borderRadius: 999, padding: "2px 8px" }}><span style={{ color: C.view }}>◉</span><span style={{ color: C.text }}>{compact(p.views)}</span><span style={{ color: C.dim }}>views</span></span>
                    <span title="Quotes and replies" style={{ color: C.dim }}><span style={{ color: C.quote }}>❝</span> {compact(p.quotes)} · <span style={{ color: C.quote }}>💬</span> {compact(p.replies)}</span>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 6, marginLeft: "auto" }} title={engagement(p).toLocaleString("en-GB") + " weighted engagements over " + hoursSince(p.createdAt).toFixed(1) + " h"}>
                      <span style={{ color: C.dim }}>velocity</span>
                      <span style={{ display: "inline-block", width: 80, height: 6, background: "rgba(148,163,216,0.14)", borderRadius: 999, overflow: "hidden" }}>
                        <span style={{ display: "block", height: "100%", borderRadius: 999, width: Math.max(3, (v / maxVel) * 100) + "%", background: "linear-gradient(90deg, " + pal.alt + ", " + pal.main + ")", boxShadow: "0 0 8px " + pal.glow }} />
                      </span>
                      <span style={{ color: pal.main, fontWeight: 700 }}>{velLabel(v)}</span><span style={{ color: C.dim }}>/h</span>
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <div style={{ fontSize: 12, color: C.dim, padding: "12px 6px 12px", lineHeight: 1.5 }}>
          Data: public X posts via the X API, collected for the 24 hours to {SNAPSHOT_LABEL}. Metrics are a snapshot and keep changing on X. Link chips use the real URLs from each post; some journal links are the publishers' own short links (scim.ag, go.nature.com). Subject labels are assigned by topic.
        </div>
      </div>
    </div>
  );
}
