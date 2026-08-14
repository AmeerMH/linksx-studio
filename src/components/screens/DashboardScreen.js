// DashboardScreen.js — pages list. Ported from the design's screens-rest.jsx.
// Data-driven: renders the signed-in user's real pages + stats (passed from the
// /dashboard route) instead of the original static mock. Each card opens the
// page in the editor, links to its live URL, and can be deleted. Thumbnails are
// derived deterministically from the slug so each page keeps a stable look.
import Link from "next/link";
import { Icon } from "@/components/icons";
import DashSidebar from "./DashSidebar";
import DeletePageButton from "./DeletePageButton";

// --- presentation helpers ---
const THUMBS = [
  { grad: "linear-gradient(160deg,#1F1F2B,#0A0A0F)", accent: "radial-gradient(circle at 70% 30%, rgba(139,92,246,.5), transparent 55%)" },
  { grad: "linear-gradient(160deg,#2a1430,#0A0A0F)", accent: "radial-gradient(circle at 30% 60%, rgba(236,72,153,.45), transparent 55%)" },
  { grad: "linear-gradient(160deg,#13251f,#0A0A0F)", accent: "radial-gradient(circle at 60% 40%, rgba(34,211,238,.35), transparent 55%)" },
  { grad: "linear-gradient(160deg,#1a1a26,#0A0A0F)", accent: "radial-gradient(circle at 40% 70%, rgba(139,92,246,.4), transparent 55%)" },
  { grad: "linear-gradient(160deg,#2a2010,#0A0A0F)", accent: "radial-gradient(circle at 70% 60%, rgba(245,158,11,.35), transparent 55%)" },
];

function hash(s) {
  let h = 0;
  for (let i = 0; i < (s || "").length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}
const thumbFor = (slug) => THUMBS[hash(slug) % THUMBS.length];

function compact(n) {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1).replace(/\.0$/, "") + "M";
  if (n >= 1_000) return (n / 1_000).toFixed(1).replace(/\.0$/, "") + "k";
  return String(n);
}
// drafts / unseen pages read as "—"; anything with traffic gets a compact count
const formatViews = (n) => (n ? compact(n) : "—");

function relativeTime(ts) {
  if (!ts) return "just now";
  const m = Math.floor(Math.max(0, Date.now() - ts) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `edited ${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `edited ${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 7) return `edited ${d}d ago`;
  const w = Math.floor(d / 7);
  if (w < 5) return `edited ${w}w ago`;
  return `edited ${Math.floor(d / 30)}mo ago`;
}

export default function DashboardScreen({ user, pages = [], stats, error }) {
  const I = Icon;
  const s = stats || { totalViews: 0, total: 0, live: 0, drafts: 0 };
  const recent = pages.slice(0, 3);

  return (
    <div className="bx-screen bx"><div className="bx-dash">
      <DashSidebar active="Pages" user={user} recent={recent} />
      <main className="bx-dash__main">
        <div className="bx-dash__top">
          <div>
            <div className="bx-dash__title">Your pages</div>
            <div className="bx-dash__sub">Build, publish and ship — every page renders on its own URL.</div>
          </div>
          <Link href="/editor" className="bx-btn bx-btn--primary"><I.plus/>New page</Link>
        </div>
        <div className="bx-dash__stats">
          <div className="bx-dstat"><div className="l">Total views</div><div className="n">{compact(s.totalViews)}</div><div className="d" style={{color:"var(--fg-3)"}}>across {s.total} page{s.total===1?"":"s"}</div></div>
          <div className="bx-dstat"><div className="l">Published pages</div><div className="n">{s.live}<span style={{fontSize:16,color:"var(--fg-3)"}}> / {s.total}</span></div><div className="d" style={{color:"var(--fg-3)"}}>{s.drafts} in draft</div></div>
          <div className="bx-dstat"><div className="l">Total pages</div><div className="n">{s.total}</div><div className="d" style={{color:"var(--fg-3)"}}>{s.live} live · {s.drafts} draft</div></div>
        </div>

        {error ? (
          <div className="bx-empty bx-empty--error">
            <div className="bx-empty__icon"><I.bolt/></div>
            <div className="bx-empty__title">Couldn&apos;t load your pages</div>
            <p className="bx-empty__sub">The database isn&apos;t reachable right now. Start MongoDB and reload the page.</p>
          </div>
        ) : pages.length === 0 ? (
          <div className="bx-empty">
            <div className="bx-empty__icon"><I.layout/></div>
            <div className="bx-empty__title">No pages yet</div>
            <p className="bx-empty__sub">Create your first page and publish it — every page renders at its own <code>/p/your-slug</code> URL.</p>
            <Link href="/editor" className="bx-btn bx-btn--primary"><I.plus/>Create your first page</Link>
          </div>
        ) : (
          <div className="bx-grid">
            {pages.map(p => {
              const t = thumbFor(p.slug);
              return (
                <div key={p.id} className="bx-pagecard">
                  <Link href={`/editor?slug=${p.slug}`} className="bx-pagecard__open" aria-label={`Edit ${p.title || p.slug}`}>
                    <div className="bx-pagecard__thumb" style={{ background: t.grad }}>
                      <div style={{position:"absolute",inset:0,background:t.accent}}/>
                      <div style={{position:"absolute",left:14,top:12,height:5,width:60,borderRadius:3,background:"rgba(255,255,255,.85)"}}/>
                      <div style={{position:"absolute",left:14,top:24,height:4,width:90,borderRadius:3,background:"rgba(255,255,255,.4)"}}/>
                      <div style={{position:"absolute",left:14,bottom:14,height:20,width:64,borderRadius:5,background:"var(--gradient-brand)"}}/>
                    </div>
                    <div className="bx-pagecard__body">
                      <div className="bx-pagecard__row">
                        <div><div className="bx-pagecard__name">{p.title || p.slug}</div><div className="bx-pagecard__url">linksx.co/p/{p.slug}</div></div>
                        <span className={"bx-pill"+(p.status==="draft"?" bx-pill--draft":"")}><span className="d"/>{p.status==="live"?"Live":"Draft"}</span>
                      </div>
                      <div className="bx-pagecard__meta">
                        <span><I.eye style={{width:13,height:13}}/><b>{formatViews(p.views)}</b> views</span>
                        <span><I.bolt style={{width:13,height:13}}/>{relativeTime(p.updatedAt)}</span>
                      </div>
                    </div>
                  </Link>
                  <div className="bx-pagecard__actions">
                    {p.status === "live" && (
                      <a className="bx-pagecard__act" href={`/p/${p.slug}`} target="_blank" rel="noopener noreferrer" title="View live page" aria-label={`View ${p.title || p.slug} live`}><I.share style={{width:15,height:15}}/></a>
                    )}
                    <DeletePageButton slug={p.slug} title={p.title} />
                  </div>
                </div>
              );
            })}
            <Link href="/editor" className="bx-pagecard bx-pagecard--new">
              <div className="pl"><I.plus/></div>
              <div style={{fontWeight:600,color:"var(--fg-1)"}}>New page</div>
              <div style={{fontSize:12,color:"var(--fg-3)"}}>Start from a blank canvas</div>
            </Link>
          </div>
        )}
      </main>
    </div></div>
  );
}
