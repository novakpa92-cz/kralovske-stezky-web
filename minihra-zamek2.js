// Královské stezky 1.1-26 — páčení zámku natáčením šperháku (Pavel 14. 12.: předělat minihry, styl jako ve Skyrimu).
// Plátno 2D: telefon i počítač. Šperhák natočíš do úhlu, napínákem otočíš válečkem. Server řekne, jak daleko se pootočil
// (blízko = dál) a jestli kolík zapadl; úhel kolíku prohlížeč nezná.
(() => {
  "use strict";
  const W = 600, H = 600, CX = 300, CY = 300;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rad = (d) => d * Math.PI / 180;
  const BARVA = { hot: "#ff5a3c", warm: "#f0a23a", cold: "#6fb3e8" };

  function vytvor(host, o) {
    // o: { zkus(uhel), sfx(n), zprava(t), en }
    const cv = document.createElement("canvas");
    cv.className = "zk2-platno";
    host.appendChild(cv);
    const g = cv.getContext("2d");
    let meritko = 1;
    function velikost() {
      const r = host.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.max(240, Math.min(r.width, 520));
      cv.style.width = w + "px"; cv.style.height = w + "px";
      cv.width = Math.round(w * dpr); cv.height = Math.round(w * dpr);
      meritko = cv.width / W;
    }
    velikost();
    const ro = window.ResizeObserver ? new ResizeObserver(velikost) : null;
    if (ro) ro.observe(host);

    const st = {
      uhel: 0, valec: 0, cil: 0, stav: "klid",   // klid | tlak (čeká na server) | otaci | odpor | cvak | praskl
      do: 0, otres: 0, z: null, poslN: 0, drz: false, klavesy: {}, prasklT: 0, cvakT: 0, konec: false,
    };

    // ---------------------------------------------------------------- ovládání
    function uhelZBodu(e) {
      const r = cv.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width * W - CX, y = (e.clientY - r.top) / r.height * H - CY;
      return clamp(Math.atan2(x, -y) * 180 / Math.PI, -90, 90);
    }
    let tahne = false;
    cv.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      try { cv.setPointerCapture(e.pointerId); } catch { /* starší prohlížeč */ }
      if (e.pointerType === "mouse") { if (e.button === 0) otoc(); }
      else { tahne = true; if (st.stav === "klid") st.uhel = uhelZBodu(e); }
    });
    cv.addEventListener("pointermove", (e) => {
      if (st.stav !== "klid") return;
      if (e.pointerType === "mouse" || tahne) st.uhel = uhelZBodu(e);
    });
    const pust = (e) => { tahne = false; if (!e || e.pointerType === "mouse") povol(); };
    cv.addEventListener("pointerup", pust);
    cv.addEventListener("pointercancel", () => { tahne = false; povol(); });
    cv.addEventListener("contextmenu", (e) => e.preventDefault());
    const kd = (e) => {
      if (e.target.closest && e.target.closest("input,textarea,select")) return;
      if (e.code === "Space") { e.preventDefault(); if (!e.repeat) otoc(); }
      if (/Arrow(Left|Right)|Key[AD]/.test(e.code)) { e.preventDefault(); st.klavesy[e.code] = true; }
    };
    const ku = (e) => { if (e.code === "Space") { e.preventDefault(); povol(); } st.klavesy[e.code] = false; };
    window.addEventListener("keydown", kd);
    window.addEventListener("keyup", ku);

    function otoc() {
      if (st.stav !== "klid" || st.konec || !st.z) return;
      if (st.z.picks <= 0) { o.zprava && o.zprava(o.en ? "You have no lockpicks left." : "Došly ti šperháky."); return; }
      st.drz = true; st.stav = "tlak"; st.cil = 8; st.do = performance.now() + 4000;
      o.sfx && o.sfx("zamek-napeti");
      o.zkus && o.zkus(Math.round(st.uhel * 10) / 10);
    }
    function povol() {
      st.drz = false;
      if (st.stav === "odpor" || st.stav === "otaci") st.stav = "zpet";
    }

    // ---------------------------------------------------------------- odpověď serveru
    function update(z) {
      const prvni = !st.z;
      st.z = z;
      const p = (z.uhel && z.uhel.posl) || {};
      if (prvni) { st.poslN = p.n || 0; return; }
      if ((p.n || 0) !== st.poslN) {
        st.poslN = p.n || 0;
        st.cil = 90 * (p.ot || 0);
        if (p.ok) { st.stav = "otaci"; st.cvak = true; }
        else { st.stav = "otaci"; st.cvak = false; st.prask = !!z.broke; }
      }
    }

    // ---------------------------------------------------------------- krok
    function krok(dt, ted) {
      if (st.stav === "klid") {
        const k = st.klavesy;
        if (k.ArrowLeft || k.KeyA) st.uhel = clamp(st.uhel - 55 * dt, -90, 90);
        if (k.ArrowRight || k.KeyD) st.uhel = clamp(st.uhel + 55 * dt, -90, 90);
        st.valec = Math.max(0, st.valec - 220 * dt);
      } else if (st.stav === "tlak") {
        st.valec = Math.min(st.cil, st.valec + 40 * dt);
        if (ted > st.do) st.stav = "zpet";                 // server neodpověděl
      } else if (st.stav === "otaci") {
        st.valec = Math.min(st.cil, st.valec + 160 * dt);
        if (st.valec >= st.cil - 0.5) {
          if (st.cvak) { st.stav = "cvak"; st.cvakT = ted; o.sfx && o.sfx(st.z && st.z.done && st.z.done.length >= st.z.pins ? "zamek-otevrit" : "zamek-cvak"); }
          else { st.stav = "odpor"; st.otres = 0.55; o.sfx && o.sfx("zamek-skrip"); }
        }
      } else if (st.stav === "odpor") {
        st.otres -= dt;
        if (st.otres <= 0) {
          if (st.prask) { st.stav = "praskl"; st.prasklT = ted; st.prask = false; o.sfx && o.sfx("zamek-praskl"); }
          else if (!st.drz) st.stav = "zpet";
        }
      } else if (st.stav === "praskl") {
        if (ted - st.prasklT > 900) st.stav = "zpet";
      } else if (st.stav === "cvak") {
        if (ted - st.cvakT > 700) st.stav = "zpet";
      }
      if (st.stav === "zpet") {
        st.valec = Math.max(0, st.valec - 260 * dt);
        if (st.valec <= 0) st.stav = "klid";
      }
    }

    // ---------------------------------------------------------------- kresba
    function nyt(x, y) { g.fillStyle = "#5a4a32"; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); g.fillStyle = "#a88c5c"; g.beginPath(); g.arc(x - 2, y - 2, 4, 0, 7); g.fill(); }
    function kresli(ted) {
      g.setTransform(meritko, 0, 0, meritko, 0, 0);
      g.clearRect(0, 0, W, H);
      // železná deska
      const deska = g.createRadialGradient(CX - 60, CY - 80, 40, CX, CY, 290);
      deska.addColorStop(0, "#4b4f52"); deska.addColorStop(0.7, "#2c2f31"); deska.addColorStop(1, "#17191a");
      g.fillStyle = deska; g.beginPath(); g.arc(CX, CY, 285, 0, 7); g.fill();
      g.strokeStyle = "#7a6a48"; g.lineWidth = 10; g.beginPath(); g.arc(CX, CY, 280, 0, 7); g.stroke();
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + 0.2; nyt(CX + Math.cos(a) * 252, CY + Math.sin(a) * 252); }
      // stupnice nahoře: nápověda (výseč) a dřívější pokusy
      const z = st.z || {}, U = z.uhel || {};
      if (U.hint) {
        g.strokeStyle = "rgba(232,194,122,0.35)"; g.lineWidth = 26;
        g.beginPath(); g.arc(CX, CY, 212, rad(U.hint[0] - 90), rad(U.hint[1] - 90)); g.stroke();
      }
      g.strokeStyle = "rgba(255,255,255,0.18)"; g.lineWidth = 2;
      for (let d = -90; d <= 90; d += 10) {
        const a = rad(d - 90), r1 = d % 30 === 0 ? 196 : 202;
        g.beginPath(); g.moveTo(CX + Math.cos(a) * r1, CY + Math.sin(a) * r1); g.lineTo(CX + Math.cos(a) * 224, CY + Math.sin(a) * 224); g.stroke();
      }
      for (const t of U.zkousky || []) {
        const a = rad(t.u - 90);
        g.fillStyle = BARVA[t.f] || "#999";
        g.beginPath(); g.arc(CX + Math.cos(a) * 236, CY + Math.sin(a) * 236, 7, 0, 7); g.fill();
      }
      // váleček s klíčovou dírkou
      const otres = st.stav === "odpor" ? (Math.random() - 0.5) * 3 : 0;
      g.save(); g.translate(CX, CY); g.rotate(rad(st.valec + otres));
      const v = g.createRadialGradient(-20, -25, 10, 0, 0, 120);
      v.addColorStop(0, "#c9a861"); v.addColorStop(0.6, "#8a6d35"); v.addColorStop(1, "#4d3a18");
      g.fillStyle = v; g.beginPath(); g.arc(0, 0, 118, 0, 7); g.fill();
      g.strokeStyle = "#3a2a10"; g.lineWidth = 6; g.stroke();
      g.fillStyle = "#0b0907"; g.beginPath(); g.arc(0, -40, 22, 0, 7); g.fill(); g.fillRect(-11, -40, 22, 80);
      // napínák dole
      g.fillStyle = "#9aa0a4"; g.fillRect(-7, 34, 14, 150); g.fillRect(-7, 170, 60, 14);
      g.restore();
      // šperhák
      if (st.stav !== "praskl" || ted - st.prasklT < 120) {
        const a = rad(st.uhel + st.valec + (st.stav === "odpor" ? (Math.random() - 0.5) * 7 : 0));
        g.save(); g.translate(CX, CY); g.rotate(a);
        const gr = g.createLinearGradient(-5, 0, 5, 0); gr.addColorStop(0, "#f4f4f4"); gr.addColorStop(1, "#8c9296");
        g.fillStyle = gr; g.fillRect(-4, -262, 8, 262);
        g.fillStyle = "#6b4a2a"; g.fillRect(-9, -292, 18, 40);
        g.restore();
      } else {
        const a = rad(st.uhel + st.valec), k = (ted - st.prasklT) / 900;
        g.save(); g.translate(CX, CY); g.rotate(a);
        g.fillStyle = "#c0c4c7"; g.fillRect(-4, -60, 8, 60);
        g.translate(0, -60 - k * 80); g.rotate(k * 2.5); g.globalAlpha = 1 - k;
        g.fillStyle = "#c0c4c7"; g.fillRect(-4, -200, 8, 200);
        g.restore();
      }
      // kolíky
      const pins = z.pins || 0, hot = (z.done || []).length;
      for (let i = 0; i < pins; i++) {
        const x = CX - (pins - 1) * 22 + i * 44, y = H - 44;
        g.fillStyle = i < hot ? "#e8c27a" : i === hot ? "#c0c4c7" : "#3b3f42";
        g.fillRect(x - 9, y - 18, 18, 36);
        g.strokeStyle = "#111"; g.lineWidth = 2; g.strokeRect(x - 9, y - 18, 18, 36);
      }
      if (st.stav === "cvak") {
        g.fillStyle = `rgba(255,220,120,${1 - (ted - st.cvakT) / 700})`; g.font = "bold 46px Georgia, serif"; g.textAlign = "center";
        g.fillText(o.en ? "click!" : "cvak!", CX, CY - 150);
      }
    }
    let posl = performance.now(), raf = 0;
    function smycka(ted) {
      const dt = Math.min(0.05, (ted - posl) / 1000); posl = ted;
      krok(dt, ted); kresli(ted);
      raf = requestAnimationFrame(smycka);
    }
    raf = requestAnimationFrame(smycka);
    function znic() {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", kd); window.removeEventListener("keyup", ku);
      if (ro) ro.disconnect();
      cv.remove();
    }
    return { update, znic, otoc, povol, konec: () => { st.konec = true; } };
  }
  window.KSZamek2 = { vytvor };
})();
