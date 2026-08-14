// SidebarUser.js — the dashboard sidebar account row, with sign-out.
// Server component: sign-out is a server action (the reliable Auth.js v5 pattern).
import { signOut } from "@/auth";
import { Icon } from "@/components/icons";

export default function SidebarUser({ name, email }) {
  return (
    <div className="bx-side__user">
      <div className="av" />
      <div style={{ minWidth: 0, flex: 1 }}>
        <div className="nm">{name}</div>
        <div className="em" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{email}</div>
      </div>
      <form
        action={async () => {
          "use server";
          await signOut({ redirectTo: "/login" });
        }}
      >
        <button
          type="submit"
          title="Sign out"
          style={{ marginLeft: "auto", background: "none", border: 0, color: "var(--fg-4)", cursor: "pointer", padding: 4, borderRadius: 6, display: "inline-flex", flexShrink: 0 }}
        >
          <Icon.logout style={{ width: 16, height: 16 }} />
        </button>
      </form>
    </div>
  );
}
