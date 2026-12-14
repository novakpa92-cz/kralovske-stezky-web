// Královské stezky 1.1-29 — pečení masa na rožni jako živá minihra (Pavel 14. 12.).
// Udržuj žár (rozfoukat), otáčej maso, při skápnutém tuku rožeň zvedni, sejmi ho dozlatova.
// Výpočet pečení je krokový a stejný jako na serveru (home.pec_simuluj) — server si ho z časů akcí přepočítá sám.
(() => {
  "use strict";
  const W = 960, H = 540;
  const OH = { x: 480, y: 470 };          // střed ohniště
  const ROZEN_Y = 290;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function barvaMasa(v) {
    if (v <= 100) { const t = v / 100; return [Math.round(196 - 52 * t), Math.round(62 + 18 * t), Math.round(70 - 46 * t)]; }
    const t = Math.min(1, (v - 100) / 40);
    return [Math.round(144 - 118 * t), Math.round(80 - 58 * t), Math.round(24 - 6 * t)];
  }
  const rgb = (c, k = 1) => `rgb(${Math.round(c[0] * k)},${Math.round(c[1] * k)},${Math.round(c[2] * k)})`;

  function vytvor(host, o) {
    // o: { pozadi, par, kolik, sfx(n), konec(akce, konec) → Promise, en }
    const P = o.par, DT = P.dt;
    const L = (cs, en) => (o.en ? en : cs);
    const cv = document.createElement("canvas");
    cv.className = "pc-platno";
    host.appendChild(cv);
    const lista = document.createElement("div");
    lista.className = "pc-lista";
    lista.innerHTML = `<button type="button" class="btn pc-f">🔥 ${L("Rozfoukat", "Stoke")}<small>${L("mezerník", "space")}</small></button>`
      + `<button type="button" class="btn pc-o">🔄 ${L("Otočit", "Flip")}<small>F</small></button>`
      + `<button type="button" class="btn pc-z">✋ ${L("Zvednout (drž)", "Lift (hold)")}<small>W / ↑</small></button>`
      + `<button type="button" class="btn primary pc-s">🍖 ${L("Sejmout", "Take off")}<small>Enter</small></button>`;
    host.appendChild(lista);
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

    let sem = 7;
    const rnd = () => ((sem = (sem * 16807) % 2147483647) / 2147483647);

    // ---------------------------------------------------------------- simulace (shodná se serverem)
    const ud = {};
    for (const u of P.udalosti) (ud[Math.round(u.t / DT)] ||= []).push(u);
    const S = { k: 0, zar: P.zar, spod: 0, vrch: 0, zved: false, plamenDo: -1, poslF: -99, fronta: [], akce: [],
      konec: false, odeslano: false, vysledek: null, otoc: 0, zvedA: 0, hlaska: "", hlaskaDo: 0, vitr: 0, vitrCil: 0 };
    const kroku = Math.round(P.max / DT);
    function zaznam(co) {
      if (S.konec) return;
      if (co === "f" && S.k - S.poslF < 5) return;      // stejný limit jako server
      S.fronta.push(co);
    }
    function krokSim() {
      const k = S.k;
      for (const co of S.fronta) {
        S.akce.push([Math.round(k * DT * 100) / 100, co]);
        if (co === "f" && k - S.poslF >= 5) { S.zar = Math.min(100, S.zar + P.foukni); S.poslF = k; jiskry(12); o.sfx && o.sfx("foukani"); }
        else if (co === "o") { const t = S.spod; S.spod = S.vrch; S.vrch = t; S.otoc = 1; jiskry(5); }
        else if (co === "z") S.zved = true;
        else if (co === "p") S.zved = false;
      }
      S.fronta = [];
      for (const u of ud[k] || []) {
        if (u.d === "tuk") { S.plamenDo = k + Math.round(u.trvani / DT); hlaska(L("Tuk skápl do žáru — zvedni rožeň!", "Fat dripped — lift the spit!"), 1.8); jiskry(20); o.sfx && o.sfx("foukani"); }
        else { S.zar += u.o; if (u.d === "vitr") { S.vitrCil = 1; hlaska(L("Zafoukal vítr a rozdmýchal žár.", "A gust fans the fire."), 2); } else { S.vitrCil = -1; hlaska(L("Poryv srazil plameny.", "A gust knocks the flames down."), 2); } }
      }
      S.zar = clamp(S.zar - P.ubyvani * DT, 10, 100);
      let r = S.zar / 55 * P.rychlost;
      if (S.zved) r *= P.zvednuto;
      else if (k < S.plamenDo) r *= P.plamen;
      S.spod += r * DT;
      S.vrch += r * P.vrch * DT;
      S.k = k + 1;
      if (S.spod >= 150 || S.k >= kroku) ukonci();
    }
    function hlaska(t, s) { S.hlaska = t; S.hlaskaDo = S.k * DT + s; }

    // ---------------------------------------------------------------- konec
    async function ukonci() {
      if (S.konec) return;
      S.konec = true;
      lista.querySelectorAll("button").forEach((b) => (b.disabled = true));
      if (S.odeslano) return;
      S.odeslano = true;
      try { S.vysledek = (await o.konec(S.akce, Math.round(S.k * DT * 100) / 100)) || { chyba: true }; }
      catch { S.vysledek = { chyba: true }; }
    }

    // ---------------------------------------------------------------- ovládání
    const zvedni = (ano) => { if (S.konec || S.zved === ano || S.fronta.includes(ano ? "z" : "p")) return; zaznam(ano ? "z" : "p"); };
    const kd = (e) => {
      if (e.target.closest && e.target.closest("input,textarea")) return;
      if (e.code === "Space") { e.preventDefault(); if (!e.repeat) zaznam("f"); }
      else if (e.code === "KeyF" && !e.repeat) zaznam("o");
      else if ((e.code === "KeyW" || e.code === "ArrowUp")) { e.preventDefault(); zvedni(true); }
      else if (e.code === "Enter" && !e.repeat) { e.preventDefault(); ukonci(); }
    };
    const ku = (e) => { if (e.code === "KeyW" || e.code === "ArrowUp") zvedni(false); };
    window.addEventListener("keydown", kd); window.addEventListener("keyup", ku);
    const bz = lista.querySelector(".pc-z");
    lista.querySelector(".pc-f").addEventListener("click", () => zaznam("f"));
    lista.querySelector(".pc-o").addEventListener("click", () => zaznam("o"));
    lista.querySelector(".pc-s").addEventListener("click", ukonci);
    bz.addEventListener("pointerdown", (e) => { e.preventDefault(); try { bz.setPointerCapture(e.pointerId); } catch { /* starší */ } zvedni(true); });
    ["pointerup", "pointercancel", "pointerleave"].forEach((n) => bz.addEventListener(n, () => zvedni(false)));
    bz.addEventListener("contextmenu", (e) => e.preventDefault());

    // ---------------------------------------------------------------- částice
    const jisk = [], kour = [], plam = [];
    for (let i = 0; i < 34; i++) plam.push({ x: OH.x - 95 + rnd() * 190, vel: 16 + rnd() * 22, f: rnd() * 6.3 });
    function jiskry(n) { for (let i = 0; i < n; i++) jisk.push({ x: OH.x - 70 + rnd() * 140, y: OH.y - 30, vx: (rnd() - 0.5) * 70, vy: -80 - rnd() * 140, z: 1 }); }

    // ---------------------------------------------------------------- kreslení
    function pozadi() {
      if (bg.complete && bg.naturalWidth) {
        // levá část malby (stromy, lavice, hradby) rozmazaná a ztmavená — jednou do zásobníku, vlastní oheň kreslíme sami
        if (!pozadi.c) {
          const c = document.createElement("canvas"); c.width = W; c.height = H; const cg = c.getContext("2d");
          const sw = bg.naturalWidth * 0.5, sh = sw * H / W;
          cg.filter = "blur(7px) brightness(0.42)";
          cg.drawImage(bg, 0, bg.naturalHeight * 0.22, sw, sh, -20, -20, W + 40, H + 40);
          pozadi.c = c;
        }
        g.drawImage(pozadi.c, 0, 0);
      } else { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#0b0d14"); gr.addColorStop(1, "#1d1813"); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
      const zar = S.zar / 100;
      const gl = g.createRadialGradient(OH.x, OH.y - 40, 10, OH.x, OH.y - 40, 160 + zar * 260);
      gl.addColorStop(0, `rgba(255,140,40,${0.35 + zar * 0.3})`); gl.addColorStop(1, "rgba(255,110,30,0)");
      g.fillStyle = gl; g.fillRect(0, 0, W, H);
      const v = g.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.95);
      v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,0.7)");
      g.fillStyle = v; g.fillRect(0, 0, W, H);
    }
    function ohniste(cas) {
      // uhlíky
      const uh = g.createRadialGradient(OH.x, OH.y, 5, OH.x, OH.y, 120);
      uh.addColorStop(0, `rgba(255,${120 + S.zar},40,0.95)`); uh.addColorStop(0.6, "rgba(150,40,10,0.8)"); uh.addColorStop(1, "rgba(40,15,8,0)");
      g.fillStyle = uh; g.beginPath(); g.ellipse(OH.x, OH.y, 125, 30, 0, 0, 6.283); g.fill();
      // polena
      g.lineCap = "round";
      [[-100, 8, 90, -18], [-80, -16, 105, 10], [-30, 12, 40, -26]].forEach(([a, b, c, d]) => {
        g.strokeStyle = "#2a160b"; g.lineWidth = 20; g.beginPath(); g.moveTo(OH.x + a, OH.y + b); g.lineTo(OH.x + c, OH.y + d); g.stroke();
        g.strokeStyle = "rgba(255,110,30,0.55)"; g.lineWidth = 4; g.beginPath(); g.moveTo(OH.x + a + 6, OH.y + b - 7); g.lineTo(OH.x + c - 6, OH.y + d - 7); g.stroke();
      });
      // plameny
      const vys = 0.45 + S.zar / 100;
      const vzplanuti = S.k < S.plamenDo;
      g.save(); g.globalCompositeOperation = "lighter";
      for (const f of plam) {
        const vlna = Math.sin(cas * 9 + f.f) * 7 + S.vitr * 26;
        const h = f.vel * 3.6 * vys * (vzplanuti ? 2.0 : 1);
        g.fillStyle = vzplanuti ? "rgba(255,90,30,0.42)" : (S.zar > 78 ? "rgba(240,70,40,0.34)" : "rgba(250,120,30,0.34)");
        g.beginPath(); g.moveTo(f.x - f.vel * 0.6, OH.y); g.quadraticCurveTo(f.x + vlna, OH.y - h * 1.5, f.x + f.vel * 0.6, OH.y); g.fill();
        g.fillStyle = "rgba(255,215,90,0.4)";
        g.beginPath(); g.moveTo(f.x - f.vel * 0.3, OH.y); g.quadraticCurveTo(f.x + vlna * 0.6, OH.y - h * 0.9, f.x + f.vel * 0.3, OH.y); g.fill();
      }
      g.restore();
      // kamenný věnec
      for (let i = 0; i < 11; i++) {
        const a = Math.PI * (0.02 + i / 10 * 0.96), x = OH.x - Math.cos(a) * 150, y = OH.y + 14 + Math.sin(a) * 24;
        const sg = g.createLinearGradient(x, y - 18, x, y + 16); sg.addColorStop(0, "#8c8378"); sg.addColorStop(1, "#3b352f");
        g.fillStyle = sg; g.beginPath(); g.ellipse(x, y, 26, 17, 0, 0, 6.283); g.fill();
      }
    }
    function vidlice(x) {
      g.strokeStyle = "#4a2c16"; g.lineWidth = 11; g.lineCap = "round";
      g.beginPath(); g.moveTo(x, OH.y + 30); g.lineTo(x, ROZEN_Y - 10); g.stroke();
      g.lineWidth = 7;
      g.beginPath(); g.moveTo(x, ROZEN_Y + 4); g.lineTo(x - 16, ROZEN_Y - 26); g.moveTo(x, ROZEN_Y + 4); g.lineTo(x + 16, ROZEN_Y - 26); g.stroke();
    }
    function maso(cas, dt) {
      const zvedY = S.zvedA * -95;
      const y = ROZEN_Y + zvedY;
      // rožeň
      g.strokeStyle = "#6b6259"; g.lineWidth = 6; g.lineCap = "round";
      g.beginPath(); g.moveTo(270, y); g.lineTo(712, y); g.stroke();
      g.strokeStyle = "#4a2c16"; g.lineWidth = 10; g.beginPath(); g.moveTo(712, y); g.lineTo(745, y + 3); g.lineTo(748, y + 26); g.stroke();
      const n = clamp(o.kolik || 1, 1, 5), sir = 64, mez = 14;
      const x0 = W / 2 - (n * sir + (n - 1) * mez) / 2 + sir / 2;
      const sy = S.otoc > 0 ? Math.cos(S.otoc * Math.PI) : 1;
      const cS = barvaMasa(S.spod), cV = barvaMasa(S.vrch);
      for (let i = 0; i < n; i++) {
        const x = x0 + i * (sir + mez) + Math.sin(i * 2.1) * 3;
        g.save(); g.translate(x, y); g.scale(1, Math.abs(sy) < 0.18 ? 0.18 * Math.sign(sy || 1) : sy);
        const tvar = () => { g.beginPath();
          for (let j = 0; j <= 14; j++) { const a = j / 14 * 6.283, rr = 1 + 0.13 * Math.sin(a * 3 + i * 1.9) + 0.07 * Math.sin(a * 5 + i);
            const px = Math.cos(a) * sir / 2 * rr, py = Math.sin(a) * 31 * rr; j ? g.lineTo(px, py) : g.moveTo(px, py); }
          g.closePath(); };
        let gr = g.createLinearGradient(0, 0, 0, 36); gr.addColorStop(0, rgb(cS)); gr.addColorStop(1, rgb(cS, 0.62));
        tvar(); g.fillStyle = gr; g.fill();
        g.save(); g.beginPath(); g.rect(-60, -60, 120, 60); g.clip();
        gr = g.createLinearGradient(0, -36, 0, 0); gr.addColorStop(0, rgb(cV, 0.78)); gr.addColorStop(1, rgb(cV));
        tvar(); g.fillStyle = gr; g.fill(); g.restore();
        g.strokeStyle = "rgba(35,16,6,0.55)"; g.lineWidth = 2; tvar(); g.stroke();
        // vlákna, kůrka a lesk tuku
        g.strokeStyle = "rgba(40,18,6,0.35)"; g.lineWidth = 1.5;
        for (let j = -2; j <= 2; j++) { g.beginPath(); g.moveTo(j * 9 - 4, -24); g.quadraticCurveTo(j * 9 + 3, 0, j * 9 - 2, 24); g.stroke(); }
        g.fillStyle = "rgba(255,240,200,0.25)"; g.beginPath(); g.ellipse(-9, -17, 11, 4, -0.4, 0, 6.283); g.fill();
        g.fillStyle = "rgba(255,245,225,0.5)"; g.beginPath(); g.ellipse(12, -4, 6, 3, 0.3, 0, 6.283); g.fill();   // kus sádla
        g.restore();
        if (!S.konec && S.spod > 80 && rnd() < dt * 2.2) kour.push({ x: x + (rnd() - 0.5) * 30, y: y - 20, vx: (rnd() - 0.5) * 12, vy: -20 - rnd() * 20, r: 8 + rnd() * 8, z: 1, tmavy: S.spod > 118 });
      }
      // kapka tuku předem (varování)
      for (const u of P.udalosti) if (u.d === "tuk") {
        const za = u.t - S.k * DT;
        if (za > 0 && za < 0.8) { g.fillStyle = "rgba(255,230,150,0.9)"; g.beginPath(); g.arc(W / 2 + 10, y + 30 + (0.8 - za) * 220, 4, 0, 6.283); g.fill(); }
      }
    }
    function castice(dt) {
      for (const j of jisk) { j.x += (j.vx + S.vitr * 60) * dt; j.y += j.vy * dt; j.z -= dt * 0.9; }
      for (const s of kour) { s.x += (s.vx + S.vitr * 40) * dt; s.y += s.vy * dt; s.r += dt * 10; s.z -= dt * 0.45; }
      for (let i = jisk.length - 1; i >= 0; i--) if (jisk[i].z <= 0) jisk.splice(i, 1);
      for (let i = kour.length - 1; i >= 0; i--) if (kour[i].z <= 0) kour.splice(i, 1);
      if (rnd() < S.zar / 100 * dt * 8) jiskry(1);
      for (const s of kour) { g.fillStyle = s.tmavy ? `rgba(30,26,22,${s.z * 0.55})` : `rgba(210,205,200,${s.z * 0.25})`; g.beginPath(); g.arc(s.x, s.y, s.r, 0, 6.283); g.fill(); }
      for (const j of jisk) { g.fillStyle = `rgba(255,${180 + Math.round(j.z * 60)},80,${j.z})`; g.fillRect(j.x, j.y, 3, 3); }
    }
    function lista2(x, y, w, hodnota, nazev) {
      g.fillStyle = "rgba(0,0,0,0.55)"; g.fillRect(x - 4, y - 18, w + 8, 34);
      g.fillStyle = "#3a2e26"; g.fillRect(x, y, w, 10);
      const sx = (v) => x + clamp(v, 0, 150) / 150 * w;
      g.fillStyle = "rgba(220,80,70,0.45)"; g.fillRect(x, y, sx(65) - x, 10);
      g.fillStyle = "rgba(230,190,70,0.75)"; g.fillRect(sx(90 - P.pasmo), y, sx(112 + P.pasmo) - sx(90 - P.pasmo), 10);
      g.fillStyle = "rgba(20,10,8,0.9)"; g.fillRect(sx(135), y, x + w - sx(135), 10);
      g.fillStyle = "#fff"; g.fillRect(sx(hodnota) - 2, y - 4, 4, 18);
      g.fillStyle = "#f3e6d0"; g.font = "600 14px Georgia, serif"; g.textAlign = "left"; g.fillText(nazev, x, y - 5);
    }
    function hud() {
      lista2(24, 34, 250, S.spod, L("Spodní strana", "Bottom side"));
      lista2(24, 82, 250, S.vrch, L("Horní strana", "Top side"));
      // žár
      const x = W - 274, y = 34, w = 250;
      g.fillStyle = "rgba(0,0,0,0.55)"; g.fillRect(x - 4, y - 18, w + 8, 34);
      g.fillStyle = "#3a2e26"; g.fillRect(x, y, w, 10);
      const zg = g.createLinearGradient(x, 0, x + w, 0); zg.addColorStop(0, "#7a2c10"); zg.addColorStop(0.55, "#f08a24"); zg.addColorStop(1, "#ffe07a");
      g.fillStyle = zg; g.fillRect(x, y, w * S.zar / 100, 10);
      g.fillStyle = "#f3e6d0"; g.font = "600 14px Georgia, serif"; g.textAlign = "left"; g.fillText(L("Žár", "Heat") + (S.zved ? " · " + L("rožeň zvednutý", "spit lifted") : ""), x, y - 5);
      g.textAlign = "right"; g.fillText(Math.max(0, Math.ceil(P.max - S.k * DT)) + " s", x + w, y - 5);
      if (S.hlaska && !S.konec && S.k * DT < S.hlaskaDo) {
        g.textAlign = "center"; g.font = "700 22px Georgia, serif";
        g.fillStyle = "rgba(0,0,0,0.6)"; const tw = g.measureText(S.hlaska).width; g.fillRect(W / 2 - tw / 2 - 14, 120, tw + 28, 36);
        g.fillStyle = "#ffd890"; g.fillText(S.hlaska, W / 2, 146);
      }
      if (S.konec) {
        g.fillStyle = "rgba(10,6,4,0.72)"; g.fillRect(0, 0, W, H);
        g.textAlign = "center"; g.fillStyle = "#f3e6d0"; g.font = "700 30px Georgia, serif";
        const v = S.vysledek;
        const NAZ = { uhel: L("Uhel", "Charcoal"), syrove: L("Syrové", "Raw"), mistr: L("Mistrovská pečeně", "Master roast"), dobre: L("Dobrá pečeně", "Good roast"), pripecene: L("Připečené", "Overdone") };
        const BAR = { uhel: "#ef4444", syrove: "#f87171", mistr: "#fbbf24", dobre: "#4ade80", pripecene: "#fb923c" };
        if (!v) g.fillText(L("Snímáš maso z rožně…", "Taking it off…"), W / 2, H / 2);
        else if (v.chyba) g.fillText(L("Nepovedlo se — zkus to znovu.", "Something went wrong."), W / 2, H / 2);
        else {
          g.fillStyle = BAR[v.hodnoceni] || "#fff"; g.fillText(NAZ[v.hodnoceni] || "", W / 2, H / 2 - 20);
          g.fillStyle = "#f3e6d0"; g.font = "18px Georgia, serif"; zalom(v.text || "", W / 2, H / 2 + 20, W - 160, 26);
        }
      }
    }
    function zalom(t, x, y, mw, lh) {
      const s = t.split(" "); let r = "";
      for (const w of s) { if (g.measureText(r + w).width > mw && r) { g.fillText(r.trim(), x, y); y += lh; r = ""; } r += w + " "; }
      if (r.trim()) g.fillText(r.trim(), x, y);
    }

    // ---------------------------------------------------------------- smyčka
    let posl = performance.now(), akum = 0, cas = 0, bezi = true;
    function smycka(now) {
      if (!bezi) return;
      const dt = Math.min(0.25, (now - posl) / 1000); posl = now; cas += dt;
      if (!S.konec) { akum += dt; while (akum >= DT && !S.konec) { akum -= DT; krokSim(); } }
      if (S.otoc > 0) { S.otoc += dt * 5; if (S.otoc >= 1) S.otoc = 0; }
      S.zvedA += ((S.zved ? 1 : 0) - S.zvedA) * Math.min(1, dt * 12);
      S.vitr += (S.vitrCil - S.vitr) * Math.min(1, dt * 3); S.vitrCil *= Math.pow(0.4, dt);
      g.setTransform(meritko, 0, 0, meritko, 0, 0);
      pozadi(); vidlice(285); vidlice(675); ohniste(cas); maso(cas, dt); castice(dt); hud();
      requestAnimationFrame(smycka);
    }
    requestAnimationFrame(smycka);

    return {
      stav: () => S,
      znic() { bezi = false; window.removeEventListener("keydown", kd); window.removeEventListener("keyup", ku); if (ro) ro.disconnect(); cv.remove(); lista.remove(); },
    };
  }
  window.KSPecene = { vytvor };
})();
