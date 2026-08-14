"use client";
// LoginScreen.js — functional sign-in / register. Keeps the design's markup;
// submits via server actions (Auth.js v5). Keycloak SSO is a placeholder.
import { useState, useEffect } from "react";
import { useFormStatus } from "react-dom";
import { Icon } from "@/components/icons";
import { signInAction, registerAction } from "@/app/login/actions";

const ERRORS = {
  "1": "Invalid email or password.",
  invalid: "Enter an email and a password of at least 6 characters.",
  exists: "An account with that email already exists.",
};

function SubmitButton({ isReg }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="bx-btn bx-btn--primary" style={{ width: "100%", marginTop: 6, padding: "11px" }} disabled={pending}>
      {pending ? "Please wait…" : isReg ? "Create account" : "Sign in"}
    </button>
  );
}

export default function LoginScreen() {
  const I = Icon;
  const [mode, setMode] = useState("signin"); // signin | register
  const [error, setError] = useState("");
  const [callbackUrl, setCallbackUrl] = useState("/dashboard");
  const isReg = mode === "register";

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    if (p.get("mode") === "register") setMode("register");
    const e = p.get("error");
    if (e) setError(ERRORS[e] || "Something went wrong.");
    if (p.get("callbackUrl")) setCallbackUrl(p.get("callbackUrl"));
  }, []);

  return (
    <div className="bx-screen bx"><div className="bx-login">
      <div className="bx-login__art">
        <div className="bx-login__grid" />
        <span className="bx-login__art-logo bx-wordmark" style={{ width: 98, height: 24 }} role="img" aria-label="linksx" />
        <div className="bx-login__art-quote">
          <h2>Build a page like a <span className="g">developer</span> — without the code.</h2>
          <p>Drag elements, style them with a full control panel, and publish to a live URL we host for you.</p>
          <div style={{ display: "flex", gap: 20, marginTop: 28 }}>
            {[["12k+", "creators"], ["48k", "pages live"], ["$0", "to start"]].map(([n, l]) => (
              <div key={l}><div style={{ fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 600 }}>{n}</div><div className="bx-mono" style={{ fontSize: 10, color: "var(--fg-3)", textTransform: "uppercase", letterSpacing: ".08em", marginTop: 2 }}>{l}</div></div>
            ))}
          </div>
        </div>
        <div className="bx-mono" style={{ position: "relative", fontSize: 11, color: "var(--fg-4)" }}>© 2026 linksx · secured by Keycloak</div>
      </div>
      <div className="bx-login__form">
        <form className="bx-login__card" action={isReg ? registerAction : signInAction}>
          <input type="hidden" name="callbackUrl" value={callbackUrl} readOnly />
          <h3>{isReg ? "Create your account" : "Welcome back"}</h3>
          <div className="sub">{isReg ? "Start building in minutes." : "Sign in to your workspace."}</div>
          {isReg && (
            <div className="bx-fld"><label>Name</label><input name="name" defaultValue="" placeholder="Amelia Ross" /></div>
          )}
          <div className="bx-fld"><label>Email</label><input name="email" type="email" defaultValue="amelia@ross.fm" placeholder="you@example.com" /></div>
          <div className="bx-fld"><label>Password</label><input name="password" type="password" defaultValue="" placeholder="••••••••" /></div>
          {error && (
            <div style={{ marginTop: 10, fontSize: 12.5, color: "var(--danger)", background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", borderRadius: 8, padding: "8px 10px" }}>{error}</div>
          )}
          <SubmitButton isReg={isReg} />
          <div className="bx-login__div"><hr /><span>or</span><hr /></div>
          <button type="button" className="bx-login__sso" title="Keycloak SSO — coming soon" onClick={() => setError("Keycloak SSO is coming soon — use email & password for now.")}>
            <I.key />Continue with Keycloak SSO
          </button>
          <div className="bx-login__foot">
            {isReg ? (
              <>Already have an account? <a onClick={() => { setMode("signin"); setError(""); }} style={{ cursor: "pointer" }}>Sign in</a></>
            ) : (
              <>New to linksx? <a onClick={() => { setMode("register"); setError(""); }} style={{ cursor: "pointer" }}>Create an account</a></>
            )}
          </div>
        </form>
      </div>
    </div></div>
  );
}
