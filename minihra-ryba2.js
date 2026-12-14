// Královské stezky 1.1-28 — rybaření jako živá minihra (Pavel 14. 12.).
// Nahození silou → splávek ťuká, pak zajede → zásek → zdolávání (drž = navíjej, při vzpouzení pusť).
// Plátno 2D: telefon i počítač. Jakou rybu chytáš, rozhodl server už při hodu; prohlížeč jen hraje.
(() => {
  "use strict";
  const W = 960, H = 540, BREH = { x: 120, y: 330 };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function vytvor(host, o) {
    // o: { pozadi, sfx(n), hod(sila), zasek(), vysledek(ok), zprava(t), en }
    const cv = document.createElement("canvas");
    cv.className = "ry2-platno";
    host.appendChild(cv);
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

    let sem = 3;
    const rnd = () => ((sem = (sem * 16807) % 2147483647) / 2147483647);
    const st = { faze: "", drz: false, sila: 0, smer: 1, plovak: { x: 520, y: 300 }, cil: 520, cas: 0, odeslano: false,
      tuky: [], za: 0, okno: 1.3, prijato: 0, ponor: 0, vzdal: 100, napeti: 25, vzpoura: false, vzpDo: 1.2, par: null,
      kruhy: [], kapky: [], stiny: [] };
    for (let i = 0; i < 6; i++) st.stiny.push({ x: 300 + rnd() * 560, y: 340 + rnd() * 150, v: (rnd() > 0.5 ? 1 : -1) * (14 + rnd() * 22), vel: 18 + rnd() * 26, f: rnd() * 6 });

    const kruh = (x, y, m = 35) => st.kruhy.push({ x, y, r: 2, m, a: 0.9 });
    const strik = (x, y, n = 12) => { for (let i = 0; i < n; i++) st.kapky.push({ x, y, vx: (rnd() - 0.5) * 160, vy: -60 - rnd() * 160, z: 1 }); };

    // ---------------------------------------------------------------- ovládání
    function dolu() {
      if (st.faze === "nahod" && !st.odeslano) { st.drz = true; }
      else if (st.faze === "wait" && !st.odeslano) { st.odeslano = true; o.sfx && o.sfx("voda"); o.zasek && o.zasek(); }
      else if (st.faze === "fight") st.drz = true;
    }
    function nahoru() {
      if (st.faze === "nahod" && st.drz && !st.odeslano) {
        st.drz = false; st.odeslano = true;
        st.cil = 300 + st.sila / 100 * 560; st.plovak = { x: st.cil, y: 300 };
        strik(st.cil, 300, 10); kruh(st.cil, 300, 45); o.sfx && o.sfx("voda");
        o.hod && o.hod(Math.round(st.sila));
      } else st.drz = false;
    }
    const kd = (e) => { if (e.code === "Space" && !e.repeat && !(e.target.closest && e.target.closest("input,textarea"))) { e.preventDefault(); dolu(); } };
    const ku = (e) => { if (e.code === "Space") { e.preventDefault(); nahoru(); } };
    window.addEventListener("keydown", kd); window.addEventListener("keyup", ku);
    cv.addEventListener("pointerdown", (e) => { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch { /* starší */ } dolu(); });
    cv.addEventListener("pointerup", nahoru); cv.addEventListener("pointercancel", nahoru);
    cv.addEventListener("contextmenu", (e) => e.preventDefault());

    // ---------------------------------------------------------------- logika
    function krok(dt) {
      st.cas += dt;
      for (const s of st.stiny) { s.x += s.v * dt; s.f += dt * 5; if (s.x < 280 || s.x > 900) s.v *= -1; }
      st.kruhy.forEach((r) => { r.r += dt * 35; r.a -= dt * 0.6; }); st.kruhy = st.kruhy.filter((r) => r.a > 0);
      st.kapky.forEach((p) => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; p.z -= dt * 1.8; }); st.kapky = st.kapky.filter((p) => p.z > 0);
      if (st.faze === "nahod" && st.drz) {
        st.sila += st.smer * dt * 130;
        if (st.sila >= 100) { st.sila = 100; st.smer = -1; }
        if (st.sila <= 0) { st.sila = 0; st.smer = 1; }
      } else if (st.faze === "wait") {
        const t = (performance.now() - st.prijato) / 1000;
        const tuk = st.tuky.some((x) => t >= x && t < x + 0.25);
        if (tuk && !st.tukl) { kruh(st.plovak.x, 300, 20); o.sfx && o.sfx("voda"); }
        st.tukl = tuk;
        const zaber = t >= st.za && t <= st.za + st.okno;
        if (zaber && !st.zaberBylo) { st.zaberBylo = true; strik(st.plovak.x, 300, 16); kruh(st.plovak.x, 300, 60); o.sfx && o.sfx("voda"); if (navigator.vibrate) navigator.vibrate(120); }
        st.ponor = zaber ? 1 : tuk ? 0.35 : 0;
        st.plovak.y = 300 + (zaber ? 10 : tuk ? 4 : Math.sin(st.cas * 4) * 2);
        if (t > st.za + st.okno + 0.4 && !st.odeslano) { st.odeslano = true; o.zasek && o.zasek(); }   // pozdě – server řekne své
      } else if (st.faze === "fight" && st.par && !st.odeslano) {
        const p = st.par;
        st.vzpDo -= dt;
        if (st.vzpDo <= 0) {
          st.vzpoura = !st.vzpoura;
          st.vzpDo = st.vzpoura ? 0.7 + rnd() * 0.9 : 1.1 + rnd() * 1.3;
          if (st.vzpoura) { strik(st.plovak.x, 300, 12); o.sfx && o.sfx("voda"); }
        }
        if (st.drz) {
          st.napeti += (st.vzpoura ? p.tah * 75 : p.tah * 28) / p.odpor * dt;
          if (!st.vzpoura) st.vzdal -= (32 / p.rychlost) * dt;
        } else {
          st.napeti -= 38 * dt;
          st.vzdal += (st.vzpoura ? 18 : 8) * dt;
        }
        st.napeti = Math.max(0, st.napeti); st.vzdal = Math.min(100, st.vzdal);
        st.plovak.x = BREH.x + 40 + st.vzdal / 100 * (st.cil - BREH.x - 40);
        st.plovak.y = 300 + (st.vzpoura ? Math.sin(st.cas * 35) * 5 : Math.sin(st.cas * 6) * 2);
        if (rnd() < 0.12) kruh(st.plovak.x, st.plovak.y, 25);
        if (st.napeti >= 100) { st.odeslano = true; strik(st.plovak.x, 300, 20); o.sfx && o.sfx("lov-utek"); o.vysledek && o.vysledek(false); }
        else if (st.vzdal <= 0) { st.odeslano = true; strik(BREH.x + 40, 300, 22); o.vysledek && o.vysledek(true); }
      }
    }

    // ---------------------------------------------------------------- kresba
    function pas(x, y, w, h, hod, barva, popis) {
      g.fillStyle = "rgba(10,8,4,0.7)"; g.fillRect(x - 2, y - 2, w + 4, h + 4);
      g.fillStyle = barva; g.fillRect(x, y, w * clamp(hod, 0, 1), h);
      g.strokeStyle = "rgba(232,194,122,0.7)"; g.lineWidth = 1.5; g.strokeRect(x - 2, y - 2, w + 4, h + 4);
      if (popis) { g.fillStyle = "#f3e6c8"; g.font = "600 15px Georgia, serif"; g.textAlign = "left"; g.fillText(popis, x, y - 7); }
    }
    function napis(t, y, barva) {
      g.textAlign = "center"; g.font = "bold 24px Georgia, serif"; g.lineWidth = 4; g.strokeStyle = "rgba(0,0,0,0.75)";
      g.strokeText(t, W / 2, y); g.fillStyle = barva || "#f3e6c8"; g.fillText(t, W / 2, y);
    }
    function kresli() {
      g.setTransform(meritko, 0, 0, meritko, 0, 0);
      if (bg.complete && bg.naturalWidth) {
        const sw = bg.naturalWidth, sh = sw * H / W;
        g.drawImage(bg, 0, Math.max(0, (bg.naturalHeight - sh) * 0.6), sw, sh, 0, 0, W, H);
      } else { g.fillStyle = "#1d3a4a"; g.fillRect(0, 0, W, H); }
      // tmavší voda dole, stíny ryb
      const v = g.createLinearGradient(0, 290, 0, H); v.addColorStop(0, "rgba(10,30,40,0)"); v.addColorStop(1, "rgba(5,20,30,0.45)");
      g.fillStyle = v; g.fillRect(0, 290, W, H - 290);
      for (const s of st.stiny) {
        g.save(); g.translate(s.x, s.y); g.scale(s.v > 0 ? 1 : -1, 1);
        g.fillStyle = "rgba(10,25,30,0.35)";
        g.beginPath(); g.ellipse(0, 0, s.vel, s.vel * 0.35, 0, 0, 7); g.fill();
        g.beginPath(); g.moveTo(-s.vel, 0); g.lineTo(-s.vel - 14, -8 + Math.sin(s.f) * 4); g.lineTo(-s.vel - 14, 8 + Math.sin(s.f) * 4); g.closePath(); g.fill();
        g.restore();
      }
      for (const r of st.kruhy) { g.strokeStyle = `rgba(255,255,255,${r.a * 0.6})`; g.lineWidth = 1.5; g.beginPath(); g.ellipse(r.x, r.y, r.r, r.r * 0.35, 0, 0, 7); g.stroke(); }
      // prut a vlasec
      const spicka = { x: 210, y: 150 + (st.faze === "fight" && st.drz ? 25 : 0) };
      g.strokeStyle = "#4a3018"; g.lineWidth = 7; g.beginPath(); g.moveTo(40, H - 10); g.lineTo(spicka.x, spicka.y); g.stroke();
      if (st.faze !== "nahod" || st.odeslano) {
        g.strokeStyle = st.faze === "fight" && st.napeti > 75 ? "rgba(255,120,100,0.9)" : "rgba(235,235,235,0.7)"; g.lineWidth = 1.3;
        g.beginPath(); g.moveTo(spicka.x, spicka.y);
        const prov = st.faze === "fight" ? 0 : 50;
        g.quadraticCurveTo((spicka.x + st.plovak.x) / 2, Math.max(spicka.y, st.plovak.y) + prov, st.plovak.x, st.plovak.y); g.stroke();
        // splávek
        g.save(); g.translate(st.plovak.x, st.plovak.y + st.ponor * 12);
        g.fillStyle = "#c8312a"; g.beginPath(); g.ellipse(0, -6, 6, 9, 0, 0, 7); g.fill();
        g.fillStyle = "#f4efe2"; g.fillRect(-1.5, -20, 3, 9);
        g.restore();
      }
      for (const p of st.kapky) { g.fillStyle = `rgba(220,240,255,${p.z})`; g.beginPath(); g.arc(p.x, p.y, 2.5, 0, 7); g.fill(); }
      // ukazatele
      if (st.faze === "nahod") {
        pas(W / 2 - 200, 60, 400, 18, st.sila / 100, st.sila > 70 ? "#e8c27a" : "#7fb04a", o.en ? "Cast power" : "Síla hodu");
        napis(st.drz ? (o.en ? "Release at the right moment!" : "Pusť ve správnou chvíli – dál = větší ryby!") : (o.en ? "Hold to cast" : "Drž a nahoď"), H - 30);
      } else if (st.faze === "wait") {
        const t = (performance.now() - st.prijato) / 1000;
        napis(st.ponor >= 1 ? (o.en ? "BITE! Strike now!" : "ZÁBĚR! Zasekni!") : (o.en ? "Watch the float…" : "Sleduj splávek… (ťukání není záběr)"), H - 30, st.ponor >= 1 ? "#ffd04a" : null);
        if (t < 0.2) g.globalAlpha = 1;
      } else if (st.faze === "fight") {
        pas(40, 50, 300, 16, st.napeti / 100, st.napeti > 75 ? "#d8402f" : st.napeti > 45 ? "#d89a2f" : "#7fb04a", (o.en ? "Line tension " : "Napětí vlasce ") + Math.round(st.napeti) + " %");
        pas(W - 340, 50, 300, 16, 1 - st.vzdal / 100, "#6fb3e8", o.en ? "Fish to the bank" : "Ryba ke břehu");
        napis(st.vzpoura ? (o.en ? "It's fighting – let go!" : "Vzpouzí se – pusť!") : (o.en ? "Hold to reel in" : "Drž a navíjej"), H - 30, st.vzpoura ? "#ff8a70" : null);
      }
    }
    let posl = performance.now(), raf = 0;
    function smycka(ted) { const dt = Math.min(0.05, (ted - posl) / 1000); posl = ted; krok(dt); kresli(); raf = requestAnimationFrame(smycka); }
    raf = requestAnimationFrame(smycka);

    function update(f) {
      if (!f) return;
      if (f.stage !== st.faze) {
        st.faze = f.stage; st.odeslano = false; st.drz = false;
        if (f.stage === "nahod") { st.sila = 0; st.smer = 1; }
        if (f.stage === "wait") {
          st.prijato = performance.now(); st.za = f.za; st.okno = f.okno; st.tuky = f.tuky || []; st.zaberBylo = false;
          st.cil = 300 + (f.sila ?? 50) / 100 * 560; st.plovak = { x: st.cil, y: 300 };
        }
        if (f.stage === "fight") { st.par = f.par; sem = (f.par.seed % 2147483646) + 1; st.vzdal = 100; st.napeti = 25; st.vzpoura = false; st.vzpDo = 1.2; }
      }
    }
    function znic() { cancelAnimationFrame(raf); window.removeEventListener("keydown", kd); window.removeEventListener("keyup", ku); if (ro) ro.disconnect(); cv.remove(); }
    return { update, znic, dolu, nahoru };
  }
  window.KSRyba2 = { vytvor };
})();
