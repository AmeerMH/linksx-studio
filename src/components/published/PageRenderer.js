// PageRenderer.js — server-side renderer for a published page's node tree.
// Mirrors the editor canvas (EditorParts → CanvasNode) but with NO editor chrome
// and REAL content: real <img>/<iframe>, filled platform ad slots, real headings
// and buttons. This is what a visitor at /p/[slug] actually sees. It's a pure
// Server Component — no hooks, no client JS shipped.
//
// SECURITY: every node field here is attacker-controlled stored data (Page.nodes
// is a Mixed field that any signed-in user can publish). So we NEVER let node.tag
// choose the rendered element — a tag of "script" would inject executable markup —
// element tags are pinned by node.type. iframe embeds are restricted to an
// allow-list of trusted video providers, and media URLs to http(s)/relative.
// (React already HTML-escapes text children, so node.text is safe to render.)
import { Icon } from "@/components/icons";
import { toCSS } from "@/components/editor/styleUtils";

// only these origins may be embedded in an <iframe> on a published page
const EMBED_HOSTS = ["youtube.com", "youtube-nocookie.com", "youtu.be", "player.vimeo.com", "vimeo.com"];

const isFileVideo = (src = "") => /\.(mp4|webm|ogg)(\?|#|$)/i.test(src);

// parse a user-supplied src into a URL, defaulting a bare host to https://
function parseUrl(src = "") {
  try {
    return new URL(/^https?:\/\//i.test(src) ? src : "https://" + String(src).replace(/^\/+/, ""));
  } catch {
    return null;
  }
}
// http(s) or root-relative media URL, else null (blocks javascript:/data: schemes)
function safeMediaUrl(src = "") {
  if (/^\/[^/]/.test(src)) return src; // root-relative
  const u = parseUrl(src);
  return u && (u.protocol === "https:" || u.protocol === "http:") ? u.toString() : null;
}
// an embeddable URL ONLY when it points at an allow-listed video provider
function safeEmbedUrl(src = "") {
  const u = parseUrl(src);
  if (!u || (u.protocol !== "https:" && u.protocol !== "http:")) return null;
  const host = u.hostname.toLowerCase();
  return EMBED_HOSTS.some((h) => host === h || host.endsWith("." + h)) ? u.toString() : null;
}

const kidsOf = (node) => (Array.isArray(node.children) ? node.children : []);

// Creator ad slots are filled + monetized by the platform — that's what keeps
// linksx free for page owners. A house ad stands in until a real ad network is
// wired up; it reuses the design's filled-ad styling.
function FilledAd() {
  return (
    <div className="bx-ad bx-ad--inline" role="complementary" aria-label="Advertisement">
      <span className="bx-ad__tag">Ad · linksx</span>
      <div className="logo">N</div>
      <div className="body">
        <h5>Ship Next.js apps in seconds</h5>
        <p>Deploy from git with zero config. Free tier included.</p>
      </div>
      <div className="cta">Try it free</div>
    </div>
  );
}

function VideoEmbed({ node }) {
  const props = node.props || {};
  const src = props.src || "";
  const css = toCSS(node.style);
  const wrap = { ...css, overflow: "hidden", position: css.position && css.position !== "static" ? css.position : "relative" };

  if (isFileVideo(src)) {
    const file = safeMediaUrl(src);
    return <div style={wrap}>{file && <video src={file} loop={!!props.loop} controls playsInline style={{ width: "100%", height: "100%", objectFit: "cover" }} />}</div>;
  }
  const embed = safeEmbedUrl(src);
  return (
    <div style={wrap}>
      {embed ? (
        <iframe
          src={embed}
          title={typeof node.label === "string" ? node.label : "Video"}
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          sandbox="allow-scripts allow-same-origin allow-presentation"
          style={{ width: "100%", height: "100%", border: 0 }}
        />
      ) : (
        <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "#9A9AA8", fontFamily: "var(--font-mono)", fontSize: 12 }}>
          Video unavailable
        </div>
      )}
    </div>
  );
}

function RenderNode({ node }) {
  if (!node || typeof node !== "object") return null;
  const css = toCSS(node.style);
  const props = node.props || {};
  const text = typeof node.text === "string" ? node.text : null;
  const kids = kidsOf(node).map((c) => <RenderNode key={c.id} node={c} />);

  switch (node.type) {
    case "section":
      return <section style={css}>{kids}</section>;
    case "container":
    case "columns":
      return <div style={css}>{kids}</div>;

    case "heading": {
      // pin to a heading tag from a tiny allow-list — never the raw node.tag
      const Tag = node.tag === "h2" || node.tag === "h3" ? node.tag : "h1";
      return <Tag style={css}>{text}</Tag>;
    }
    case "paragraph":
      return <p style={css}>{text}</p>;

    case "button":
      return <button type="button" style={css}>{text}</button>;

    case "image": {
      const src = safeMediaUrl(props.src || "");
      // eslint-disable-next-line @next/next/no-img-element
      return <img src={src || undefined} alt={typeof props.alt === "string" ? props.alt : ""} style={css} />;
    }

    case "video":
      return <VideoEmbed node={node} />;

    case "icon": {
      const Star = Icon.star;
      return (
        <span style={{ ...css, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
          <Star style={{ width: "68%", height: "68%" }} />
        </span>
      );
    }

    case "spacer":
      return <div style={css} aria-hidden="true" />;

    case "ad":
      return <FilledAd />;

    default:
      // unknown type → inert div; tag is fixed and text is auto-escaped by React
      return <div style={css}>{text}</div>;
  }
}

export default function PageRenderer({ page }) {
  const nodes = Array.isArray(page && page.nodes) ? page.nodes : [];
  return (
    <div className="bx-screen bx">
      <div className="bx-pub">
        <div className="bx-pub__page">
          {nodes.map((n) => <RenderNode key={n.id} node={n} />)}
          <footer style={{ padding: "22px 48px 36px", borderTop: "1px solid #E6E6EF", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "#9A9AA8" }}>made with linksx</span>
            <a href="/" style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "#9A9AA8", textDecoration: "none" }}>linksx.co</a>
          </footer>
        </div>
      </div>
    </div>
  );
}
