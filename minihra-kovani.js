// Královské stezky 1.1-31 — kování v kovárně (Pavel 14. 12.): výheň → kovadlina → kalení.
// Krokový výpočet je stejný jako na serveru (kovani.simuluj); server si kování z časů akcí přepočítá sám.
(() => {
  "use strict";
  const W = 960, H = 600;
  const VYHEN = { x: 250, y: 430 }, KOVADLINA = { x: 610, y: 395 }, KAD = { x: 845, y: 470 };
  const DELKA = 250;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const BARVY = [[0, [58, 56, 54]], [30, [70, 52, 46]], [45, [128, 30, 14]], [60, [196, 36, 18]], [72, [236, 92, 22]], [85, [255, 190, 50]], [100, [255, 250, 225]]];
  function barva(z) {
    for (let i = 1; i < BARVY.length; i++) if (z <= BARVY[i][0]) { const [a, ca] = BARVY[i - 1], [b, cb] = BARVY[i]; return mix(ca, cb, (z - a) / (b - a)); }
    return BARVY[BARVY.length - 1][1];
  }
  const rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

  function vytvor(host, o) {
    // o: { pozadi, par, nazev, sfx(n), konec(akce, konec), en }
    const P = o.par, DT = P.dt;
    const L = (cs, en) => (o.en ? en : cs);
    const cv = document.createElement("canvas");
    cv.className = "kv-platno";
    host.appendChild(cv);
    const lista = document.createElement("div");
    lista.className = "kv-lista";
    lista.innerHTML = `<button type="button" class="btn kv-m">💨 ${L("Měch (drž)", "Bellows (hold)")}<small>${L("mezerník", "space")}</small></button>`
      + `<button type="button" class="btn kv-p">⇄ <span>${L("Na kovadlinu", "To anvil")}</span><small>E</small></button>`
      + `<button type="button" class="btn primary kv-u">🔨 ${L("Udeř", "Strike")}<small>${L("mezerník / klik", "space / click")}</small></button>`
      + `<button type="button" class="btn kv-z">💧 ${L("Zakalit", "Quench")}<small>Z</small></button>`;
    host.appendChild(lista);
    const bM = lista.querySelector(".kv-m"), bP = lista.querySelector(".kv-p"), bU = lista.querySelector(".kv-u"), bZ = lista.querySelector(".kv-z");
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

    // ---------------------------------------------------------------- simulace (shodná se serverem)
    const perK = P.perioda / DT, prodK = Math.round(P.prodleva / DT), kroku = Math.round(P.max / DT);
    const S = { k: 0, zar: 0, kv: 100, mech: false, kde: "vyhen", ud: 0, faze: "kovani", uzel: 0, spawn: -1, kal: "",
      fronta: [], akce: [], konec: false, odeslano: false, hlaska: "", hlaskaDo: 0, cas: 0,
      poz: 0, kladivo: 0, para: [], jiskry: [], zasahy: [] };
    const hlaska = (t, s = 1.6) => { S.hlaska = t; S.hlaskaDo = S.cas + s; };
    function zaznam(co) { if (!S.konec) S.fronta.push(co); }
    function krok() {
      const k = S.k;
      for (const co of S.fronta) {
        S.akce.push([Math.round(k * DT * 100) / 100, co]);
        if (co === "m1") S.mech = true;
        else if (co === "m0") S.mech = false;
        else if (co === "k" && S.kde === "vyhen") { S.kde = "kovadlina"; S.mech = false; S.spawn = S.faze === "kovani" ? k + prodK : -1; }
        else if (co === "v" && S.kde === "kovadlina") { S.kde = "vyhen"; S.spawn = -1; }
        else if (co === "u" && S.kde === "kovadlina" && S.faze === "kovani" && S.spawn >= 0 && S.spawn <= k) {
          const u = (k - S.spawn) / perK, od = Math.abs(u - P.ideal);
          let pen = od <= P.presne ? 0 : od <= P.dobre ? 3 : 10;
          const studeny = S.zar < P.studeny;
          if (studeny) pen += 8;
          S.kv = Math.max(0, S.kv - pen);
          uderFx(pen === 0 ? "presne" : od <= P.dobre ? "dobre" : "spatne", studeny);
          S.ud += 1; S.uzel += 1;
          if (S.ud >= P.uderu) { S.spawn = -1; S.faze = P.kaleni ? "kaleni" : "hotovo"; if (P.kaleni) hlaska(L("Ukováno! Teď zakal — až bude kov třešňově rudý.", "Forged! Now quench it when cherry red."), 3); }
          else S.spawn = k + prodK;
        } else if (co === "z" && S.faze === "kaleni") {
          const [lo, hi] = P.kal;
          if (S.zar >= lo && S.zar <= hi) S.kal = "dobre";
          else if (S.zar > hi && S.zar <= 85) { S.kal = "pnuti"; S.kv = Math.max(0, S.kv - 15); }
          else if (S.zar > 85) { S.kal = "praskl"; S.kv = Math.max(0, S.kv - 40); }
          else if (S.zar >= 40) { S.kal = "mekky"; S.kv = Math.max(0, S.kv - 10); }
          else { S.kal = "studeny"; S.kv = Math.max(0, S.kv - 25); }
          S.faze = "hotovo"; kaleniFx();
        }
      }
      S.fronta = [];
      if (S.faze === "hotovo") { ukonci(k + 1); return; }
      if (S.kde === "vyhen") {
        S.zar += (S.mech ? P.mech : P.zhava) * DT;
        if (S.zar > P.pretopeni) S.kv = Math.max(0, S.kv - P.spaleni * DT);
      } else {
        S.zar -= P.chladne * DT;
        if (S.spawn >= 0 && k >= S.spawn && (k - S.spawn) / perK >= 1.0) {
          S.kv = Math.max(0, S.kv - 10); S.uzel += 1; S.spawn = k + prodK;
          hlaska(L("Propásl jsi úder!", "Missed the beat!")); o.sfx && o.sfx("mimo");
        }
      }
      S.zar = Math.max(0, Math.min(100, S.zar));
      S.k = k + 1;
      if (S.k >= kroku) ukonci(S.k);
    }
    function skore() {
      const q = S.kv;
      let sk = q >= 90 ? 5 : q >= 75 ? 4 : q >= 60 ? 3 : q >= 45 ? 2 : q >= 25 ? 1 : 0;
      if (S.faze !== "hotovo") sk = Math.min(sk, Math.floor(5 * S.ud / Math.max(1, P.uderu)) - 1);
      return Math.max(0, sk);
    }
    function ukonci(kroky) {
      if (S.konec) return;
      S.konec = true;
      lista.querySelectorAll("button").forEach((b) => (b.disabled = true));
      if (!S.odeslano) { S.odeslano = true; o.konec && o.konec(S.akce, Math.round(kroky * DT * 100) / 100); }
    }

    // ---------------------------------------------------------------- efekty
    function poziceKusu() {   // levý konec kusu železa
      const t = S.poz;
      return { x: VYHEN.x - 120 + (KOVADLINA.x - 110 - (VYHEN.x - 120)) * t, y: VYHEN.y - 18 + (KOVADLINA.y - 52 - (VYHEN.y - 18)) * t - Math.sin(t * Math.PI) * 70 };
    }
    function uzelXY() {
      const u = P.uzly[S.uzel % P.uzly.length], p = poziceKusu();
      return { x: p.x + u[0] * DELKA, y: p.y + (u[1] - 0.5) * 14 };
    }
    function uderFx(kval, studeny) {
      const p = uzelXY();
      S.kladivo = 1;
      const n = studeny ? 4 : kval === "presne" ? 26 : 14;
      for (let i = 0; i < n; i++) S.jiskry.push({ x: p.x, y: p.y, vx: (Math.random() - 0.5) * 520, vy: -80 - Math.random() * 300, z: 1 });
      S.zasahy.push({ x: p.x, y: p.y, z: 1, kval });
      o.sfx && o.sfx(studeny ? "odrazeno" : "kovadlina");
      hlaska(studeny ? L("Studený kov — praská a nepoddá se!", "Cold iron — it cracks!") : kval === "presne" ? L("Dokonalý úder!", "Perfect strike!") : kval === "dobre" ? L("Dobrý úder.", "Good strike.") : L("Špatně načasováno.", "Badly timed."));
    }
    function kaleniFx() {
      for (let i = 0; i < 40; i++) S.para.push({ x: KAD.x + (Math.random() - 0.5) * 90, y: KAD.y - 40, vx: (Math.random() - 0.5) * 40, vy: -40 - Math.random() * 80, r: 10 + Math.random() * 14, z: 1 });
      o.sfx && o.sfx("voda");
      const T = { dobre: L("Zakaleno dokonale — ocel je tvrdá a pružná.", "Perfect quench."), pnuti: L("Moc horké — v oceli zůstalo pnutí.", "Too hot — internal stress."),
        praskl: L("Moc horké — ostří prasklo!", "Too hot — it cracked!"), mekky: L("Moc studené — ocel zůstala měkká.", "Too cold — the steel stays soft."), studeny: L("Úplně studené — kalení nechytlo.", "Far too cold.") };
      hlaska(T[S.kal] || "", 4);
    }

    // ---------------------------------------------------------------- ovládání
    const kdeEf = () => { for (let i = S.fronta.length - 1; i >= 0; i--) { if (S.fronta[i] === "k") return "kovadlina"; if (S.fronta[i] === "v") return "vyhen"; } return S.kde; };
    const presun = () => { if (S.konec) return; zaznam(kdeEf() === "vyhen" ? "k" : "v"); };
    const uder = () => { if (S.kde === "kovadlina" && S.faze === "kovani" && S.spawn >= 0 && S.spawn <= S.k) zaznam("u"); };
    const mech = (ano) => { if (S.konec || kdeEf() !== "vyhen" || (S.mech === ano && !S.fronta.length)) return; zaznam(ano ? "m1" : "m0"); };
    const kd = (e) => {
      if (e.target.closest && e.target.closest("input,textarea")) return;
      if (e.code === "Space") { e.preventDefault(); if (e.repeat) return; if (kdeEf() === "vyhen") mech(true); else uder(); }
      else if (e.code === "KeyE" && !e.repeat) presun();
      else if (e.code === "KeyZ" && !e.repeat) zaznam("z");
    };
    const ku = (e) => { if (e.code === "Space") mech(false); };
    window.addEventListener("keydown", kd); window.addEventListener("keyup", ku);
    bM.addEventListener("pointerdown", (e) => { e.preventDefault(); try { bM.setPointerCapture(e.pointerId); } catch { /* starší */ } mech(true); });
    ["pointerup", "pointercancel", "pointerleave"].forEach((n) => bM.addEventListener(n, () => mech(false)));
    bP.addEventListener("click", presun);
    bU.addEventListener("pointerdown", (e) => { e.preventDefault(); uder(); });
    bZ.addEventListener("click", () => zaznam("z"));
    cv.addEventListener("pointerdown", (e) => { e.preventDefault(); if (S.kde === "kovadlina") uder(); });
    [bM, bU, cv].forEach((x) => x.addEventListener("contextmenu", (e) => e.preventDefault()));

    // ---------------------------------------------------------------- kreslení
    function pozadi() {
      if (bg.complete && bg.naturalWidth) {
        if (!pozadi.c) {
          const c = document.createElement("canvas"); c.width = W; c.height = H; const cg = c.getContext("2d");
          cg.filter = "blur(5px) brightness(0.38)";
          const s = Math.max(W / bg.naturalWidth, H / bg.naturalHeight);
          cg.drawImage(bg, W / 2 - bg.naturalWidth * s / 2, H / 2 - bg.naturalHeight * s / 2, bg.naturalWidth * s, bg.naturalHeight * s);
          pozadi.c = c;
        }
        g.drawImage(pozadi.c, 0, 0);
      } else { g.fillStyle = "#16110d"; g.fillRect(0, 0, W, H); }
      g.fillStyle = "rgba(30,22,16,0.85)"; g.fillRect(0, 500, W, 100);
    }
    function vyhen() {
      const x = VYHEN.x, y = VYHEN.y, z = S.kde === "vyhen" ? S.zar / 100 : 0.35;
      // měch
      const st = S.mech ? 0.55 + 0.1 * Math.sin(S.cas * 18) : 1;
      g.save(); g.translate(x - 230, y + 40);
      g.fillStyle = "#5b2f1c"; g.beginPath(); g.moveTo(0, -36 * st); g.lineTo(80, -10); g.lineTo(80, 10); g.lineTo(0, 36 * st); g.closePath(); g.fill();
      g.strokeStyle = "#2b160c"; g.lineWidth = 3; g.stroke();
      g.strokeStyle = "#7a4a2a"; g.lineWidth = 7; g.beginPath(); g.moveTo(-20, -40 * st); g.lineTo(0, -36 * st); g.moveTo(-20, 40 * st); g.lineTo(0, 36 * st); g.stroke();
      g.fillStyle = "#3a3a3a"; g.fillRect(80, -5, 40, 10);
      g.restore();
      // ohniště
      for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) { const bx = x - 128 + c * 38 + (r % 2) * 19, by = y + 10 + r * 18;
        if (bx > x + 120) continue; g.fillStyle = (r + c) % 3 ? "#57504a" : "#4a4440"; g.fillRect(bx, by, 36, 16); }
      g.fillStyle = "#2c2724"; g.fillRect(x - 130, y - 2, 280, 16);
      const gl = g.createRadialGradient(x + 10, y, 10, x + 10, y, 220 + z * 160);
      gl.addColorStop(0, `rgba(255,${120 + z * 90},40,${0.35 + z * 0.4})`); gl.addColorStop(1, "rgba(255,90,20,0)");
      g.fillStyle = gl; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 26; i++) {
        const cx = x - 110 + (i % 13) * 18, cy = y - 4 + Math.floor(i / 13) * 9;
        const t = 0.5 + 0.5 * Math.sin(S.cas * (S.mech ? 9 : 3) + i * 1.3);
        g.fillStyle = `rgb(${Math.round(160 + 95 * z * t)},${Math.round(40 + 90 * z * t)},${Math.round(15 + 20 * t)})`;
        g.beginPath(); g.ellipse(cx, cy, 10, 6, 0, 0, 6.283); g.fill();
      }
      g.globalCompositeOperation = "lighter";
      for (let i = 0; i < 9; i++) {
        const fx = x - 100 + i * 25, h = (18 + 50 * z * (S.mech ? 1.5 : 1)) * (0.7 + 0.3 * Math.sin(S.cas * 8 + i * 2));
        g.fillStyle = "rgba(255,130,40,0.35)"; g.beginPath(); g.moveTo(fx - 10, y - 4); g.quadraticCurveTo(fx + Math.sin(S.cas * 6 + i) * 6, y - 4 - h, fx + 10, y - 4); g.fill();
      }
      g.globalCompositeOperation = "source-over";
    }
    function kovadlina() {
      const x = KOVADLINA.x, y = KOVADLINA.y;
      g.fillStyle = "#4a3020"; g.fillRect(x - 50, y + 40, 120, 110);
      g.strokeStyle = "#2a1a10"; g.lineWidth = 3; g.strokeRect(x - 50, y + 40, 120, 110);
      g.fillStyle = "#3a3a3e"; g.beginPath();
      g.moveTo(x - 120, y - 30); g.lineTo(x + 130, y - 30); g.quadraticCurveTo(x + 200, y - 28, x + 215, y - 12);
      g.quadraticCurveTo(x + 170, y - 4, x + 120, y); g.lineTo(x + 60, y + 10); g.lineTo(x + 70, y + 42); g.lineTo(x - 40, y + 42); g.lineTo(x - 30, y + 10);
      g.lineTo(x - 120, y - 6); g.closePath(); g.fill();
      g.fillStyle = "#6a6a70"; g.fillRect(x - 120, y - 34, 250, 6);
    }
    function kad() {
      const x = KAD.x, y = KAD.y;
      g.fillStyle = "#5a3a20"; g.beginPath(); g.moveTo(x - 60, y - 40); g.lineTo(x + 60, y - 40); g.lineTo(x + 52, y + 60); g.lineTo(x - 52, y + 60); g.closePath(); g.fill();
      g.strokeStyle = "#2a2a2a"; g.lineWidth = 5; [y - 20, y + 30].forEach((yy) => { g.beginPath(); g.moveTo(x - 58, yy); g.lineTo(x + 58, yy); g.stroke(); });
      g.fillStyle = "#24343c"; g.beginPath(); g.ellipse(x, y - 40, 60, 12, 0, 0, 6.283); g.fill();
      if (S.faze === "kaleni" && !S.konec) { g.strokeStyle = `rgba(140,200,230,${0.5 + 0.4 * Math.sin(S.cas * 5)})`; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y - 40, 68, 17, 0, 0, 6.283); g.stroke(); }
    }
    function kus() {
      const cil = S.kde === "kovadlina" ? 1 : 0;
      if (S.kal && !S.kalT) S.kalT = S.cas;
      let p = poziceKusu();
      g.save();
      if (S.kal) {                                 // ponoření do kádě hrotem napřed
        const t = Math.min(1, (S.cas - S.kalT) * 2.5);
        g.beginPath(); g.rect(0, 0, W, KAD.y - 40); g.clip();
        g.translate(KAD.x, KAD.y - 230 + t * 150); g.rotate(Math.PI / 2); p = { x: 0, y: 0 };
      }
      S.poz += (cil - S.poz) * Math.min(1, 0.12);
      const c = barva(S.zar);
      // kleště
      g.strokeStyle = "#2c2c2c"; g.lineWidth = 6; g.lineCap = "round";
      g.beginPath(); g.moveTo(p.x - 70, p.y + 18); g.lineTo(p.x + 6, p.y + 2); g.moveTo(p.x - 70, p.y - 10); g.lineTo(p.x + 6, p.y - 2); g.stroke();
      g.save();
      if (S.zar > 40) { g.shadowColor = rgb(c, 0.9); g.shadowBlur = 10 + S.zar * 0.35; }
      const gr = g.createLinearGradient(0, p.y - 10, 0, p.y + 10); gr.addColorStop(0, rgb(mix(c, [255, 255, 255], 0.25))); gr.addColorStop(1, rgb(mix(c, [0, 0, 0], 0.3)));
      g.fillStyle = gr;
      g.beginPath(); g.moveTo(p.x, p.y - 7); g.lineTo(p.x + DELKA - 40, p.y - 9); g.lineTo(p.x + DELKA, p.y); g.lineTo(p.x + DELKA - 40, p.y + 9); g.lineTo(p.x, p.y + 7); g.closePath(); g.fill();
      g.restore();
      // šupiny okuje na studeném kovu
      if (S.zar < 45) { g.fillStyle = "rgba(20,18,16,0.35)"; for (let i = 0; i < 8; i++) g.fillRect(p.x + 20 + i * 26, p.y - 3 + (i % 2) * 3, 8, 3); }
      g.restore();
      if (S.kal) { g.fillStyle = "#24343c"; g.beginPath(); g.ellipse(KAD.x, KAD.y - 40, 60, 12, 0, 0, 6.283); g.fill(); }   // hladina přes ponořený kus
    }
    function cil() {
      if (!(S.kde === "kovadlina" && S.faze === "kovani" && S.spawn >= 0 && S.k >= S.spawn) || S.konec || S.poz < 0.95) return;
      const u = (S.k - S.spawn) / perK, p = uzelXY();
      const r0 = 14, r = r0 + Math.max(0, (P.ideal - u) / P.ideal) * 80 - Math.max(0, u - P.ideal) / (1 - P.ideal) * 10;
      g.strokeStyle = "rgba(255,240,200,0.95)"; g.lineWidth = 3; g.beginPath(); g.arc(p.x, p.y, r0, 0, 6.283); g.stroke();
      const blizko = Math.abs(u - P.ideal) <= P.dobre;
      g.strokeStyle = blizko ? "rgba(120,255,200,0.95)" : "rgba(90,200,255,0.8)"; g.lineWidth = blizko ? 4 : 3;
      g.beginPath(); g.arc(p.x, p.y, Math.max(3, r), 0, 6.283); g.stroke();
    }
    function kladivo() {
      if (S.kde !== "kovadlina" || S.poz < 0.9) return;
      const p = uzelXY();
      const a = S.kladivo > 0 ? -0.2 + (1 - S.kladivo) * 0.9 : -0.9;
      g.save(); g.translate(p.x + 120, p.y - 20); g.rotate(a);
      g.fillStyle = "#6b4a2c"; g.fillRect(-150, -6, 150, 12);
      g.fillStyle = "#3d3d42"; g.fillRect(-176, -22, 36, 44);
      g.restore();
    }
    function castice(dt) {
      for (const j of S.jiskry) { j.x += j.vx * dt; j.y += j.vy * dt; j.vy += 900 * dt; j.z -= dt * 1.4; }
      for (const s of S.para) { s.x += s.vx * dt; s.y += s.vy * dt; s.r += 20 * dt; s.z -= dt * 0.5; }
      for (const h of S.zasahy) h.z -= dt * 1.6;
      S.jiskry = S.jiskry.filter((j) => j.z > 0); S.para = S.para.filter((s) => s.z > 0); S.zasahy = S.zasahy.filter((h) => h.z > 0);
      if (S.kde === "vyhen" && Math.random() < dt * (S.mech ? 14 : 3)) S.jiskry.push({ x: VYHEN.x - 100 + Math.random() * 220, y: VYHEN.y - 8, vx: (Math.random() - 0.5) * 60, vy: -120 - Math.random() * 120, z: 0.8 });
      if (S.kde === "kovadlina" && S.zar > 60 && Math.random() < dt * 4) { const p = poziceKusu(); S.para.push({ x: p.x + Math.random() * DELKA, y: p.y - 10, vx: 0, vy: -30, r: 4, z: 0.4 }); }
      g.globalCompositeOperation = "lighter";
      for (const j of S.jiskry) { g.fillStyle = `rgba(255,${170 + Math.round(j.z * 80)},80,${clamp(j.z, 0, 1)})`; g.fillRect(j.x, j.y, 3, 3); }
      g.globalCompositeOperation = "source-over";
      for (const s of S.para) { g.fillStyle = `rgba(225,228,232,${s.z * 0.35})`; g.beginPath(); g.arc(s.x, s.y, s.r, 0, 6.283); g.fill(); }
      for (const h of S.zasahy) { g.strokeStyle = h.kval === "presne" ? `rgba(255,230,120,${h.z})` : `rgba(255,255,255,${h.z * 0.6})`; g.lineWidth = 3; g.beginPath(); g.arc(h.x, h.y, 14 + (1 - h.z) * 40, 0, 6.283); g.stroke(); }
    }
    function hud() {
      g.fillStyle = "rgba(0,0,0,0.6)"; g.fillRect(0, 0, W, 52);
      g.font = "600 17px Georgia, serif"; g.textAlign = "left"; g.fillStyle = "#f3e6d0";
      g.fillText("🔨 " + L("Údery ", "Strikes ") + S.ud + " / " + P.uderu, 16, 32);
      g.fillText(L("Kvalita ", "Quality ") + Math.round(S.kv) + " %", 190, 32);
      const fz = S.faze === "kaleni" ? L("Kalení", "Quench") : S.faze === "hotovo" ? L("Hotovo", "Done") : S.kde === "vyhen" ? L("Výheň", "Forge") : L("Kovadlina", "Anvil");
      g.fillText(fz, 360, 32);
      g.textAlign = "right"; g.fillText(Math.max(0, Math.ceil(P.max - S.k * DT)) + " s", W - 16, 32);
      if (P.ukazatel) {
        const x = 470, w = 380, y = 22;
        g.fillStyle = "#2a2420"; g.fillRect(x, y, w, 12);
        const sx = (v) => x + v / 100 * w;
        g.fillStyle = "rgba(90,140,200,0.35)"; g.fillRect(x, y, sx(P.studeny) - x, 12);
        if (S.faze === "kaleni") { g.fillStyle = "rgba(120,220,160,0.55)"; g.fillRect(sx(P.kal[0]), y, sx(P.kal[1]) - sx(P.kal[0]), 12); }
        else { g.fillStyle = "rgba(230,190,70,0.45)"; g.fillRect(sx(60), y, sx(88) - sx(60), 12); }
        g.fillStyle = "rgba(255,255,255,0.35)"; g.fillRect(sx(P.pretopeni), y, x + w - sx(P.pretopeni), 12);
        g.fillStyle = rgb(barva(S.zar)); g.fillRect(sx(S.zar) - 3, y - 4, 6, 20);
      }
      if (S.hlaska && S.cas < S.hlaskaDo && !(S.konec && S.cas > (S.kalT || 0) + 1.2)) {
        g.font = "700 22px Georgia, serif"; g.textAlign = "center";
        const tw = g.measureText(S.hlaska).width; g.fillStyle = "rgba(0,0,0,0.65)"; g.fillRect(W / 2 - tw / 2 - 14, 64, tw + 28, 36);
        g.fillStyle = "#ffd890"; g.fillText(S.hlaska, W / 2, 89);
      }
      if (S.konec && S.cas > (S.kalT || 0) + 1.2) {
        g.fillStyle = "rgba(10,7,5,0.72)"; g.fillRect(0, 0, W, H);
        g.textAlign = "center"; g.fillStyle = "#f2c46d"; g.font = "700 32px Georgia, serif";
        g.fillText(o.nazev || "", W / 2, H / 2 - 50);
        g.fillStyle = "#f3e6d0"; g.font = "22px Georgia, serif";
        g.fillText(L("Kvalita kování: ", "Forging quality: ") + Math.round(S.kv) + " %", W / 2, H / 2);
        const sk = skore(); g.font = "34px serif"; g.fillStyle = "#ffcc55"; g.fillText("★".repeat(sk) + "☆".repeat(5 - sk), W / 2, H / 2 + 50);
      }
    }
    function tlacitka() {
      bM.disabled = S.konec || S.kde !== "vyhen";
      bU.disabled = S.konec || S.kde !== "kovadlina" || S.faze !== "kovani";
      bZ.disabled = S.konec || S.faze !== "kaleni";
      bP.disabled = S.konec;
      bP.querySelector("span").textContent = S.kde === "vyhen" ? L("Na kovadlinu", "To anvil") : L("Do výhně", "To forge");
      bM.classList.toggle("on", S.mech);
    }

    // ---------------------------------------------------------------- smyčka
    let posl = performance.now(), akum = 0, bezi = true;
    hlaska(L("Drž měch a rozžhav železo do žluta, pak ho přenes na kovadlinu.", "Pump the bellows till the iron glows yellow, then move it to the anvil."), 4);
    function smycka(now) {
      if (!bezi) return;
      const dt = Math.min(0.25, (now - posl) / 1000); posl = now; S.cas += dt;
      if (!S.konec) { akum += dt; while (akum >= DT && !S.konec) { akum -= DT; krok(); } }
      if (S.kladivo > 0) S.kladivo = Math.max(0, S.kladivo - dt * 6);
      g.setTransform(meritko, 0, 0, meritko, 0, 0);
      pozadi(); vyhen(); kovadlina(); kad(); kus(); cil(); kladivo(); castice(dt); hud(); tlacitka();
      requestAnimationFrame(smycka);
    }
    requestAnimationFrame(smycka);
    return {
      stav: () => S, skore,
      znic() { bezi = false; window.removeEventListener("keydown", kd); window.removeEventListener("keyup", ku); if (ro) ro.disconnect(); cv.remove(); lista.remove(); },
    };
  }
  window.KSKovani = { vytvor };
})();
