/* =========================================================================
   MAIN.JS — Navigasi slide, transisi terarah, lightbox, count-up, reveal,
   progress bersegmen per-Bab, cursor glow.
   ========================================================================= */

/* ---------- SFX — sound effect navigasi & klik (Web Audio, sintesis, tanpa file audio) ---------- */
const SFX = (function(){
  let ctx, master;
  let muted = localStorage.getItem("ta_muted") === "1";

  function ensureCtx(){
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.16;
      master.connect(ctx.destination);
    }
    if (ctx.state === "suspended") ctx.resume();
    return true;
  }

  function tone(freqStart, freqEnd, dur, type, vol){
    if (muted || !ensureCtx()) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freqStart, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(freqEnd, 1), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(vol || 0.5, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain); gain.connect(master);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }

  return {
    click(){ tone(760, 540, 0.09, "triangle", 0.45); },
    next(){ tone(420, 820, 0.17, "sine", 0.5); },
    prev(){ tone(820, 420, 0.17, "sine", 0.5); },
    open(){ tone(480, 980, 0.15, "sine", 0.48); },
    close(){ tone(700, 280, 0.13, "sine", 0.42); },
    toggleMute(){
      muted = !muted;
      localStorage.setItem("ta_muted", muted ? "1" : "0");
      if (!muted) ensureCtx();
      return muted;
    },
    isMuted(){ return muted; }
  };
})();
window.SFX = SFX;

(function(){
  const slides = Array.from(document.querySelectorAll(".slide"));
  const total = slides.length;
  let current = 0;
  let lastDir = "next";

  const counterEl = document.getElementById("slideCounter");
  const progressTrack = document.getElementById("progressTrack");
  const sectionBadge = document.getElementById("sectionBadge");
  const tocList = document.getElementById("tocList");
  const tocOverlay = document.getElementById("tocOverlay");
  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightboxImg");
  const lightboxCap = document.getElementById("lightboxCap");

  /* ---------- Build segmented progress bar grouped by data-section ---------- */
  const groups = [];
  slides.forEach((s,i) => {
    const sec = s.dataset.section || "—";
    const last = groups[groups.length-1];
    if (last && last.sec === sec) last.count++;
    else groups.push({ sec, count:1, start:i });
  });
  groups.forEach(g => {
    const seg = document.createElement("div");
    seg.className = "progress-seg";
    seg.style.flex = g.count;
    seg.dataset.start = g.start;
    seg.dataset.end = g.start + g.count - 1;
    seg.innerHTML = `<div class="fill"></div>`;
    progressTrack.appendChild(seg);
  });
  const segEls = Array.from(progressTrack.querySelectorAll(".progress-seg"));

  /* ---------- Build Table of Contents ---------- */
  slides.forEach((s, i) => {
    s.dataset.index = i;
    const li = document.createElement("li");
    const sec = s.dataset.section || "";
    li.innerHTML = `<span class="toc-num">${String(i+1).padStart(2,"0")}</span>
                     <span class="toc-sec">${sec}</span>
                     <span class="toc-title">${s.dataset.title || ""}</span>`;
    li.addEventListener("click", () => { goTo(i); closeTOC(); });
    tocList.appendChild(li);
  });

  /* ---------- Count-up animation for [data-count] ---------- */
  function animateCounters(scopeEl){
    const els = scopeEl.querySelectorAll("[data-count]");
    els.forEach(el => {
      const target = parseFloat(el.dataset.count);
      const decimals = parseInt(el.dataset.decimals || "0", 10);
      const suffix = el.dataset.suffix || "";
      const prefix = el.dataset.prefix || "";
      const dur = 1100;
      const start = performance.now();
      function tick(now){
        const p = Math.min(1, (now-start)/dur);
        const eased = 1 - Math.pow(1-p, 3);
        const val = target * eased;
        el.textContent = prefix + val.toFixed(decimals).replace(".", ",") + suffix;
        if (p < 1) requestAnimationFrame(tick);
        else el.textContent = prefix + target.toFixed(decimals).replace(".", ",") + suffix;
      }
      requestAnimationFrame(tick);
    });
  }

  /* ---------- Staggered reveal of content blocks ---------- */
  function staggerReveal(slideEl){
    const sel = ".reveal-item, ul.bullet > li, .grid > .card, .grid > .stat, .eq-box, .fig-frame, .insight, .reaction, .table-wrap";
    const targets = Array.from(slideEl.querySelectorAll(sel)).filter(el => {
      // avoid double-wrapping nested matches (e.g. li inside a card already revealed)
      return !el.closest(".fig-frame") || el.classList.contains("fig-frame");
    });
    targets.forEach((el, i) => {
      el.classList.remove("show");
      el.classList.add("reveal-item");
      el.style.transitionDelay = Math.min(i * 55, 550) + "ms";
      // force reflow then show
      requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add("show")));
    });
  }

  function updateUI(){
    slides.forEach((s,i) => {
      s.classList.remove("enter-next","enter-prev");
      const isActive = i === current;
      s.classList.toggle("active", isActive);
      if (isActive) s.classList.add(lastDir === "next" ? "enter-next" : "enter-prev");
    });
    counterEl.textContent = `${String(current+1).padStart(2,"0")} / ${String(total).padStart(2,"0")}`;
    sectionBadge.textContent = slides[current].dataset.section || "";

    segEls.forEach(seg => {
      const start = parseInt(seg.dataset.start,10), end = parseInt(seg.dataset.end,10);
      const fill = seg.querySelector(".fill");
      if (current > end) fill.style.width = "100%";
      else if (current < start) fill.style.width = "0%";
      else fill.style.width = `${((current-start+1)/(end-start+1))*100}%`;
    });

    document.querySelectorAll(".toc-list li").forEach((li,i)=>li.classList.toggle("current", i===current));

    const activeSlide = slides[current];
    renderChartsIn(activeSlide);
    staggerReveal(activeSlide);
    animateCounters(activeSlide);

    if (typeof renderMathInElement === "function") {
      renderMathInElement(activeSlide, {
        delimiters: [
          {left:"$$", right:"$$", display:true},
          {left:"\\[", right:"\\]", display:true},
          {left:"$", right:"$", display:false},
          {left:"\\(", right:"\\)", display:false}
        ]
      });
    }
    history.replaceState(null, "", "#" + (current+1));
  }

  function goTo(i){
    if (i === current) return;
    lastDir = i > current ? "next" : "prev";
    SFX[lastDir]();
    current = Math.max(0, Math.min(total-1, i));
    updateUI();
  }
  function next(){ goTo(current+1); }
  function prev(){ goTo(current-1); }

  document.getElementById("btnNext").addEventListener("click", next);
  document.getElementById("btnPrev").addEventListener("click", prev);
  document.getElementById("btnMenu").addEventListener("click", () => { SFX.click(); toggleTOC(); });
  document.getElementById("btnFullscreen").addEventListener("click", () => {
    SFX.click();
    if(!document.fullscreenElement) document.documentElement.requestFullscreen().catch(()=>{});
    else document.exitFullscreen();
  });
  tocOverlay.addEventListener("click", (e) => { if(e.target === tocOverlay) closeTOC(); });
  document.getElementById("btnTocClose").addEventListener("click", () => { SFX.click(); closeTOC(); });

  /* ---------- Mute toggle ---------- */
  const btnMute = document.getElementById("btnMute");
  function refreshMuteLabel(){
    const m = SFX.isMuted();
    btnMute.textContent = m ? "🔇 Suara Mati (S)" : "🔊 Suara (S)";
    btnMute.classList.toggle("is-muted", m);
  }
  btnMute.addEventListener("click", () => { SFX.toggleMute(); if(!SFX.isMuted()) SFX.click(); refreshMuteLabel(); });
  refreshMuteLabel();

  function toggleTOC(){ tocOverlay.classList.toggle("show"); }
  function closeTOC(){ tocOverlay.classList.remove("show"); }

  /* ---------- Lightbox ---------- */
  window.openLightbox = function(imgEl){
    if (imgEl.closest(".fig-frame")?.classList.contains("fig-missing")) return;
    SFX.open();
    const src = imgEl.currentSrc || imgEl.src;
    lightboxImg.src = src;
    const fig = imgEl.closest("figure");
    const cap = fig ? fig.querySelector("figcaption") : null;
    lightboxCap.innerHTML = cap ? cap.innerHTML : "";
    lightbox.classList.add("show");
  };
  function closeLightbox(){ SFX.close(); lightbox.classList.remove("show"); lightboxImg.src=""; }
  document.getElementById("lightboxClose").addEventListener("click", closeLightbox);
  lightbox.addEventListener("click", (e) => { if (e.target === lightbox) closeLightbox(); });

  /* ---------- Panel sliding — perbesar grafik ---------- */
  const chartPanelOverlay = document.getElementById("chartPanelOverlay");
  const chartPanelTitle = document.getElementById("chartPanelTitle");

  window.openChartPanel = function(btnEl){
    const wrap = btnEl.closest(".chart-wrap");
    const canvas = wrap ? wrap.querySelector("canvas[data-chart]") : null;
    if (!canvas) return;
    SFX.open();
    const card = btnEl.closest(".card");
    const heading = card ? card.querySelector("h4") : null;
    const slideTitle = btnEl.closest(".slide")?.querySelector("h2.title");
    chartPanelTitle.textContent = (heading ? heading.textContent + " — " : "") + (slideTitle ? slideTitle.textContent : "Grafik");
    chartPanelOverlay.classList.add("show");
    requestAnimationFrame(() => {
      setTimeout(() => renderChartOnCanvas(canvas.dataset.chart, "chartPanelCanvas"), 200);
    });
  };
  function closeChartPanel(){ SFX.close(); chartPanelOverlay.classList.remove("show"); }
  document.getElementById("chartPanelClose").addEventListener("click", closeChartPanel);
  chartPanelOverlay.addEventListener("click", (e) => { if (e.target === chartPanelOverlay) closeChartPanel(); });

  window.addEventListener("keydown", (e) => {
    if (chartPanelOverlay.classList.contains("show")) {
      if (e.key === "Escape") closeChartPanel();
      return;
    }
    if (lightbox.classList.contains("show")) {
      if (e.key === "Escape") closeLightbox();
      return;
    }
    if (tocOverlay.classList.contains("show")) {
      if (e.key === "Escape") closeTOC();
      return;
    }
    if (["ArrowRight","PageDown"," ","Spacebar"].includes(e.key)) { e.preventDefault(); next(); }
    else if (["ArrowLeft","PageUp"].includes(e.key)) { e.preventDefault(); prev(); }
    else if (e.key.toLowerCase() === "m") { SFX.click(); toggleTOC(); }
    else if (e.key.toLowerCase() === "f") document.getElementById("btnFullscreen").click();
    else if (e.key.toLowerCase() === "s") document.getElementById("btnMute").click();
    else if (e.key === "Home") goTo(0);
    else if (e.key === "End") goTo(total-1);
  });

  /* ---------- Swipe support (mobile) ---------- */
  let touchX = null;
  window.addEventListener("touchstart", e => touchX = e.touches[0].clientX);
  window.addEventListener("touchend", e => {
    if(touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 60) { dx < 0 ? next() : prev(); }
    touchX = null;
  });

  /* ---------- Cursor spotlight glow ---------- */
  const glow = document.createElement("div");
  glow.className = "cursor-glow";
  document.body.appendChild(glow);
  let glowTimeout;
  window.addEventListener("mousemove", e => {
    glow.style.opacity = "1";
    glow.style.left = e.clientX + "px";
    glow.style.top = e.clientY + "px";
    clearTimeout(glowTimeout);
    glowTimeout = setTimeout(() => glow.style.opacity = "0", 1400);
  });

  /* ---------- Hash deep-link on load ---------- */
  const hash = parseInt(location.hash.replace("#",""), 10);
  if (!isNaN(hash) && hash >= 1 && hash <= total) current = hash - 1;

  /* ---------- Image placeholder fallback handler ---------- */
  window.imgFallback = function(imgEl){
    imgEl.style.display = "none";
    const frame = imgEl.closest(".fig-frame");
    if (frame) frame.classList.add("fig-missing");
  };

  updateUI();
})();
