// icons.js — Lucide-style inline SVG icon set for linksx Studio.
// 1.5px stroke, currentColor. Ported from the design's icons.jsx.
const _ic = (paths) =>
  function IconComponent(p) {
    return (
      <svg
        {...p}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {paths}
      </svg>
    );
  };

export const Icon = {
  // ---- element palette ----
  section: _ic(<><rect x="3" y="4" width="18" height="16" rx="1.5"/><path d="M3 9h18"/></>),
  box:     _ic(<><rect x="3" y="3" width="18" height="18" rx="1.5"/><path d="M3 9h18M9 21V9" strokeOpacity="0"/></>),
  container: _ic(<><rect x="3" y="3" width="18" height="18" rx="1.5"/><path d="M7 7h10v10H7z" strokeDasharray="2 2"/></>),
  heading: _ic(<><path d="M4 5v14M14 5v14M4 12h10"/><path d="M18 9l3-1v11"/></>),
  text:    _ic(<><path d="M4 7V5h16v2M9 5v14M9 19h6"/></>),
  paragraph: _ic(<><path d="M4 6h16M4 10h16M4 14h12M4 18h8"/></>),
  image:   _ic(<><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></>),
  video:   _ic(<><rect x="2" y="5" width="14" height="14" rx="2"/><path d="M22 8l-6 4 6 4V8z"/></>),
  button:  _ic(<><rect x="2" y="8" width="20" height="8" rx="4"/><path d="M8 12h8"/></>),
  star:    _ic(<polygon points="12 2 15 9 22 9.5 17 14 18.5 21 12 17.5 5.5 21 7 14 2 9.5 9 9"/>),
  // ---- chrome / actions ----
  eye:     _ic(<><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></>),
  share:   _ic(<><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></>),
  save:    _ic(<><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-8H7v8M7 3v5h8"/></>),
  monitor: _ic(<><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/></>),
  phone:   _ic(<><rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M11 18h2"/></>),
  tablet:  _ic(<><rect x="4" y="2" width="16" height="20" rx="2"/><path d="M11 18h2"/></>),
  plus:    _ic(<path d="M12 5v14M5 12h14"/>),
  minus:   _ic(<path d="M5 12h14"/>),
  search:  _ic(<><circle cx="11" cy="11" r="7"/><path d="M21 21l-4-4"/></>),
  trash:   _ic(<><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6M10 11v6M14 11v6"/></>),
  copy:    _ic(<><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></>),
  undo:    _ic(<><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5A5.5 5.5 0 0 1 20 14.5 5.5 5.5 0 0 1 14.5 20H11"/></>),
  redo:    _ic(<><path d="m15 14 5-5-5-5"/><path d="M20 9H9.5A5.5 5.5 0 0 0 4 14.5 5.5 5.5 0 0 0 9.5 20H13"/></>),
  chevron: _ic(<polyline points="6 9 12 15 18 9"/>),
  chevronR:_ic(<polyline points="9 6 15 12 9 18"/>),
  play:    _ic(<polygon points="6 4 20 12 6 20 6 4"/>),
  check:   _ic(<polyline points="20 6 9 17 4 12"/>),
  lock:    _ic(<><rect x="4" y="11" width="16" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/></>),
  key:     _ic(<><circle cx="8" cy="15" r="4"/><path d="M10.85 12.15L19 4M18 5l3 3M15 8l3 3"/></>),
  bolt:    _ic(<polygon points="13 2 4 14 11 14 10 22 20 9 13 9 13 2"/>),
  arrowR:  _ic(<><path d="M5 12h14M13 6l6 6-6 6"/></>),
  logout:  _ic(<><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><path d="M16 17l5-5-5-5M21 12H9"/></>),
  sun:     _ic(<><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></>),
  moon:    _ic(<path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z"/>),
  // ---- inspector sections ----
  layout:  _ic(<><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18M3 9h6"/></>),
  type:    _ic(<><path d="M4 7V5h16v2M9 5v14M9 19h6"/></>),
  fill:    _ic(<><path d="M19 11l-8-8-8 8a3 3 0 000 4l4 4a3 3 0 004 0l8-8z"/><path d="M5 13h14"/></>),
  border:  _ic(<><rect x="3" y="3" width="18" height="18" rx="2" strokeDasharray="3 2"/></>),
  effects: _ic(<><circle cx="12" cy="12" r="5"/><path d="M12 1v3M12 20v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M1 12h3M20 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/></>),
  position:_ic(<><circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></>),
  // ---- dashboard nav ----
  files:   _ic(<><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6"/></>),
  chart:   _ic(<><path d="M3 3v18h18"/><path d="M7 14l3-3 3 3 4-5"/></>),
  globe:   _ic(<><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 010 18 14 14 0 010-18z"/></>),
  cog:     _ic(<><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-2.82 1.18V21a2 2 0 11-4 0v-.09A1.65 1.65 0 007.5 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06A1.65 1.65 0 004 14.5a1.65 1.65 0 00-1.51-1H2a2 2 0 110-4h.09A1.65 1.65 0 004.6 7.5a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06A1.65 1.65 0 009.5 4h.09A2 2 0 0111 2.09 2 2 0 0113 4v.09a1.65 1.65 0 002.82 1.18l.06-.06a2 2 0 112.83 2.83l-.06.06A1.65 1.65 0 0020 9.5h.09A2 2 0 0122 11"/></>),
  // ---- ad / monetization ----
  megaphone: _ic(<><path d="M3 11l14-6v14L3 13v-2z"/><path d="M3 11v2a2 2 0 002 2h1v3a1 1 0 001 1h1"/><path d="M19 8a3 3 0 010 8"/></>),
  dollar:  _ic(<><path d="M12 2v20M16 6.5C16 5 14.5 4 12 4S8 5 8 7s2 3 4 3 4 1 4 3-1.5 3-4 3-4-1-4-2.5"/></>),
  cursor:  _ic(<><path d="M5 3l14 7-6 2-2 6-6-15z"/></>),
  grip:    _ic(<><circle cx="9" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="15" cy="18" r="1"/></>),
  code:    _ic(<><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></>),
};

export default Icon;
