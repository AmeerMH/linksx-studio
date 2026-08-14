// DomainsScreen.js — where a creator sees the public URLs their pages live on.
// Every published page is served on a linksx.co/p/<slug> URL today; custom
// domains are surfaced as an honest "coming soon" so the value prop is clear.
import Link from "next/link";
import { Icon } from "@/components/icons";
import DashSidebar from "./DashSidebar";

export default function DomainsScreen({ user, recent = [], live = [] }) {
  const I = Icon;
  return (
    <div className="bx-screen bx"><div className="bx-dash">
      <DashSidebar active="Domains" user={user} recent={recent} />
      <main className="bx-dash__main">
        <div className="bx-dash__top">
          <div>
            <div className="bx-dash__title">Domains</div>
            <div className="bx-dash__sub">Every published page is live on a fast linksx.co URL — anyone can open it.</div>
          </div>
        </div>

        <section className="bx-set__card" style={{ marginBottom: 16 }}>
          <h3 className="bx-set__h">Your public URLs</h3>
          {live.length === 0 ? (
            <p style={{ color: "var(--fg-3)", fontSize: 13, margin: 0 }}>
              No live pages yet. <Link href="/editor" style={{ color: "var(--accent-violet)" }}>Publish a page</Link> and its URL shows up here.
            </p>
          ) : (
            <div className="bx-analytics">
              {live.map((p) => (
                <div key={p.id} className="bx-arow" style={{ flexDirection: "row", alignItems: "center" }}>
                  <div className="bx-arow__head" style={{ flex: 1 }}>
                    <Link href={`/editor?slug=${p.slug}`} className="bx-arow__name">{p.title || p.slug}</Link>
                    <span className="bx-pill"><span className="d" />Live</span>
                  </div>
                  <a className="bx-arow__link" href={`/p/${p.slug}`} target="_blank" rel="noopener noreferrer">linksx.co/p/{p.slug} ↗</a>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bx-set__card">
          <h3 className="bx-set__h">Custom domain</h3>
          <p style={{ color: "var(--fg-3)", fontSize: 13, maxWidth: 580, lineHeight: 1.6, marginTop: 0 }}>
            Point <code style={{ fontFamily: "var(--font-mono)", color: "var(--fg-2)" }}>yourdomain.com</code> straight at a page, with automatic HTTPS.
            Custom domains are coming soon — until then every page is served fast on its linksx.co URL.
          </p>
          <div className="bx-fld" style={{ maxWidth: 440, marginTop: 14, opacity: 0.55 }}>
            <label>Domain</label><input placeholder="yourdomain.com" disabled />
          </div>
          <button className="bx-btn bx-btn--secondary" disabled style={{ marginTop: 12, opacity: 0.6, cursor: "not-allowed" }}>
            <I.globe />Connect domain — soon
          </button>
        </section>
      </main>
    </div></div>
  );
}
