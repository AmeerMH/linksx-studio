// DashSidebar — the shared workspace sidebar used by every signed-in app screen
// (Pages, Analytics, Domains, Settings). Highlights the active nav item, lists
// the user's most-recent pages, and hosts the account row + sign-out.
import Link from "next/link";
import { Icon } from "@/components/icons";
import SidebarUser from "./SidebarUser";

const NAV = [
  { n: "Pages", i: "files", href: "/dashboard" },
  { n: "Analytics", i: "chart", href: "/analytics" },
  { n: "Domains", i: "globe", href: "/domains" },
  { n: "Settings", i: "cog", href: "/settings" },
];

export default function DashSidebar({ active = "Pages", user, recent = [] }) {
  const I = Icon;
  return (
    <aside className="bx-side">
      <div className="bx-side__logo">
        <span className="bx-wordmark" style={{ width: 81, height: 20 }} role="img" aria-label="linksx" />
      </div>
      <div className="bx-side__grp">Workspace</div>
      {NAV.map((x) => {
        const E = I[x.i];
        return (
          <Link key={x.n} href={x.href} className={"bx-side__item" + (active === x.n ? " active" : "")}>
            <E />
            {x.n}
          </Link>
        );
      })}
      <div className="bx-side__grp" style={{ marginTop: 12 }}>Recent</div>
      {recent.length === 0 && (
        <div className="bx-side__item" style={{ fontSize: 12.5, color: "var(--fg-4)", cursor: "default" }}>No pages yet</div>
      )}
      {recent.map((p) => (
        <Link key={p.id} href={`/editor?slug=${p.slug}`} className="bx-side__item" style={{ fontSize: 12.5 }}>
          <span style={{ width: 6, height: 6, borderRadius: "50%", background: p.status === "live" ? "var(--success)" : "var(--warning)", marginLeft: 5, marginRight: 5 }} />
          {p.title || p.slug}
        </Link>
      ))}
      <SidebarUser name={user?.name || "Your workspace"} email={user?.email || ""} />
    </aside>
  );
}
