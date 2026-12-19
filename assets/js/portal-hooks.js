(() => {
  const sequence = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
  let matched = 0;
  let overlay;

  function setBossScreen(open) {
    if (open) {
      if (overlay) return;
      overlay = document.createElement("section");
      overlay.className = "boss-screen";
      overlay.setAttribute("role", "dialog");
      overlay.setAttribute("aria-label", "Study notes");
      overlay.innerHTML = '<header><strong>Study notes</strong><span>Personal workspace</span></header><main><h1>Today&#39;s notes</h1><p>Tasks to finish</p><table><tr><th>Topic</th><th>Status</th></tr><tr><td>Game collection</td><td>In progress</td></tr><tr><td>Take a short break</td><td>Any time</td></tr></table><button type="button">Return to Playground (Esc)</button></main>';
      overlay.querySelector("button").addEventListener("click", () => setBossScreen(false));
      document.body.append(overlay);
      document.dispatchEvent(new CustomEvent("portal:bosskey-open"));
    } else if (overlay) {
      overlay.remove();
      overlay = null;
      document.dispatchEvent(new CustomEvent("portal:bosskey-close"));
    }
  }

  const style = document.createElement("style");
  style.textContent = `
    .boss-screen{position:fixed;z-index:10000;inset:0;background:#f4f6f8;color:#18212b;font:14px/1.5 system-ui,sans-serif}
    .boss-screen header{display:flex;justify-content:space-between;padding:18px 5vw;background:#fff;border-bottom:1px solid #dfe4ea}
    .boss-screen main{max-width:780px;margin:9vh auto;padding:24px;background:#fff;border:1px solid #e1e6ed;border-radius:12px}
    .boss-screen h1{font-size:24px}.boss-screen table{width:100%;margin:20px 0;border-collapse:collapse}
    .boss-screen th,.boss-screen td{padding:10px;border:1px solid #e1e6ed;text-align:left}
    .boss-screen button{padding:9px 13px;border:0;border-radius:8px;background:#16243a;color:white;cursor:pointer}
    html.retro-mode body{filter:saturate(1.3) contrast(1.05)}
    html.retro-mode body:after{position:fixed;z-index:9000;inset:0;content:"";pointer-events:none;background:repeating-linear-gradient(transparent 0 3px,rgba(0,0,0,.1) 4px);mix-blend-mode:multiply}
  `;
  document.head.append(style);

  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && overlay) {
      event.preventDefault();
      setBossScreen(false);
      return;
    }
    if (/INPUT|TEXTAREA|SELECT/.test(event.target?.tagName || "")) return;
    if (event.key === "~" && !event.shiftKey) {
      setBossScreen(!overlay);
      return;
    }
    if (event.key === sequence[matched] || event.key.toLowerCase() === sequence[matched]) {
      matched += 1;
      if (matched === sequence.length) {
        document.documentElement.classList.toggle("retro-mode");
        matched = 0;
      }
    } else {
      matched = event.key === sequence[0] ? 1 : 0;
    }
  });
})();
