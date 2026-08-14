// SettingsScreen.js — account + workspace settings for the signed-in user.
// Profile name is editable (server action); email + workspace facts are shown
// read-only. Sign-out lives in the shared sidebar account row.
import { Icon } from "@/components/icons";
import DashSidebar from "./DashSidebar";
import { updateProfile } from "@/app/settings/actions";

export default function SettingsScreen({ user, recent = [], pageCount = 0, liveCount = 0 }) {
  return (
    <div className="bx-screen bx"><div className="bx-dash">
      <DashSidebar active="Settings" user={user} recent={recent} />
      <main className="bx-dash__main">
        <div className="bx-dash__top">
          <div>
            <div className="bx-dash__title">Settings</div>
            <div className="bx-dash__sub">Your account and workspace.</div>
          </div>
        </div>

        <div className="bx-set">
          <section className="bx-set__card">
            <h3 className="bx-set__h">Profile</h3>
            <form action={updateProfile} style={{ display: "flex", flexDirection: "column", gap: 14, maxWidth: 440 }}>
              <div className="bx-fld"><label>Display name</label><input name="name" defaultValue={user.name} maxLength={80} placeholder="Your name" /></div>
              <div className="bx-fld"><label>Email</label><input defaultValue={user.email} disabled /></div>
              <div style={{ fontSize: 11.5, color: "var(--fg-4)", lineHeight: 1.5 }}>
                Your email is your sign-in and can&apos;t be changed here. A new display name shows everywhere after your next sign-in.
              </div>
              <button type="submit" className="bx-btn bx-btn--primary" style={{ alignSelf: "flex-start" }}>Save changes</button>
            </form>
          </section>

          <section className="bx-set__card">
            <h3 className="bx-set__h">Workspace</h3>
            <div className="bx-set__kv"><span>Pages</span><b>{pageCount}</b></div>
            <div className="bx-set__kv"><span>Published</span><b>{liveCount} live</b></div>
            <div className="bx-set__kv"><span>Plan</span><b>Free · ad-supported</b></div>
            <div className="bx-set__kv"><span>Appearance</span><b>Light / dark + accent</b></div>
            <div style={{ fontSize: 11.5, color: "var(--fg-4)", marginTop: 12, lineHeight: 1.5 }}>
              linksx is free — pages run lightweight ads the platform places and manages. Sign out from the account row in the sidebar.
            </div>
          </section>
        </div>
      </main>
    </div></div>
  );
}
