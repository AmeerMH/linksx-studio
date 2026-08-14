// LandingScreen.js — marketing site. Server component; nav/CTAs are real links,
// theme switcher is a client island.
import Link from "next/link";
import { Icon } from "@/components/icons";
import ThemeSwitcher from "@/components/ThemeSwitcher";

export default function LandingScreen() {
  const I = Icon;
  const feats = [
    { i:"cursor", t:"Drag-and-drop canvas", d:"Place sections, text, images, video and buttons exactly where you want them. No grid you have to fight." },
    { i:"fill", t:"A full CSS panel, no CSS", d:"Layout, typography, color, border, shadow, position — every property has a control. It compiles to real style." },
    { i:"code", t:"Real JSON under the hood", d:"Every element is structured data we render by type. Inspect the style={{}} output any time." },
    { i:"globe", t:"We host the page", d:"Publish to a live URL. We render and serve it like you wrote it by hand — no servers to manage." },
    { i:"megaphone", t:"Free, funded by ads", d:"Pages run lightweight ads we place and manage. That's what keeps linksx free for you to build and publish." },
    { i:"bolt", t:"Static-fast by default", d:"Pages ship as static output — fast to load, cheap to serve, friendly to search engines." },
  ];
  return (
    <div className="bx-screen bx"><div className="bx-mkt">
      <nav className="bx-mkt__nav">
        <span className="bx-wordmark" style={{width:81,height:20}} role="img" aria-label="linksx"/>
        <div className="links"><a href="#features">Product</a><a href="#demo">Templates</a><a href="#pricing">Pricing</a><a href="#top">Docs</a></div>
        <div style={{display:"flex",gap:12,alignItems:"center"}}>
          <ThemeSwitcher/>
          <Link href="/login" className="bx-btn bx-btn--ghost">Sign in</Link>
          <Link href="/login?mode=register" className="bx-btn bx-btn--primary">Start for free</Link>
        </div>
      </nav>

      <header className="bx-mkt__hero" id="top">
        <div className="bx-mkt__hero-grid"/><div className="bx-mkt__hero-glow"/>
        <h1 className="bx-mkt__h1">Build a full web page. <span className="g">Skip the code.</span></h1>
        <p className="bx-mkt__lead">linksx Studio is a visual builder where every element is a block you drag, style and publish. Like Figma — but the page you make goes live.</p>
        <div className="bx-mkt__cta">
          <Link href="/login?mode=register" className="bx-mkt__btn-lg bx-btn--primary">Start building <I.arrowR style={{width:16,height:16}}/></Link>
          <Link href="/p/spring-launch" className="bx-mkt__btn-lg bx-btn--secondary">See a live page</Link>
        </div>
        <div className="bx-mkt__demo" id="demo">
          <div className="bx-mkt__demo-bar"><span className="dot"/><span className="dot"/><span className="dot"/></div>
          <div style={{display:"grid",gridTemplateColumns:"150px 1fr 170px",height:300}}>
            <div style={{background:"var(--ink-2)",borderRight:"1px solid var(--ink-4)",padding:12}}>
              {["Section","Heading","Image","Button"].map((x,i)=>(<div key={x} style={{display:"flex",alignItems:"center",gap:8,padding:"7px 8px",borderRadius:6,marginBottom:4,background:i===1?"var(--gradient-brand-soft)":"transparent",fontSize:11,color:i===1?"var(--fg-1)":"var(--fg-3)"}}><span style={{width:14,height:14,borderRadius:3,border:"1px solid var(--ink-5)"}}/>{x}</div>))}
            </div>
            <div style={{background:"radial-gradient(circle at 1px 1px, var(--ink-3) 1px, transparent 0) 0 0 / 18px 18px, var(--ink-0)",display:"flex",alignItems:"center",justifyContent:"center"}}>
              <div style={{width:200,background:"#fff",borderRadius:3,overflow:"hidden",boxShadow:"0 16px 40px rgba(0,0,0,.5)"}}>
                <div style={{padding:"18px 16px",background:"linear-gradient(160deg,#0A0A0F,#1F1F2B)"}}>
                  <div style={{outline:"1.5px solid var(--accent-violet)",outlineOffset:2,fontFamily:"var(--font-display)",fontSize:15,fontWeight:600,color:"#fff",lineHeight:1.1}}>Build the page. Skip the code.</div>
                  <div style={{height:18,marginTop:14,width:80,borderRadius:5,background:"var(--gradient-brand)"}}/>
                </div>
                <div style={{height:48,background:"linear-gradient(135deg,#1F1F2B,#0A0A0F)"}}/>
              </div>
            </div>
            <div style={{background:"var(--ink-2)",borderLeft:"1px solid var(--ink-4)",padding:12}}>
              <div className="bx-mono" style={{fontSize:9,color:"var(--fg-3)",textTransform:"uppercase",letterSpacing:".1em",marginBottom:10}}>Typography</div>
              {[["Size","40px"],["Weight","600"],["Color","#FFFFFF"]].map(([a,b])=>(<div key={a} style={{display:"flex",justifyContent:"space-between",fontSize:10.5,padding:"6px 0",borderBottom:"1px solid var(--ink-4)"}}><span style={{color:"var(--fg-3)"}}>{a}</span><span className="bx-mono" style={{color:"var(--fg-1)"}}>{b}</span></div>))}
            </div>
          </div>
        </div>
      </header>

      <section className="bx-mkt__feat" id="features">
        <div className="bx-mkt__feat-head">
          <div className="bx-eyebrow">What you get</div>
          <h2 style={{marginTop:10}}>A page builder that thinks like code</h2>
          <p>Everything an engineer would reach for — exposed as controls anyone can use.</p>
        </div>
        <div className="bx-mkt__cards">
          {feats.map(f => { const E = I[f.i]; return (
            <div key={f.t} className="bx-mkt__card"><div className="ic"><E/></div><h3>{f.t}</h3><p>{f.d}</p></div>
          ); })}
        </div>
      </section>

      <section className="bx-mkt__strip" id="pricing">
        {[["48k","pages published","g"],["12k+","active creators",""],["$0","to publish","g"],["120ms","median load",""]].map(([n,l,g])=>(
          <div key={l} className="it"><div className="n"><span className={g?"g":""}>{n}</span></div><div className="l">{l}</div></div>
        ))}
      </section>

      <section className="bx-mkt__cta-band">
        <h2>Your page is one drag away.</h2>
        <p>Free to start. Publish in minutes. No code, ever.</p>
        <Link href="/login?mode=register" className="bx-mkt__btn-lg bx-btn--primary" style={{margin:"0 auto"}}>Start for free <I.arrowR style={{width:16,height:16}}/></Link>
      </section>

      <footer className="bx-mkt__footer">
        <span className="bx-wordmark" style={{width:73,height:18,opacity:.8}} role="img" aria-label="linksx"/>
        <div>© 2026 linksx · built with Next.js &amp; MongoDB</div>
      </footer>
    </div></div>
  );
}
