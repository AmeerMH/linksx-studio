// AnalyticsScreen.js — per-page view analytics for the signed-in user. Real data:
// MongoDB `views` + any not-yet-flushed Redis pending count = a live-ish total,
// ranked, with a simple proportional bar. Pure presentation (Server Component).
import Link from "next/link";
import { Icon } from "@/components/icons";
import DashSidebar from "./DashSidebar";

function compact(n) {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1).replace(/\.0$/, "") + "M";
  if (n >= 1_000) return (n / 1_000).toFixed(1).replace(/\.0$/, "") + "k";
  return String(n);
}

export default function AnalyticsScreen({ user, pages = [], recent = [], error }) {
  const I = Icon;
  const ranked = [...pages].sort((a, b) => b.views - a.views);
  const maxViews = Math.max(1, ...ranked.map((p) => p.views));
  const totalViews = pages.reduce((sum, p) => sum + (p.views || 0), 0);
  const live = pages.filter((p) => p.status === "live");
  const top = ranked[0];

  return (
    <div className="bx-screen bx"><div className="bx-dash">
      <DashSidebar active="Analytics" user={user} recent={recent} />
      <main className="bx-dash__main">
        <div className="bx-dash__top">
          <div>
            <div className="bx-dash__title">Analytics</div>
            <div className="bx-dash__sub">Total views per page — live counts buffered in Redis, flushed to the database.</div>
          </div>
        </div>

        <div className="bx-dash__stats">
          <div className="bx-dstat"><div className="l">Total views</div><div className="n">{compact(totalViews)}</div><div className="d" style={{color:"var(--fg-3)"}}>across {pages.length} page{pages.length===1?"":"s"}</div></div>
          <div className="bx-dstat"><div className="l">Live pages</div><div className="n">{live.length}</div><div className="d" style={{color:"var(--fg-3)"}}>publicly reachable</div></div>
          <div className="bx-dstat"><div className="l">Top page</div><div className="n" style={{fontSize:20,fontFamily:"var(--font-sans)"}}>{top ? (top.title || top.slug) : "—"}</div><div className="d" style={{color:"var(--fg-3)"}}>{top ? `${compact(top.views)} views` : "no pages yet"}</div></div>
        </div>

        {error ? (
          <div className="bx-empty bx-empty--error">
            <div className="bx-empty__icon"><I.bolt/></div>
            <div className="bx-empty__title">Couldn&apos;t load analytics</div>
            <p className="bx-empty__sub">The database isn&apos;t reachable right now. Start MongoDB and reload.</p>
          </div>
        ) : pages.length === 0 ? (
          <div className="bx-empty">
            <div className="bx-empty__icon"><I.chart/></div>
            <div className="bx-empty__title">No data yet</div>
            <p className="bx-empty__sub">Publish a page and its views will show up here as people visit it.</p>
            <Link href="/editor" className="bx-btn bx-btn--primary"><I.plus/>Create a page</Link>
          </div>
        ) : (
          <div className="bx-analytics">
            {ranked.map((p) => {
              const pct = Math.round((p.views / maxViews) * 100);
              return (
                <div key={p.id} className="bx-arow">
                  <div className="bx-arow__head">
                    <Link href={`/editor?slug=${p.slug}`} className="bx-arow__name">{p.title || p.slug}</Link>
                    <span className={"bx-pill"+(p.status==="draft"?" bx-pill--draft":"")}><span className="d"/>{p.status==="live"?"Live":"Draft"}</span>
                    {p.status === "live" && <a className="bx-arow__link" href={`/p/${p.slug}`} target="_blank" rel="noopener noreferrer">/p/{p.slug} ↗</a>}
                    <span className="bx-arow__views"><b>{compact(p.views)}</b> views</span>
                  </div>
                  <div className="bx-arow__track"><div className="bx-arow__bar" style={{width:`${p.status==="live"?Math.max(2,pct):0}%`}}/></div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div></div>
  );
}
