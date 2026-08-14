"use client";
// ThemeSwitcher — light/dark mode + accent palette. Applies classes to <html>
// and persists to localStorage. Paired with the no-flash script in layout.js.
import { useState, useEffect } from "react";
import { Icon } from "@/components/icons";

const ACCENTS = [
  { id: "violet", a: "#8B5CF6", b: "#EC4899" },
  { id: "ocean", a: "#3B82F6", b: "#06B6D4" },
  { id: "emerald", a: "#10B981", b: "#14B8A6" },
  { id: "sunset", a: "#F59E0B", b: "#EF4444" },
];

function persist(patch) {
  let cur = {};
  try { cur = JSON.parse(localStorage.getItem("linksx-theme") || "{}"); } catch {}
  localStorage.setItem("linksx-theme", JSON.stringify({ ...cur, ...patch }));
}
function applyMode(mode) {
  document.documentElement.classList.toggle("theme-light", mode === "light");
  persist({ mode });
}
function applyAccent(accent) {
  const c = document.documentElement.classList;
  ACCENTS.forEach((x) => c.remove("accent-" + x.id));
  c.add("accent-" + accent);
  persist({ accent });
}

export default function ThemeSwitcher() {
  const [mode, setMode] = useState("dark");
  const [accent, setAccent] = useState("violet");

  useEffect(() => {
    try {
      const t = JSON.parse(localStorage.getItem("linksx-theme") || "{}");
      if (t.mode) setMode(t.mode);
      if (t.accent) setAccent(t.accent);
    } catch {}
  }, []);

  const pickMode = (m) => { setMode(m); applyMode(m); };
  const pickAccent = (a) => { setAccent(a); applyAccent(a); };

  return (
    <div className="bx-theme">
      <div className="bx-segment bx-theme__mode">
        <button className={mode === "light" ? "active" : ""} onClick={() => pickMode("light")} title="Light" aria-label="Light theme"><Icon.sun /></button>
        <button className={mode === "dark" ? "active" : ""} onClick={() => pickMode("dark")} title="Dark" aria-label="Dark theme"><Icon.moon /></button>
      </div>
      <div className="bx-theme__accents">
        {ACCENTS.map((x) => (
          <button
            key={x.id}
            className={"bx-theme__swatch" + (accent === x.id ? " active" : "")}
            title={x.id}
            aria-label={x.id + " accent"}
            style={{ background: `linear-gradient(135deg, ${x.a}, ${x.b})` }}
            onClick={() => pickAccent(x.id)}
          />
        ))}
      </div>
    </div>
  );
}
