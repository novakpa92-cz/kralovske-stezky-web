// Královské stezky 1.1-30 — šichta ve stříbrném dole jako hledání žíly (Pavel 14. 12.).
// Stěnu zná jen server: každý úder se ptá serveru, co je pod skálou. Nápovědy zvukem a vzhledem skály
// (zvoní = žíla hned vedle, vlhko = o pole dál, hlucho), tvrdý kámen na dva údery, pnutí stropu a výdřeva.
(() => {
  "use strict";
  const W = 960, H = 600;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const RUDA = {
    "Železná ruda": { c: "#9b4a2c", c2: "#d07a48", lesk: "rgba(255,170,120,0.8)" },
    "Uhlí": { c: "#151313", c2: "#3a3634", lesk: "rgba(210,220,255,0.85)" },
    "Stříbrná ruda": { c: "#6f747c", c2: "#c9ced6", lesk: "rgba(255,255,255,0.95)" },
  };

  function vytvor(host, o) {
    // o: { pozadi, hra, kop(r,c), podeprit(), konec(), sfx(n), en }
    const L = (cs, en) => (o.en ? en : cs);
    let hra = o.hra;
    const COLS = hra.sloupcu, ROWS = hra.radku;
    const T = Math.min(Math.floor(620 / COLS), Math.floor(430 / ROWS));
    const X0 = Math.round(W / 2 - COLS * T / 2), Y0 = 110;

    const cv = document.createElement("canvas");
    cv.className = "dl-platno";
    host.appendChild(cv);
    const lista = document.createElement("div");
    lista.className = "dl-lista";
    lista.innerHTML = `<button type="button" class="btn dl-v">🪵 ${L("Podepřít strop", "Prop the roof")}<small>${L("stojí 1 úder · V", "costs 1 swing · V")}</small></button>`
      + `<button type="button" class="btn dl-k">🚪 ${L("Ukončit šichtu", "End shift")}<small>Esc</small></button>`;
    host.appendChild(lista);
    const bV = lista.querySelector(".dl-v"), bK = lista.querySelector(".dl-k");
    const g = cv.getContext("2d");
    const bg = new Image(); bg.src = o.pozadi;
    let meritko = 1;
    function velikost() {
      const r = host.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.max(280, r.width), h = w * H / W;
      cv.style.width = w + "px"; cv.style.height = h + "px";
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      meritko = cv.width / W;
    }
    velikost();
    const ro = window.ResizeObserver ? new ResizeObserver(velikost) : null;
    if (ro) ro.observe(host);

    // pevný tvar kamenů podle polohy (stejný při každém překreslení)
    const hash = (a, b, c = 0) => { let x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return x - Math.floor(x); };
    const kamen = {};
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const body = [];
      for (let j = 0; j < 9; j++) { const a = j / 9 * 6.283, rr = 0.5 + hash(r, c, j) * 0.08; body.push([Math.cos(a) * rr * T, Math.sin(a) * rr * T * 0.92]); }
      const praskl = []; for (let j = 0; j < 3; j++) praskl.push([hash(c, r, j + 20) - 0.5, hash(r, c, j + 30) - 0.5]);
      kamen[r + "," + c] = { body, praskl, ton: 0.85 + hash(r, c, 40) * 0.3 };
    }

    const S = { mys: { x: W / 2, y: H / 2 }, lampa: { x: W / 2, y: H / 2 }, ceka: false, otres: 0, hlaska: "", hlaskaDo: 0, cas: 0,
      konec: false, vysledek: null, zaval: 0, castice: [], prach: [], posl: null, vrzal: 0 };
    const hlaska = (t, s = 2.4) => { S.hlaska = t; S.hlaskaDo = S.cas + s; };

    function bunka(x, y) {
      const c = Math.floor((x - X0) / T), r = Math.floor((y - Y0) / T);
      return r >= 0 && r < ROWS && c >= 0 && c < COLS ? { r, c } : null;
    }
    const stred = (r, c) => ({ x: X0 + c * T + T / 2, y: Y0 + r * T + T / 2 });
    const tvrdy = (r, c) => hra.tvrde.some((t) => t[0] === r && t[1] === c);

    function drt(x, y, barva, n = 14) {
      for (let i = 0; i < n; i++) S.castice.push({ x, y, vx: (Math.random() - 0.5) * 320, vy: -60 - Math.random() * 220, vel: 3 + Math.random() * 5, barva, z: 1 });
    }

    // ---------------------------------------------------------------- akce
    async function kopni(r, c) {
      if (S.ceka || S.konec || hra.konec) return;
      const p = hra.pole[r + "," + c];
      if (p && p.s === "r") return;
      S.ceka = true; S.otres = 9; S.posl = { r, c };
      o.sfx && o.sfx("uder");
      let x;
      try { x = await o.kop(r, c); } catch { S.ceka = false; return; }
      S.ceka = false;
      if (!x || !x.hra) return;
      hra = x.hra;
      const st = stred(r, c), co = x.co || {};
      if (co.udalost === "zila") { drt(st.x, st.y, RUDA[co.ruda]?.c2 || "#ccc", 22); o.sfx && o.sfx("mince"); hlaska(L("Žíla! ", "A vein! ") + co.ruda + "."); }
      else if (co.udalost === "prasklo") { drt(st.x, st.y, "#5d6470", 10); o.sfx && o.sfx("odrazeno"); hlaska(L("Tvrdý kámen jen praskl — ještě jeden úder.", "Hard rock only cracked — one more swing.")); }
      else if (co.udalost === "zvoni") { drt(st.x, st.y, "#8a8178"); o.sfx && o.sfx("kovadlina"); hlaska(L("Skála zvoní — žíla je hned vedle!", "The rock rings — a vein is right next to it!")); }
      else if (co.udalost === "vlhko") { drt(st.x, st.y, "#6b6258"); hlaska(L("Skála je vlhká a teplejší — žíla bude o kus dál.", "Damp, warmer rock — a vein is a little further.")); }
      else { drt(st.x, st.y, "#6b6258"); hlaska(L("Hluchá skála.", "Barren rock.")); }
      if (hra.pnuti >= hra.zaval * 0.7 && !hra.konec) { o.sfx && o.sfx("vrzani"); hlaska(L("Výdřeva praská! Podepři strop, nebo riskuj.", "The timbers creak! Prop the roof or risk it."), 2.6); }
      if (hra.konec) ukonci();
    }
    async function podeprit() {
      if (S.ceka || S.konec || hra.konec) return;
      S.ceka = true;
      try { const x = await o.podeprit(); if (x && x.hra) { hra = x.hra; o.sfx && o.sfx("kladivo"); hlaska(L("Zatloukl jsi vzpěru. Strop zase drží.", "You hammer in a prop. The roof holds.")); } }
      catch { /* chyba hlásí hra */ }
      S.ceka = false;
    }
    async function ukonci() {
      if (S.konec) return;
      S.konec = true;
      bV.disabled = true; bK.disabled = true;
      if (hra.konec === "zaval") { S.zaval = 1; o.sfx && o.sfx("tresk"); S.otres = 22; }
      await new Promise((ok) => setTimeout(ok, hra.konec === "zaval" ? 1400 : hra.konec ? 700 : 0));
      try { const x = await o.konec(); S.vysledek = x || { chyba: true }; if (x && x.hra) hra = x.hra; }
      catch { S.vysledek = { chyba: true }; }
    }

    // ---------------------------------------------------------------- ovládání
    const souradnice = (e) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; };
    cv.addEventListener("pointermove", (e) => { S.mys = souradnice(e); });
    cv.addEventListener("pointerdown", (e) => { e.preventDefault(); S.mys = souradnice(e); const b = bunka(S.mys.x, S.mys.y); if (b) kopni(b.r, b.c); });
    cv.addEventListener("contextmenu", (e) => e.preventDefault());
    bV.addEventListener("click", podeprit);
    bK.addEventListener("click", () => { if (!S.ceka) ukonci(); });
    const kd = (e) => {
      if (e.target.closest && e.target.closest("input,textarea")) return;
      if (e.code === "KeyV" && !e.repeat) podeprit();
      else if (e.code === "Escape" && !e.repeat && !S.ceka) ukonci();
    };
    window.addEventListener("keydown", kd);

    // ---------------------------------------------------------------- kreslení
    function pozadi() {
      if (bg.complete && bg.naturalWidth) {
        if (!pozadi.c) {
          const c = document.createElement("canvas"); c.width = W; c.height = H; const cg = c.getContext("2d");
          cg.filter = "blur(6px) brightness(0.35)";
          const s = Math.max(W / bg.naturalWidth, H / bg.naturalHeight);
          cg.drawImage(bg, W / 2 - bg.naturalWidth * s / 2, H / 2 - bg.naturalHeight * s / 2, bg.naturalWidth * s, bg.naturalHeight * s);
          pozadi.c = c;
        }
        g.drawImage(pozadi.c, 0, 0);
      } else { g.fillStyle = "#14110e"; g.fillRect(0, 0, W, H); }
    }
    function tramy() {
      const tr = (x, y, w, h) => { const gr = g.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, "#5a3a20"); gr.addColorStop(0.5, "#7a5230"); gr.addColorStop(1, "#4a2e18");
        g.fillStyle = gr; g.fillRect(x, y, w, h); g.strokeStyle = "rgba(30,15,5,0.6)"; g.lineWidth = 2; g.strokeRect(x, y, w, h);
        g.strokeStyle = "rgba(30,15,5,0.35)"; g.lineWidth = 1; for (let i = 1; i < 4; i++) { g.beginPath(); if (w > h) { g.moveTo(x, y + h * i / 4); g.lineTo(x + w, y + h * i / 4 + 2); } else { g.moveTo(x + w * i / 4, y); g.lineTo(x + w * i / 4 + 2, y + h); } g.stroke(); } };
      const vydrevy = Math.max(0, 1 - hra.pnuti / hra.zaval);
      const prohyb = (1 - vydrevy) * 10;
      tr(X0 - 46, Y0 - 34, 34, ROWS * T + 60);
      tr(X0 + COLS * T + 12, Y0 - 34, 34, ROWS * T + 60);
      g.save(); g.translate(0, prohyb * 0.5);
      tr(X0 - 64, Y0 - 56, COLS * T + 128, 30);
      g.restore();
    }
    function skala(r, c, svetlo) {
      const k = kamen[r + "," + c], st = stred(r, c), p = hra.pole[r + "," + c] || {}, tv = tvrdy(r, c);
      g.save(); g.translate(st.x, st.y);
      if (p.s === "r") {
        // vylámaná díra
        const gr = g.createRadialGradient(0, 0, 4, 0, 0, T * 0.5); gr.addColorStop(0, "#050404"); gr.addColorStop(1, "#1d1915");
        g.fillStyle = gr; g.beginPath(); k.body.forEach(([x, y], i) => (i ? g.lineTo(x * 0.95, y * 0.95) : g.moveTo(x * 0.95, y * 0.95))); g.closePath(); g.fill();
        g.strokeStyle = "rgba(120,105,90,0.45)"; g.lineWidth = 2; g.stroke();
        if (p.ruda) {
          const R = RUDA[p.ruda] || RUDA["Železná ruda"];
          for (let i = 0; i < 5; i++) {
            const a = hash(r, c, i + 50) * 6.283, d = hash(c, r, i + 60) * T * 0.16, vel = T * (0.09 + hash(r, c, i + 70) * 0.07);
            const gx = Math.cos(a) * d, gy = Math.sin(a) * d;
            const gg = g.createLinearGradient(gx - vel, gy - vel, gx + vel, gy + vel); gg.addColorStop(0, R.c2); gg.addColorStop(1, R.c);
            g.fillStyle = gg; g.beginPath(); g.moveTo(gx, gy - vel); g.lineTo(gx + vel, gy - vel * 0.2); g.lineTo(gx + vel * 0.5, gy + vel); g.lineTo(gx - vel * 0.8, gy + vel * 0.6); g.lineTo(gx - vel, gy - vel * 0.4); g.closePath(); g.fill();
          }
          for (let i = 0; i < 4; i++) { const tw = 0.5 + 0.5 * Math.sin(S.cas * 4 + i * 1.7 + r + c);
            g.fillStyle = R.lesk.replace(/[\d.]+\)$/, (tw * 0.9).toFixed(2) + ")"); const gx = (hash(r, c, i + 80) - 0.5) * T * 0.4, gy = (hash(c, r, i + 90) - 0.5) * T * 0.4;
            g.fillRect(gx - 1, gy - 1, 3, 3); }
        } else if (p.n === "zvoni") {
          const R = p.druh ? RUDA[p.druh] : null;
          for (let i = 0; i < 9; i++) { const tw = Math.max(0, Math.sin(S.cas * 5 + i * 2.3 + r * 3 + c));
            const a = hash(r, c, i + 100) * 6.283, d = T * (0.3 + hash(c, r, i + 110) * 0.12);
            g.fillStyle = R ? R.lesk.replace(/[\d.]+\)$/, tw.toFixed(2) + ")") : `rgba(255,236,170,${tw})`;
            const gx = Math.cos(a) * d, gy = Math.sin(a) * d; g.beginPath(); g.moveTo(gx, gy - 4 * tw); g.lineTo(gx + 1.2, gy); g.lineTo(gx, gy + 4 * tw); g.lineTo(gx - 1.2, gy); g.closePath(); g.fill(); }
          g.strokeStyle = "rgba(255,210,120,0.35)"; g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, T * 0.3, 0, 6.283); g.stroke();
        } else if (p.n === "vlhko") {
          g.fillStyle = "rgba(90,120,140,0.28)"; g.beginPath(); g.ellipse(0, T * 0.12, T * 0.28, T * 0.14, 0, 0, 6.283); g.fill();
          const kap = (S.cas * 0.8 + hash(r, c, 120)) % 1;
          g.fillStyle = `rgba(170,200,220,${0.8 - kap * 0.6})`; g.beginPath(); g.arc(T * 0.06, -T * 0.25 + kap * T * 0.35, 2.4, 0, 6.283); g.fill();
        }
      } else {
        // celý kámen
        const pr = p.s === "p";
        const z = tv ? [76, 82, 92] : [116, 102, 88];
        const gr = g.createLinearGradient(-T / 2, -T / 2, T / 2, T / 2);
        gr.addColorStop(0, `rgb(${z.map((v) => Math.round(v * k.ton * 1.25)).join(",")})`); gr.addColorStop(1, `rgb(${z.map((v) => Math.round(v * k.ton * 0.6)).join(",")})`);
        g.fillStyle = gr; g.beginPath(); k.body.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill();
        g.strokeStyle = "rgba(20,15,10,0.7)"; g.lineWidth = 2.5; g.stroke();
        g.fillStyle = "rgba(255,240,220,0.08)"; g.beginPath(); g.ellipse(-T * 0.12, -T * 0.16, T * 0.18, T * 0.08, -0.5, 0, 6.283); g.fill();
        if (tv) { g.strokeStyle = "rgba(225,230,240,0.55)"; g.lineWidth = 2; g.beginPath(); g.moveTo(-T * 0.3, T * 0.05); g.quadraticCurveTo(0, -T * 0.12, T * 0.28, T * 0.12); g.stroke();
          g.lineWidth = 1; g.beginPath(); g.moveTo(-T * 0.2, T * 0.2); g.lineTo(T * 0.12, T * 0.26); g.stroke(); }
        g.strokeStyle = "rgba(15,10,5,0.55)"; g.lineWidth = 1.2;
        k.praskl.forEach(([a, b]) => { g.beginPath(); g.moveTo(a * T * 0.5, b * T * 0.5); g.lineTo(a * T * 0.2 + b * 8, b * T * 0.2 - a * 8); g.stroke(); });
        if (pr) { g.strokeStyle = "rgba(10,6,3,0.9)"; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-T * 0.32, -T * 0.25); g.lineTo(-T * 0.05, -T * 0.02); g.lineTo(-T * 0.12, T * 0.15); g.lineTo(T * 0.1, T * 0.3);
          g.moveTo(-T * 0.05, -T * 0.02); g.lineTo(T * 0.3, -T * 0.12); g.stroke(); }
      }
      g.restore();
      // tma podle kahanu
      const d = Math.hypot(st.x - S.lampa.x, st.y - S.lampa.y);
      const tma = clamp((d - T * 1.2) / (T * 3.2), 0, 0.78) * (1 - svetlo);
      if (tma > 0.01) { g.fillStyle = `rgba(6,4,3,${tma})`; g.fillRect(X0 + c * T, Y0 + r * T, T, T); }
    }
    function kurzor() {
      const b = bunka(S.mys.x, S.mys.y);
      if (!b || S.konec) return;
      const p = hra.pole[b.r + "," + b.c];
      if (p && p.s === "r") return;
      g.strokeStyle = S.ceka ? "rgba(255,255,255,0.25)" : "rgba(255,214,130,0.85)"; g.lineWidth = 3;
      g.strokeRect(X0 + b.c * T + 4, Y0 + b.r * T + 4, T - 8, T - 8);
    }
    function hud() {
      g.fillStyle = "rgba(0,0,0,0.6)"; g.fillRect(0, 0, W, 50);
      g.font = "600 17px Georgia, serif"; g.textAlign = "left"; g.fillStyle = "#f3e6d0";
      const zb = Math.max(0, hra.uderu - hra.udery);
      g.fillText("⛏ " + L("Údery: ", "Swings: ") + zb + " / " + hra.uderu, 18, 31);
      g.fillText(L("Žíly: ", "Veins: ") + hra.nalezeno.length + " / " + hra.zil, 220, 31);
      hra.nalezeno.forEach((d, i) => { const R = RUDA[d] || RUDA["Železná ruda"]; g.fillStyle = R.c2; g.beginPath(); g.arc(330 + i * 20, 25, 7, 0, 6.283); g.fill(); g.strokeStyle = "#000"; g.lineWidth = 1; g.stroke(); });
      // strop
      const x = W - 330, w = 300, pn = clamp(hra.pnuti / hra.zaval, 0, 1);
      g.fillStyle = "#f3e6d0"; g.fillText(L("Strop", "Roof"), x - 60, 31);
      g.fillStyle = "#2c2520"; g.fillRect(x, 20, w, 14);
      const gr = g.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, "#6a8a4a"); gr.addColorStop(0.6, "#d6a23a"); gr.addColorStop(1, "#c0392b");
      g.fillStyle = gr; g.fillRect(x, 20, w * pn, 14);
      g.strokeStyle = "rgba(255,255,255,0.3)"; g.strokeRect(x, 20, w, 14);
      if (S.hlaska && S.cas < S.hlaskaDo && !S.konec) {
        g.font = "700 20px Georgia, serif"; g.textAlign = "center";
        const tw = g.measureText(S.hlaska).width; g.fillStyle = "rgba(0,0,0,0.65)"; g.fillRect(W / 2 - tw / 2 - 14, 60, tw + 28, 34);
        g.fillStyle = "#ffd890"; g.fillText(S.hlaska, W / 2, 84);
      }
    }
    function castice(dt) {
      // prach ze stropu podle pnutí
      const pn = hra.pnuti / hra.zaval;
      if (!S.konec && Math.random() < dt * (pn * pn * 14)) S.prach.push({ x: X0 + Math.random() * COLS * T, y: Y0 - 26, vy: 40 + Math.random() * 60, z: 1 });
      if (S.zaval > 0) for (let i = 0; i < 3; i++) S.castice.push({ x: X0 + Math.random() * COLS * T, y: Y0 - 30, vx: (Math.random() - 0.5) * 60, vy: 60 + Math.random() * 120, vel: 8 + Math.random() * 16, barva: "#5a5048", z: 1.4 });
      for (const p of S.prach) { p.y += p.vy * dt; p.z -= dt * 0.5; }
      for (const p of S.castice) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 600 * dt; p.z -= dt * 1.2; }
      S.prach = S.prach.filter((p) => p.z > 0 && p.y < H); S.castice = S.castice.filter((p) => p.z > 0 && p.y < H + 20);
      for (const p of S.prach) { g.fillStyle = `rgba(190,175,150,${p.z * 0.5})`; g.fillRect(p.x, p.y, 2, 2); }
      for (const p of S.castice) { g.globalAlpha = clamp(p.z, 0, 1); g.fillStyle = p.barva; g.fillRect(p.x, p.y, p.vel, p.vel * 0.8); }
      g.globalAlpha = 1;
    }
    function zavrecna() {
      if (!S.konec) return;
      g.fillStyle = S.zaval ? "rgba(20,14,10,0.78)" : "rgba(10,8,6,0.7)"; g.fillRect(0, 0, W, H);
      g.textAlign = "center"; g.fillStyle = "#f3e6d0"; g.font = "700 30px Georgia, serif";
      const v = S.vysledek;
      if (!v) { g.fillText(hra.konec === "zaval" ? L("Strop povolil!", "The roof gives way!") : L("Vynášíš rudu ze štoly…", "Hauling the ore out…"), W / 2, H / 2); return; }
      if (v.chyba) { g.fillText(L("Nepovedlo se — zkus to znovu.", "Something went wrong."), W / 2, H / 2); return; }
      g.fillText(hra.konec === "zaval" ? L("Zával!", "Cave-in!") : hra.konec === "vse" ? L("Všechny žíly vytěžené", "All veins mined") : L("Konec šichty", "Shift over"), W / 2, H / 2 - 40);
      g.font = "18px Georgia, serif"; zalom(v.text || "", W / 2, H / 2 + 4, W - 180, 26);
    }
    function zalom(t, x, y, mw, lh) {
      const s = t.split(" "); let r = "";
      for (const w of s) { if (g.measureText(r + w).width > mw && r) { g.fillText(r.trim(), x, y); y += lh; r = ""; } r += w + " "; }
      if (r.trim()) g.fillText(r.trim(), x, y);
    }
    function odhal() {   // po konci ukáž, kde žíly byly
      if (!S.konec || !hra.zily_vse) return;
      for (const z of hra.zily_vse) if (!z.v) {
        const st = stred(z.r, z.c), R = RUDA[z.druh] || RUDA["Železná ruda"];
        g.strokeStyle = R.c2; g.setLineDash([5, 4]); g.lineWidth = 2; g.strokeRect(st.x - T / 2 + 6, st.y - T / 2 + 6, T - 12, T - 12); g.setLineDash([]);
      }
    }

    // ---------------------------------------------------------------- smyčka
    let posl = performance.now(), bezi = true;
    function smycka(now) {
      if (!bezi) return;
      const dt = Math.min(0.1, (now - posl) / 1000); posl = now; S.cas += dt;
      const cil = S.posl && !bunka(S.mys.x, S.mys.y) ? stred(S.posl.r, S.posl.c) : S.mys;
      S.lampa.x += (cil.x - S.lampa.x) * Math.min(1, dt * 6); S.lampa.y += (cil.y - S.lampa.y) * Math.min(1, dt * 6);
      bV.disabled = S.konec || !!hra.konec || hra.pnuti <= 0 || hra.udery + 1 >= hra.uderu;
      g.setTransform(meritko, 0, 0, meritko, 0, 0);
      pozadi();
      if (S.otres > 0.3) { g.translate((Math.random() - 0.5) * S.otres, (Math.random() - 0.5) * S.otres); S.otres *= Math.pow(0.02, dt); }
      g.fillStyle = "#17120e"; g.fillRect(X0 - 12, Y0 - 12, COLS * T + 24, ROWS * T + 24);
      const svetlo = S.konec ? 1 : 0;
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) skala(r, c, svetlo);
      // záře kahanu
      const kg = g.createRadialGradient(S.lampa.x, S.lampa.y, 10, S.lampa.x, S.lampa.y, T * 2.4);
      kg.addColorStop(0, "rgba(255,190,110,0.16)"); kg.addColorStop(1, "rgba(255,170,90,0)");
      g.fillStyle = kg; g.fillRect(X0, Y0, COLS * T, ROWS * T);
      tramy(); kurzor(); odhal(); castice(dt);
      g.setTransform(meritko, 0, 0, meritko, 0, 0);
      hud(); zavrecna();
      requestAnimationFrame(smycka);
    }
    requestAnimationFrame(smycka);
    if (hra.konec) ukonci();

    return {
      stav: () => ({ hra, S }),
      znic() { bezi = false; window.removeEventListener("keydown", kd); if (ro) ro.disconnect(); cv.remove(); lista.remove(); },
    };
  }
  window.KSDul = { vytvor };
})();
