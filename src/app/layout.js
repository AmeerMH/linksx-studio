import "./tokens.css";
import "./builder.css";
import "./routes.css";
import "./editor.css";
import "./themes.css";

export const metadata = {
  title: "linksx Studio — page builder",
  description:
    "A visual, drag-and-drop web page builder. Every element is JSON, styled with a full CSS panel, and published to a live URL. Built with Next.js & MongoDB.",
};

// Applies the saved theme to <html> before paint (no flash of the wrong theme).
const themeInitScript = `(function(){try{
  var t=JSON.parse(localStorage.getItem('linksx-theme')||'{}');
  var c=document.documentElement.classList;
  if(t.mode==='light')c.add('theme-light');
  c.add('accent-'+(t.accent||'violet'));
}catch(e){}})();`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
