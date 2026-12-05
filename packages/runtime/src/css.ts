/** All storefront CSS, injected once. Kept tiny; every rule is namespaced with fe-. */
export const CSS = `
.fe-fx{position:fixed;inset:0;pointer-events:none;z-index:999;contain:strict;overflow:hidden}
.fe-fx>canvas{position:absolute;inset:0;width:100%;height:100%}
.fe-pg{position:absolute;top:0;left:0;width:0;height:0;pointer-events:none;z-index:999}
.fe-pg>*,.fe-fx>div{position:absolute;left:0;top:0;pointer-events:none;contain:layout style}
.fe-pg>div:not([style]),.fe-fx>div:not([style]){display:none}
.fe-in .fe-fx,.fe-in .fe-ui{position:absolute}
.fe-fx,.fe-pg{transition:opacity .2s}
.fe-hide{opacity:0!important;visibility:hidden}
.fe-pg svg,.fe-fx svg{display:block;overflow:visible}
.fe-cn img{width:100%;height:100%;object-fit:contain}
.fe-tw{animation:fe-tw 2.4s steps(6) infinite alternate}
@keyframes fe-tw{to{opacity:.3}}
.fe-paused .fe-tw,.fe-static .fe-tw{animation:none}
@media (prefers-reduced-motion:reduce){.fe-tw{animation:none}}
.fe-ui{position:fixed;inset:auto 0 0 0;height:0;z-index:1000;pointer-events:none;font-family:inherit}
.fe-ctl{position:absolute;left:12px;bottom:12px;display:flex;gap:6px;align-items:center;pointer-events:auto}
.fe-ctl button,.fe-bar button{font:inherit;cursor:pointer;color:inherit}
.fe-btn{width:32px;height:32px;padding:0;border-radius:50%;border:1px solid rgba(0,0,0,.2);background:rgba(255,255,255,.94);color:#111!important;display:grid;place-items:center;box-shadow:0 1px 4px rgba(0,0,0,.15)}
.fe-btn svg{width:14px;height:14px}
.fe-ctl .fe-credit{font-size:11px;line-height:1;color:#333;background:rgba(255,255,255,.9);padding:4px 7px;border-radius:10px;max-height:24px;box-sizing:border-box;white-space:nowrap}
.fe-btn:focus-visible,.fe-bar :focus-visible{outline:2px solid #005bd3;outline-offset:2px}
.fe-sr{position:absolute!important;width:1px!important;height:1px!important;overflow:hidden!important;clip:rect(0 0 0 0)!important;white-space:nowrap!important}
.fe-bar{position:absolute;left:50%;bottom:16px;transform:translateX(-50%);pointer-events:auto;width:max-content;max-width:min(600px,calc(100vw - 104px));display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;justify-content:center;padding:10px 40px 10px 16px;border-radius:12px;font-size:14px;line-height:1.35;font-weight:600;box-shadow:0 8px 28px rgba(0,0,0,.2)}
.fe-bar a{color:inherit;text-decoration:underline}
.fe-cd{font-variant-numeric:tabular-nums;white-space:nowrap}
.fe-code{border:1.5px dashed currentColor;background:transparent;border-radius:6px;padding:3px 8px;font-weight:700;letter-spacing:.04em}
.fe-x{position:absolute;right:8px;top:50%;transform:translateY(-50%);width:26px;height:26px;border:0;background:transparent;font-size:18px;line-height:1}
.fe-rb{width:150px;height:150px;overflow:hidden}
.fe-rb>div{position:absolute;top:34px;left:-44px;width:210px;transform:rotate(-45deg);text-align:center;padding:6px 0;font-size:12px;line-height:1.25;font-weight:700;letter-spacing:.03em;box-shadow:0 3px 10px rgba(0,0,0,.2)}
.fe-rb.fe-r{transform:scaleX(-1)}.fe-rb.fe-r>div>*{display:block;transform:scaleX(-1)}
.fe-bd{padding:4px 9px;border-radius:999px;font-size:12px;line-height:1.2;font-weight:700;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,.15)}
`;

export function injectCss(doc: Document = document, id = "festoon-css", css = CSS): void {
  if (!css || doc.getElementById(id)) return;
  const s = doc.createElement("style");
  s.id = id;
  s.textContent = css.replace(/\n/g, "");
  doc.head.appendChild(s);
}
