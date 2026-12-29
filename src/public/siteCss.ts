// Scoped styles for the public preview (prefix ps-). Mirrors the look of the real Sahra & Soul site build:
// night, paper, sand, olive, rust and gold; Marcellus wordmark; Cormorant Garamond italics; Inter Tight body.
export const SITE_CSS = `
.ps{--night:#0E1013;--paper:#F4EEE5;--sand:#EADFCF;--olive:#2A3320;--rust:#4A1A0B;--gold:#D9B98C;--ink:#1A1714;--muted:#6E6457;--line:#D8CDBD;--ease:cubic-bezier(.2,.7,.2,1);
  min-height:100vh;background:var(--paper);color:var(--ink);font-family:'Inter Tight',system-ui,sans-serif;font-size:16px;line-height:1.6;-webkit-font-smoothing:antialiased;overflow-x:hidden}
.ps *{box-sizing:border-box}
.ps a{color:inherit;text-decoration:none}
.ps :focus-visible{outline:2px solid var(--gold);outline-offset:3px;border-radius:6px}
.ps h1,.ps h2,.ps h3,.ps h4{margin:0;font-weight:400;letter-spacing:0}
.ps p{margin:0}
.ps-w{max-width:1160px;margin:0 auto;padding:0 20px}
.ps-serif{font-family:'Marcellus',Georgia,serif;font-weight:400}
.ps-it{font-family:'Cormorant Garamond',Georgia,serif;font-style:italic;font-weight:400}
.ps-eyebrow{font-family:'Marcellus',Georgia,serif;font-size:12px;letter-spacing:.28em;text-transform:uppercase;margin:0 0 14px}

/* demo banner */
.ps-demo{position:sticky;top:0;z-index:60;background:#1B1712;color:#EADFCF;font-size:12.5px;line-height:1.4;border-bottom:1px solid rgba(217,185,140,.35)}
.ps-demo .ps-w{display:flex;align-items:center;gap:10px;min-height:40px;padding-top:6px;padding-bottom:6px}
.ps-demo i{width:7px;height:7px;border-radius:50%;background:var(--gold);flex:none}
.ps-demo span{flex:1;min-width:0}
.ps-demo a{flex:none;display:inline-flex;align-items:center;gap:6px;min-height:30px;padding:0 12px;border-radius:999px;border:1px solid rgba(234,223,207,.35);font-weight:500}
.ps-demo a:hover{background:rgba(234,223,207,.1)}

/* header */
.ps-hdr{position:relative;z-index:40;padding:14px 0}
.ps-hdr.dark{background:var(--night);color:var(--paper)}
.ps-bar{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:8px 8px 8px 22px;border-radius:999px;border:1px solid rgba(26,23,20,.1);background:rgba(244,238,229,.85)}
.ps-hdr.dark .ps-bar{border-color:rgba(244,238,229,.14);background:rgba(244,238,229,.04)}
.ps-brand{font-family:'Marcellus',Georgia,serif;font-size:17px;letter-spacing:.16em;white-space:nowrap}
.ps-links{display:none;align-items:center;gap:26px;font-size:12px;letter-spacing:.16em;text-transform:uppercase}
.ps-links a,.ps-links button{position:relative;padding:6px 0;background:none;border:0;cursor:pointer;font:inherit;letter-spacing:inherit;text-transform:inherit;color:inherit}
.ps-links a::after,.ps-links button::after{content:'';position:absolute;left:0;right:0;bottom:0;height:1px;background:currentColor;transform:scaleX(0);transform-origin:100% 50%}
.ps-links a:hover::after,.ps-links button:hover::after{transform:scaleX(1);transform-origin:0 50%}
.ps-burger{width:44px;height:44px;border-radius:50%;border:0;background:var(--night);color:var(--paper);cursor:pointer;display:grid;place-items:center}
.ps-hdr.dark .ps-burger{background:var(--paper);color:var(--night)}
.ps-menu{position:absolute;left:20px;right:20px;top:calc(100% - 4px);background:var(--night);color:var(--paper);border-radius:24px;padding:14px 22px 20px;box-shadow:0 20px 50px rgba(14,16,19,.3)}
.ps-menu a,.ps-menu button{display:block;width:100%;text-align:left;background:none;border:0;color:inherit;font:inherit;font-weight:300;font-size:28px;letter-spacing:-.02em;padding:10px 0;border-bottom:1px solid rgba(244,238,229,.12);cursor:pointer}
.ps-menu a:last-child{border-bottom:0}

/* buttons */
.ps-btn{display:inline-flex;align-items:center;justify-content:center;gap:10px;min-height:48px;padding:0 24px;border-radius:999px;font:inherit;font-weight:500;font-size:13px;letter-spacing:.12em;text-transform:uppercase;border:1px solid transparent;cursor:pointer;white-space:nowrap}
.ps-btn .ar{display:inline-block}
.ps-btn.light{background:var(--paper);color:var(--night)}
.ps-btn.dark{background:var(--night);color:var(--paper)}
.ps-btn.olive{background:var(--olive);color:var(--paper)}
.ps-btn.ghost{border-color:rgba(244,238,229,.4);color:var(--paper);background:transparent}
.ps-btn.line{border-color:rgba(26,23,20,.3);color:var(--ink);background:transparent}
.ps-btn.sm{min-height:40px;padding:0 18px;font-size:12px}
.ps-btn[disabled]{opacity:.5;cursor:not-allowed}
.ps-btn.block{width:100%}

/* hero */
.ps-hero{position:relative;background:var(--night);color:var(--paper);overflow:hidden}
.ps-stars{position:absolute;inset:0;pointer-events:none;opacity:.55;background-image:radial-gradient(1px 1px at 12% 22%,#fff 50%,transparent 51%),radial-gradient(1px 1px at 34% 68%,#EADFCF 50%,transparent 51%),radial-gradient(1.5px 1.5px at 58% 18%,#D9B98C 50%,transparent 51%),radial-gradient(1px 1px at 72% 52%,#fff 50%,transparent 51%),radial-gradient(1px 1px at 86% 28%,#EADFCF 50%,transparent 51%),radial-gradient(1px 1px at 22% 84%,#fff 50%,transparent 51%),radial-gradient(1.5px 1.5px at 92% 78%,#D9B98C 50%,transparent 51%),radial-gradient(1px 1px at 46% 40%,#fff 50%,transparent 51%),radial-gradient(1px 1px at 6% 56%,#EADFCF 50%,transparent 51%),radial-gradient(ellipse at 50% 120%,rgba(74,26,11,.55),transparent 60%)}
.ps-hero .ps-w{position:relative;padding-top:64px;padding-bottom:56px}
.ps-h1{font-weight:300;font-size:clamp(46px,11vw,112px);line-height:.98;letter-spacing:-.045em;max-width:1000px}
.ps-h1 .gold{color:var(--gold)}
.ps-hero .lede{margin-top:22px;max-width:620px;font-size:18px;color:#C9C2B4}
.ps-hero-cta{display:flex;flex-wrap:wrap;gap:12px;margin-top:32px}
.ps-hero-foot{display:flex;flex-wrap:wrap;gap:16px;justify-content:space-between;align-items:center;margin-top:48px;padding-top:22px;border-top:1px solid rgba(244,238,229,.14);font-size:13px;letter-spacing:.18em;text-transform:uppercase;color:#8E877A}
.ps-marquee{overflow:hidden;border-top:1px solid rgba(244,238,229,.12);padding:16px 0}
.ps-track{display:flex;width:max-content;gap:40px;font-family:'Marcellus',Georgia,serif;font-size:17px;letter-spacing:.3em;color:#8E877A;white-space:nowrap}

/* sections */
.ps-sec{padding:72px 0}
.ps-h2{font-weight:300;font-size:clamp(36px,7vw,68px);line-height:1;letter-spacing:-.04em}
.ps-h2s{font-family:'Marcellus',Georgia,serif;font-size:clamp(30px,6vw,60px);line-height:1.05;letter-spacing:.02em}
.ps-sub{margin-top:12px;font-size:clamp(21px,3vw,30px);line-height:1.2;color:var(--rust)}
.ps-sec-h{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:16px;margin-bottom:34px}
.ps-rows{border-top:1px solid var(--ink)}
.ps-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px 28px;padding:24px 0;border-bottom:1px solid var(--line)}
.ps-row .d{min-width:190px;font-size:13px;letter-spacing:.12em;text-transform:uppercase;color:var(--muted)}
.ps-row .n{flex:1 1 360px;font-weight:300;font-size:clamp(26px,3.4vw,40px);line-height:1.1;letter-spacing:-.03em}
.ps-row .m{display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-size:13px;color:var(--muted);width:100%}
.ps-row .go{width:48px;height:48px;border-radius:50%;border:1px solid var(--ink);display:inline-flex;align-items:center;justify-content:center;flex:none;margin-left:auto}
.ps-row:hover .go{background:var(--ink);color:var(--paper)}
.ps-pill{display:inline-flex;align-items:center;gap:6px;border:1px solid rgba(26,23,20,.22);border-radius:999px;padding:5px 13px;font-size:11.5px;letter-spacing:.14em;text-transform:uppercase;color:var(--ink);white-space:nowrap}
.ps-pill.gold{background:var(--sand);border-color:rgba(74,26,11,.25);color:var(--rust)}
.ps-pill.on-dark{border-color:rgba(244,238,229,.28);color:var(--paper)}
.ps-pill.on-dark.gold{background:rgba(217,185,140,.14);border-color:rgba(217,185,140,.5);color:var(--gold)}
.ps-note{font-size:12.5px;color:var(--muted)}
.ps-mark{display:inline-flex;align-items:center;gap:5px;font-size:11.5px;letter-spacing:.06em;color:var(--olive)}
.ps-mark.demo{color:var(--muted)}
.ps-mark::before{content:'';width:6px;height:6px;border-radius:50%;background:currentColor}

.ps-panel{border-radius:28px;padding:34px 22px}
.ps-panel.dark{background:var(--night);color:var(--paper)}
.ps-panel.sand{background:var(--sand)}
.ps-panel.olive{background:var(--olive);color:var(--paper)}
.ps-cols{display:grid;grid-template-columns:minmax(0,1fr);gap:28px;margin-top:34px}
.ps-lbl{margin:0 0 10px;font-size:12px;letter-spacing:.16em;text-transform:uppercase;color:#8E877A}
.ps-list{margin:0;padding:0;list-style:none}
.ps-list li{display:flex;gap:12px;align-items:baseline;padding:11px 0;border-bottom:1px solid rgba(244,238,229,.1)}
.ps-list li .t{min-width:120px;color:var(--gold);font-variant-numeric:tabular-nums;font-size:14px}
.ps-cards{display:grid;grid-template-columns:minmax(0,1fr);gap:14px}
.ps-card{border:1px solid rgba(244,238,229,.16);border-radius:22px;padding:26px}
.ps-card.light{border-color:rgba(26,23,20,.14);background:rgba(244,238,229,.55)}
.ps-card h3{font-family:'Marcellus',Georgia,serif;font-size:21px;letter-spacing:.05em;margin-bottom:10px}
.ps-card .price{font-weight:300;font-size:40px;letter-spacing:-.03em;line-height:1;margin:6px 0 12px}
.ps-card p{color:inherit;opacity:.85}
.ps-faq details{border-bottom:1px solid var(--line);padding:4px 0}
.ps-faq summary{cursor:pointer;list-style:none;display:flex;justify-content:space-between;gap:16px;padding:18px 0;font-size:20px;font-weight:300;letter-spacing:-.01em}
.ps-faq summary::-webkit-details-marker{display:none}
.ps-faq summary::after{content:'+';font-size:24px;line-height:1;color:var(--rust)}
.ps-faq details[open] summary::after{content:'−'}
.ps-faq details p{padding:0 0 18px;color:var(--muted);max-width:760px}
.ps-foot{background:var(--night);color:#8E877A;padding:42px 0 54px;font-size:13px}
.ps-foot .ps-brand{color:var(--paper)}

/* detail */
.ps-dhero{background:var(--night);color:var(--paper);padding:40px 0 48px;position:relative;overflow:hidden}
.ps-dhero .ps-h1{font-size:clamp(40px,8vw,88px)}
.ps-dmeta{display:flex;flex-wrap:wrap;gap:10px 18px;align-items:center;margin-top:20px;font-size:14px;letter-spacing:.1em;text-transform:uppercase;color:#C9C2B4}
.ps-detail{display:grid;grid-template-columns:minmax(0,1fr);gap:32px;padding:48px 0 72px}
.ps-prose p{margin:0 0 16px;font-size:17px;line-height:1.7}
.ps-lead{font-family:'Cormorant Garamond',Georgia,serif;font-style:italic;font-size:clamp(24px,3vw,32px);line-height:1.25;color:var(--rust);margin-bottom:24px}
.ps-facts{display:grid;grid-template-columns:minmax(0,1fr);border-top:1px solid #CFC2AE;margin:28px 0}
.ps-facts div{display:flex;justify-content:space-between;gap:16px;padding:14px 0;border-bottom:1px solid var(--line)}
.ps-facts dt{color:var(--muted);font-size:13px;letter-spacing:.12em;text-transform:uppercase}
.ps-facts dd{margin:0;text-align:right}
.ps-aside{border-radius:24px;background:var(--sand);padding:24px;align-self:start}
.ps-aside .price{font-weight:300;font-size:44px;letter-spacing:-.03em;line-height:1}
.ps-day{border-top:1px solid var(--ink);padding:18px 0 6px}
.ps-day h4{font-family:'Marcellus',Georgia,serif;font-size:19px;letter-spacing:.04em;margin-bottom:8px}
.ps-day h4 span{color:var(--muted);font-family:'Inter Tight',sans-serif;font-size:12px;letter-spacing:.14em;text-transform:uppercase;margin-right:10px}
.ps-blk{display:grid;grid-template-columns:92px minmax(0,1fr);gap:12px;padding:10px 0;border-bottom:1px solid var(--line);font-size:15px}
.ps-blk .t{color:var(--muted);font-variant-numeric:tabular-nums;font-size:13.5px}
.ps-ribbon{background:var(--rust);color:var(--paper);text-align:center;font-size:12px;letter-spacing:.14em;text-transform:uppercase;padding:9px 16px}

/* forms */
.ps-form-wrap{padding:40px 0 80px}
.ps-form{max-width:720px;margin:0 auto}
.ps-steps{display:flex;gap:6px;margin:26px 0 8px;padding:0;list-style:none}
.ps-steps li{flex:1;min-width:0}
.ps-steps .bar{height:3px;border-radius:3px;background:#DCCFBC}
.ps-steps li.on .bar,.ps-steps li.done .bar{background:var(--olive)}
.ps-steps .lab{display:block;margin-top:8px;font-size:11.5px;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ps-steps li.on .lab{color:var(--ink)}
.ps-steps button{all:unset;cursor:pointer;display:block}
.ps-card-form{background:#FBF8F3;border:1px solid #E2D7C6;border-radius:24px;padding:24px 20px;margin-top:18px}
.ps-card-form h2{font-family:'Marcellus',Georgia,serif;font-size:26px;letter-spacing:.03em}
.ps-grid{display:grid;grid-template-columns:minmax(0,1fr);gap:16px 16px;margin-top:20px}
.ps-field{display:flex;flex-direction:column;gap:6px;min-width:0;border:0;margin:0;padding:0}
.ps-field label,.ps-field legend{font-size:13.5px;font-weight:500;padding:0}
.ps-field .opt{color:var(--muted);font-weight:400}
.ps-in{width:100%;min-height:48px;border-radius:14px;border:1px solid #CFC2AE;background:#fff;color:var(--ink);padding:10px 14px;font:inherit;font-size:16px}
textarea.ps-in{min-height:110px;resize:vertical;line-height:1.5}
select.ps-in{appearance:none;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' fill='none'%3E%3Cpath d='M1 1l5 5 5-5' stroke='%236E6457' stroke-width='1.5' stroke-linecap='round'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 16px center;padding-right:40px}
.ps-in:focus{outline:none;border-color:var(--olive);box-shadow:0 0 0 3px rgba(42,51,32,.14)}
.ps-field.bad .ps-in{border-color:#9B2C12}
.ps-err{color:#9B2C12;font-size:13px}
.ps-hint{color:var(--muted);font-size:13px}
.ps-opts{display:grid;grid-template-columns:minmax(0,1fr);gap:8px}
.ps-opt{display:flex;gap:12px;align-items:flex-start;min-height:48px;padding:12px 14px;border:1px solid #CFC2AE;border-radius:14px;background:#fff;cursor:pointer}
.ps-opt input{margin:3px 0 0;width:18px;height:18px;accent-color:var(--olive);flex:none}
.ps-opt:has(input:checked){border-color:var(--olive);background:#F1F0E6}
.ps-opt .s{display:block;color:var(--muted);font-size:13px}
.ps-actions{display:flex;flex-wrap:wrap;gap:10px;justify-content:space-between;align-items:center;margin-top:26px}
.ps-saved{font-size:12.5px;color:var(--muted);display:inline-flex;gap:6px;align-items:center}
.ps-saved::before{content:'';width:6px;height:6px;border-radius:50%;background:var(--olive)}
.ps-callout{border-radius:16px;background:var(--sand);padding:14px 16px;font-size:14px;line-height:1.5;margin-top:18px}
.ps-callout.lock{background:#EFE8DC;border:1px dashed #BFAF96}
.ps-review{margin-top:18px;border-top:1px solid var(--line)}
.ps-review div{display:grid;grid-template-columns:minmax(0,1fr);gap:2px;padding:12px 0;border-bottom:1px solid var(--line)}
.ps-review dt{font-size:12.5px;color:var(--muted)}
.ps-review dd{margin:0;white-space:pre-wrap;word-break:break-word}
.ps-linkbtn{background:none;border:0;padding:0;font:inherit;color:var(--rust);text-decoration:underline;text-underline-offset:3px;cursor:pointer}
.ps-done{text-align:center;padding:24px 4px}
.ps-done .ref{display:inline-block;margin:16px 0;padding:10px 18px;border-radius:999px;background:var(--sand);font-family:'Marcellus',Georgia,serif;letter-spacing:.12em}

@media (min-width:720px){
  .ps-w{padding:0 40px}
  .ps-links{display:flex}
  .ps-burger,.ps-menu{display:none}
  .ps-hero .ps-w{padding-top:100px;padding-bottom:80px}
  .ps-sec{padding:110px 0}
  .ps-panel{padding:64px}
  .ps-cols{grid-template-columns:repeat(2,minmax(0,1fr));gap:0 56px}
  .ps-cards{grid-template-columns:repeat(3,minmax(0,1fr))}
  .ps-cards.two{grid-template-columns:repeat(2,minmax(0,1fr))}
  .ps-row .m{width:auto}
  .ps-detail{grid-template-columns:minmax(0,1fr) 340px;gap:56px}
  .ps-aside{position:sticky;top:64px}
  .ps-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
  .ps-grid .full{grid-column:1 / -1}
  .ps-opts.two{grid-template-columns:repeat(2,minmax(0,1fr))}
  .ps-card-form{padding:36px 40px}
  .ps-review div{grid-template-columns:220px minmax(0,1fr);gap:16px}
}
@media (prefers-reduced-motion:no-preference){
  .ps-btn{transition:transform .45s var(--ease),box-shadow .45s var(--ease),background .45s var(--ease)}
  .ps-btn:not([disabled]):hover{transform:translateY(-2px);box-shadow:0 12px 28px rgba(14,16,19,.18)}
  .ps-btn .ar{transition:transform .45s var(--ease)}.ps-btn:hover .ar{transform:translateX(4px)}
  .ps-links a::after,.ps-links button::after{transition:transform .5s var(--ease)}
  .ps-row{transition:padding .5s var(--ease),background .5s var(--ease)}
  .ps-row:hover{padding-left:14px;background:rgba(234,223,207,.5)}
  .ps-row .go{transition:background .45s var(--ease),color .45s var(--ease),transform .45s var(--ease)}
  .ps-row:hover .go{transform:rotate(-45deg)}
  .ps-track{animation:ps-slide 46s linear infinite}
  .ps-marquee:hover .ps-track{animation-play-state:paused}
  .ps-rise{animation:ps-rise .9s var(--ease) both}
  .ps-rise.d2{animation-delay:.12s}.ps-rise.d3{animation-delay:.24s}
  .ps-card-form{animation:ps-rise .5s var(--ease) both}
  .ps-steps .bar{transition:background .4s var(--ease)}
}
@keyframes ps-slide{to{transform:translateX(-50%)}}
@keyframes ps-rise{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
`
