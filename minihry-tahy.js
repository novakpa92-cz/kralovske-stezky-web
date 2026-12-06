/* Královské stezky 1.0-3-73 (Pavel 2. 12.: „udělej animace nové, zajímavé — tohle je to samé pořád dokola“)
   Nové kroky řemeslných miniher. Doplňují MP_TYPY z hra.js (drž, terče, okamžik, kolo, náklon) o skutečné pohyby:
     michani  — krouživé míchání vařečkou / drcení v hmoždíři / otáčení rožněm (tempo v pásmu)
     steh     — vedení nůžek, jehly či pilníku po křídové čáře (tah prstem / myší)
     rytmus   — údery kladivem do rytmu: kruh se stahuje k cíli, udeř, když se potkají
     naleva   — nalévání do korbele / baňky po rysku (s pěnou a doběhem)
     obsluha  — hospoda: hosté u stolů chtějí pivo, víno, chléb… vezmi z pultu a odnes
     vyvaha   — nést vědro, tác nebo tlačit vozík: drž rovnováhu proti kymácení
     poradi   — přidat suroviny ve správném pořadí (zapamatuj si recept)
     trideni  — třídit rudu od hlušiny, léčivé byliny od plevele (vlevo / vpravo)
   Malované předměty jsou v img/mini/prop-*.webp (ComfyUI); když chybí, kreslí se jednoduše kódem.
   Každý krok volá dalsi(0–1); obtížnost t 0–1. */
"use strict";
(() => {
  if (typeof MP_TYPY === "undefined") return;
  const IMGC = {};
  const prop = (n) => { if (!IMGC[n]) { const i = new Image(); i.src = IMG_BASE + "mini/prop-" + n + ".webp"; IMGC[n] = i; } return IMGC[n]; };
  const ok = (i) => i && i.complete && i.naturalWidth > 0;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const cas = (sc) => { const d = document.createElement("div"); d.className = "mp-cas"; d.innerHTML = "<i></i>"; sc.append(d); return d.firstChild; };
  // plátno přes celou scénu — ostré na mobilu i na 4K
  function platno(sc, vyska = 240, cls = "") {
    const c = document.createElement("canvas"); c.className = "mp-platno " + cls; sc.append(c);
    const x = c.getContext("2d");
    const fit = () => { const r = c.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); c.width = Math.round((r.width || 520) * d); c.height = Math.round(vyska * d); c.style.height = vyska + "px"; x.setTransform(d, 0, 0, d, 0, 0); };
    fit(); const W = () => c.width / Math.min(2, devicePixelRatio || 1), H = () => vyska;
    return { c, x, W, H, fit, bod: (e) => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * W() / r.width, (e.clientY - r.top) * H() / r.height]; } };
  }
  const obr = (x, i, cx, cy, w, rot = 0, a = 1) => { if (!ok(i)) return false; const h = w * i.naturalHeight / i.naturalWidth;
    x.save(); x.globalAlpha = a; x.translate(cx, cy); x.rotate(rot); x.drawImage(i, -w / 2, -h / 2, w, h); x.restore(); return true; };
  const pokyn = (ovl, t) => { ovl.innerHTML = `<small class="muted">${esc(L(t))}</small>`; };
  const smycka = (fn) => { let raf, last = performance.now(), zivy = true; const k = (now) => { if (!zivy) return; const dt = Math.min(50, now - last) / 1000; last = now; if (fn(now, dt) === false) return; raf = requestAnimationFrame(k); }; raf = requestAnimationFrame(k); return () => { zivy = false; cancelAnimationFrame(raf); }; };

  // ---------------------------------------------------------------- míchání: krouž kolem středu nádoby
  MP_TYPY.michani = (sc, ovl, t, f, dalsi, setStop) => {
    const dotyk = document.documentElement.classList.contains("mobil");   // 1.0-3-105 (Pavel: kruh malý a strašně citlivý): na telefonu větší a klidnější
    const P = platno(sc, dotyk ? Math.min(380, Math.round(innerHeight * 0.45)) : 250, "kruh"), v = f.vzhled || "hrnec", dur = 7000 - t * 1000;
    const nadoba = prop(v === "hmozdir" ? "hmozdir-shora" : v === "roznen" ? "roznen" : v === "korbel" ? "korbel-shora" : "hrnec-shora"),
      nastroj = prop(v === "hmozdir" ? "palicka" : v === "roznen" ? "klika" : v === "korbel" ? "kartac" : "varecka");
    const lo = (1.6 + t * 0.6) * (dotyk ? 0.75 : 1), hi = (3.4 - t * 0.5) * (dotyk ? 1.35 : 1);           // otáčky za sekundu (rad/s / 2π ≈)
    let uhel = 0, posl = null, rych = 0, uvnitr = 0, t0 = performance.now(), drzi = false, vir = 0;
    const cs = cas(sc);
    pokyn(ovl, f.p2 || ["Krouži myší (prstem) kolem nádoby — ani zbrkle, ani líně. Ručička vpravo musí zůstat v zeleném.", "Circle steadily — keep the gauge in the green."]);
    let poslT = 0;
    const pohyb = (e) => { const [px, py] = P.bod(e), cx = P.W() / 2, cy = P.H() / 2 + 5, a = Math.atan2(py - cy, px - cx), tt = e.timeStamp || performance.now();
      if (posl !== null && drzi) { let d = a - posl; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; uhel += d;
        // 1.0-3-105: rychlost podle skutečného času (ne podle počtu událostí – telefon jich posílá jinak často než myš) → otáčky za sekundu × 6 (jako dřív při 60 událostech za s)
        const dts = Math.max(0.008, Math.min(0.1, (tt - poslT) / 1000)); rych = rych * (dotyk ? 0.9 : 0.75) + (Math.abs(d) / dts / 6.28 * 6) * (dotyk ? 0.1 : 0.25); }
      posl = a; poslT = tt; };
    P.c.addEventListener("pointerdown", (e) => { e.preventDefault(); drzi = true; posl = null; try { P.c.setPointerCapture(e.pointerId); } catch {} pohyb(e); });
    P.c.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") drzi = true; pohyb(e); });
    P.c.addEventListener("pointerup", () => { drzi = false; }); P.c.addEventListener("pointercancel", () => { drzi = false; });
    setStop(smycka((now, dt) => {
      rych *= Math.pow(0.35, dt); const okk = rych >= lo && rych <= hi; if (okk) uvnitr += dt; vir += rych * dt * 2.2;
      const x = P.x, W = P.W(), H = P.H(), cx = W / 2, cy = H / 2 + 5, R = Math.min(W, H) * 0.42;
      x.clearRect(0, 0, W, H);
      if (!obr(x, nadoba, cx, cy, R * 2.3)) { x.fillStyle = "#3a2a1c"; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fill(); x.fillStyle = v === "hmozdir" ? "#5d6b32" : "#7a4a1c"; x.beginPath(); x.arc(cx, cy, R * 0.82, 0, 7); x.fill(); }
      x.save(); x.translate(cx, cy); x.globalAlpha = 0.35 + Math.min(0.4, rych / 8);              // vír v nádobě
      for (let k = 0; k < 3; k++) { x.strokeStyle = v === "hmozdir" ? "#c8d890" : "#f3d9a0"; x.lineWidth = 2; x.beginPath(); x.arc(0, 0, R * (0.25 + k * 0.18), vir + k, vir + k + 1.6); x.stroke(); }
      x.restore();
      const na = uhel, nx = cx + Math.cos(na) * R * 0.5, ny = cy + Math.sin(na) * R * 0.5;
      if (!obr(x, nastroj, nx, ny - R * 0.35, R * 0.9, na * 0.15)) { x.strokeStyle = "#a8743a"; x.lineWidth = 8; x.lineCap = "round"; x.beginPath(); x.moveTo(nx, ny); x.lineTo(nx + 30, ny - R); x.stroke(); }
      const gx = W - 26, gh = H - 40;                                                            // ukazatel tempa
      x.fillStyle = "#1a120c"; x.fillRect(gx - 8, 20, 16, gh); x.fillStyle = "#4a7a2a88"; x.fillRect(gx - 8, 20 + gh * (1 - hi / 5), 16, gh * (hi - lo) / 5);
      const yv = 20 + gh * (1 - clamp(rych / 5, 0, 1)); x.fillStyle = okk ? "#9be15d" : "#fff"; x.fillRect(gx - 12, yv - 2, 24, 4);
      if (okk && Math.random() < 0.3) mpFx("drz", { v: 60, lo: 50, hi: 70, ok: true });
      const pr = (now - t0) / dur; cs.style.width = Math.min(100, pr * 100) + "%";
      if (pr >= 1) { dalsi(Math.min(1, uvnitr / (dur / 1000) * 1.3)); return false; }
    }));
  };

  // ---------------------------------------------------------------- steh: veď nástroj po křídové čáře
  MP_TYPY.steh = (sc, ovl, t, f, dalsi, setStop) => {
    const P = platno(sc, 240, "steh"), v = f.vzhled || "latka", dur = 9000 - t * 2500, tol = 16 - t * 6;
    const podklad = prop(v === "plech" || v === "cepel" ? "plech" : v === "kuze" ? "kuze" : v === "drevo" ? "prkno" : "platno"),
      nastroj = prop(v === "latka" && f.n && /stříh|cut/i.test(L(f.n)) ? "nuzky" : v === "latka" || v === "kuze" ? "jehla" : v === "drevo" ? "nuz" : "pilnik");
    // náhodná křivka (vlnka, oblouk nebo zub) v souřadnicích 0–1
    const druh = Math.floor(Math.random() * 3), body = [];
    for (let k = 0; k <= 60; k++) { const u = k / 60, y = druh === 0 ? 0.5 + 0.22 * Math.sin(u * Math.PI * 2 + 0.6) : druh === 1 ? 0.78 - 0.5 * Math.sin(u * Math.PI) : 0.5 + (u % 0.25 < 0.125 ? 1 : -1) * 0.12 * (1 - Math.abs((u % 0.125) / 0.0625 - 1));
      body.push([0.08 + u * 0.84, y]); }
    let idx = 0, chyby = 0, drzi = false, hrot = null, t0 = performance.now();
    const hotove = [];
    const cs = cas(sc);
    pokyn(ovl, f.p2 || ["Chyť nástroj na začátku čáry (zlatý bod) a veď ho po ní až na konec. Mimo čáru se steh kazí.", "Grab at the gold dot and follow the line to its end."]);
    const pt = (k) => [body[k][0] * P.W(), body[k][1] * P.H()];
    const pohyb = (e) => { if (!drzi) return; const [px, py] = P.bod(e); hrot = [px, py];
      for (let k = idx; k < Math.min(body.length, idx + 6); k++) { const [bx, by] = pt(k); const d = Math.hypot(px - bx, py - by);
        if (d < tol) { for (let j = idx; j <= k; j++) hotove[j] = 1; idx = k + 1; if (Math.random() < 0.2) Zvuk.sfx("klik"); return; } }
      const [bx, by] = pt(Math.min(idx, body.length - 1)); if (Math.hypot(px - bx, py - by) > tol * 2.4) { chyby += 0.016; } };
    P.c.addEventListener("pointerdown", (e) => { const [px, py] = P.bod(e), [bx, by] = pt(Math.min(idx, body.length - 1)); if (Math.hypot(px - bx, py - by) < tol * 2.5) { drzi = true; P.c.setPointerCapture(e.pointerId); } });
    P.c.addEventListener("pointermove", pohyb); P.c.addEventListener("pointerup", () => { drzi = false; });
    setStop(smycka((now) => {
      const x = P.x, W = P.W(), H = P.H(); x.clearRect(0, 0, W, H);
      if (ok(podklad)) { x.save(); x.globalAlpha = 0.95; const s = Math.max(W / podklad.naturalWidth, H / podklad.naturalHeight); x.drawImage(podklad, (W - podklad.naturalWidth * s) / 2, (H - podklad.naturalHeight * s) / 2, podklad.naturalWidth * s, podklad.naturalHeight * s); x.restore(); }
      else { x.fillStyle = v === "plech" || v === "cepel" ? "#4b4f55" : v === "drevo" ? "#6b4a2a" : "#3a3f5a"; x.fillRect(0, 0, W, H); }
      x.lineWidth = 3; x.setLineDash([7, 6]); x.strokeStyle = v === "plech" || v === "cepel" ? "#f2d38acc" : "#f4f0e0dd"; x.beginPath(); body.forEach((b, k) => { const [px, py] = pt(k); k ? x.lineTo(px, py) : x.moveTo(px, py); }); x.stroke(); x.setLineDash([]);
      x.lineWidth = 4; x.strokeStyle = v === "plech" || v === "cepel" ? "#fff6d0" : "#7a1a1a"; x.beginPath(); let zac = false;   // hotový šev / řez
      body.forEach((b, k) => { if (!hotove[k]) { zac = false; return; } const [px, py] = pt(k); zac ? x.lineTo(px, py) : x.moveTo(px, py); zac = true; }); x.stroke();
      if (idx < body.length) { const [bx, by] = pt(idx); x.fillStyle = "#f2d38a"; x.beginPath(); x.arc(bx, by, 7 + Math.sin(now / 150) * 2, 0, 7); x.fill(); }
      if (hrot && drzi) { if (!obr(x, nastroj, hrot[0] + 18, hrot[1] - 18, 70, -0.6)) { x.fillStyle = "#ddd"; x.beginPath(); x.arc(hrot[0], hrot[1], 5, 0, 7); x.fill(); } }
      const pr = (now - t0) / dur; cs.style.width = Math.min(100, pr * 100) + "%";
      if (idx >= body.length || pr >= 1) { const hot = hotove.filter(Boolean).length / body.length; dalsi(clamp(hot * 1.05 - chyby * 0.5, 0, 1)); return false; }
    }));
  };

  // ---------------------------------------------------------------- rytmus: kruh se stahuje — udeř, až se potká s cílem
  MP_TYPY.rytmus = (sc, ovl, t, f, dalsi, setStop) => {
    const P = platno(sc, 240, "rytmus"), v = f.vzhled || "zhavy", N = f.uderu || 6, perioda = 1300 - t * 420;
    const podklad = prop(v === "zhavy" ? "kovadlina-zhavy" : v === "skala" ? "skala-zila" : v === "poleno" ? "spalek-poleno" : v === "latka" ? "platno" : v === "maso" ? "roznen-maso" : "kovadlina-plech"),
      nastroj = prop(v === "skala" ? "krumpac" : v === "poleno" ? "sekera" : v === "latka" ? "jehla" : v === "maso" ? "roznen-hrot" : "kladivo");
    let n = 0, body = 0, cil = null, start = 0, uder = 0, zpr = "", zprT = 0;
    const nove = (now) => { cil = [0.25 + Math.random() * 0.5, 0.35 + Math.random() * 0.35]; start = now; };
    const ukaz = ovl; ukaz.innerHTML = `<button class="btn primary mp-ted">${esc(L(f.b || ["Udeřit!", "Strike!"]))}</button><small class="muted">${esc(L(["Rozhoduje okamžik, ne místo: ťukni (kamkoli na obraz nebo na tlačítko), když se zlatý kruh stáhne na malý kroužek.", "Strike when the ring closes on the target."]))}</small><div class="mp-pocit"></div>`;
    const poc = ukaz.querySelector(".mp-pocit");
    const dotyk = document.documentElement.classList.contains("mobil");   // 1.0-3-105 (Pavel: „neuznává moje ťuknutí“): na dotyk širší okno
    const udeř = (now, naCil) => { if (!cil) return; const fz = clamp((now - start) / perioda, 0, 2), d = Math.abs(fz - 1), k = dotyk ? 1.7 : 1;
      let sk = d < 0.07 * k ? 1 : d < 0.16 * k ? 0.7 : d < 0.28 * k ? 0.35 : 0;
      if (naCil && !sk && fz > 0.45) sk = 0.35;                       // trefa přímo do zlatého kroužku se počítá aspoň jako „ujelo“
      body += sk; n++; uder = now;   // 1.0-3-108: tohle se v 1.0-3-107 omylem ocitlo v komentáři → zásahy se nepočítaly
      zpr = sk >= 1 ? L(["Přesně!", "Perfect!"]) : sk >= 0.7 ? L(["Dobře", "Good"]) : sk ? L(["Ujelo", "Off"]) : L(["Vedle", "Miss"]); zprT = now;
      const r = P.c.getBoundingClientRect(); mpFx(sk ? "zasah" : "vedle", { x: r.left + cil[0] * r.width, y: r.top + cil[1] * r.height });
      Zvuk.sfx(sk ? (f.zvuk || "kovadlina") : "klik"); poc.textContent = n + " / " + N;
      if (n >= N) { cil = null; setTimeout(() => dalsi(body / N), 350); } else nove(now + 250); };
    const cas = (e) => (e && e.timeStamp && Math.abs(performance.now() - e.timeStamp) < 300 ? e.timeStamp : performance.now());   // čas samotného dotyku, ne zpracování
    ukaz.querySelector(".mp-ted").onpointerdown = (e) => { e.preventDefault(); udeř(cas(e)); };
    P.c.addEventListener("pointerdown", (e) => { e.preventDefault(); const [px, py] = P.bod(e), naCil = cil && Math.hypot(px - cil[0] * P.W(), py - cil[1] * P.H()) < 42; udeř(cas(e), naCil); });
    const kl = (e) => { if (e.code === "Space" && !e.repeat) { e.preventDefault(); udeř(performance.now()); } }; addEventListener("keydown", kl);
    poc.textContent = "0 / " + N; nove(performance.now() + 400);
    const stop = smycka((now) => {
      const x = P.x, W = P.W(), H = P.H(); x.clearRect(0, 0, W, H);
      if (ok(podklad)) { const s = Math.min(W / podklad.naturalWidth, H / podklad.naturalHeight) * 1.05; x.drawImage(podklad, (W - podklad.naturalWidth * s) / 2, (H - podklad.naturalHeight * s) / 2, podklad.naturalWidth * s, podklad.naturalHeight * s); }
      else { x.fillStyle = "#2a2018"; x.fillRect(0, 0, W, H); x.fillStyle = v === "zhavy" ? "#c2410c" : "#5d6066"; x.fillRect(W * 0.2, H * 0.3, W * 0.6, H * 0.45); }
      if (cil && now >= start) { const fz = (now - start) / perioda, cx = cil[0] * W, cy = cil[1] * H;
        x.strokeStyle = "#fff6c8"; x.lineWidth = 3; x.beginPath(); x.arc(cx, cy, 16, 0, 7); x.stroke();
        x.fillStyle = v === "zhavy" ? "#ffb02e88" : "#f2d38a55"; x.beginPath(); x.arc(cx, cy, 14, 0, 7); x.fill();
        const r = 16 + Math.max(0, 1 - fz) * 70; x.strokeStyle = fz > 1.3 ? "#b0402a" : "#f2d38a"; x.lineWidth = 3; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.stroke();
        if (fz > 1.45) { n++; poc.textContent = n + " / " + N; zpr = L(["Pozdě", "Late"]); zprT = now; if (n >= N) { cil = null; setTimeout(() => dalsi(body / N), 300); } else nove(now + 200); } }
      if (cil) { const kx = cil[0] * W + 60, ky = cil[1] * H - 30, zdvih = Math.max(0, 1 - (now - uder) / 160);   // nástroj nad cílem, při úderu dopadne
        obr(x, nastroj, kx - zdvih * 8, ky + zdvih * 26, 110, -0.9 + zdvih * 0.9); }
      if (now - zprT < 600) { x.font = "700 20px Georgia,serif"; x.textAlign = "center"; x.fillStyle = "#fff3cf"; x.fillText(zpr, W / 2, 28); }
    });
    setStop(() => { stop(); removeEventListener("keydown", kl); });
  };

  // ---------------------------------------------------------------- nalévání: drž a nalévej po rysku (s doběhem)
  MP_TYPY.naleva = (sc, ovl, t, f, dalsi, setStop) => {
    const P = platno(sc, 250, "naleva"), v = f.vzhled || "pivo";
    const nadoba = prop(v === "banka" ? "banka" : v === "hrnek" ? "hrnek" : "korbel"), zdroj = prop(v === "pivo" ? "sud-cep" : "dzban");
    const cil = 0.62 + Math.random() * 0.22, sirka = 0.09 - t * 0.04;
    let hladina = 0, pena = 0, prutok = 0, drzi = false, hotovo = false, kapky = [];
    ovl.innerHTML = `<button class="btn primary mp-drz">${esc(L(f.b || ["Nalévat", "Pour"]))}</button><small class="muted">${esc(L(["Drž tlačítko (nebo mezerník) a pusť, ať hladina skončí mezi ryskami. Po puštění ještě chvíli dotéká.", "Hold to pour; release so the level stops between the marks."]))}</small>`;
    const b = ovl.querySelector(".mp-drz");
    const dolu = (e) => { e && e.preventDefault(); if (!hotovo) drzi = true; }, nahoru = () => { if (drzi) { drzi = false; setTimeout(konec, 900); } };
    const konec = () => { if (hotovo) return; hotovo = true; const d = Math.abs(hladina - cil); dalsi(hladina > 1 ? 0 : d <= sirka / 2 ? 1 - d / sirka * 0.4 : clamp(0.7 - (d - sirka / 2) * 4, 0, 1)); };
    b.addEventListener("pointerdown", dolu); addEventListener("pointerup", nahoru);
    const kd = (e) => { if (e.code === "Space") { e.preventDefault(); if (!e.repeat) dolu(); } }, ku = (e) => { if (e.code === "Space") nahoru(); };
    addEventListener("keydown", kd); addEventListener("keyup", ku);
    const stop = smycka((now, dt) => {
      prutok = drzi ? Math.min(1, prutok + dt * 3) : Math.max(0, prutok - dt * 2.2);
      hladina += prutok * dt * (0.16 + t * 0.1); if (v === "pivo") pena = clamp(pena + prutok * dt * 0.5 - dt * 0.08, 0, 0.12);
      if (hladina > 1.02 && !hotovo) { hotovo = true; Zvuk.sfx("voda"); setTimeout(() => dalsi(0), 500); }
      const x = P.x, W = P.W(), H = P.H(); x.clearRect(0, 0, W, H);
      const nx = W * 0.58, ny = H * 0.6, nw = Math.min(150, W * 0.3), nh = H * 0.62, top = ny - nh / 2 + nh * 0.1, dno = ny + nh / 2 - nh * 0.08;
      const yh = dno - (dno - top) * clamp(hladina, 0, 1.05);
      if (!obr(x, nadoba, nx, ny, nw * 1.25)) { x.strokeStyle = "#8a6a3c"; x.lineWidth = 4; x.strokeRect(nx - nw * 0.38, top, nw * 0.76, dno - top); }
      x.save(); x.beginPath(); x.rect(nx - nw * 0.36, top, nw * 0.72, dno - top); x.clip();   // tekutina v nádobě
      x.fillStyle = v === "pivo" ? "#c98a1e" : v === "banka" ? "#5a8a3a" : v === "vino" ? "#6a1426" : "#8a5a2a"; x.globalAlpha = 0.82; x.fillRect(nx - nw, yh, nw * 2, dno - yh + 4);
      if (pena > 0.005) { x.fillStyle = "#f4ecd8"; x.fillRect(nx - nw, yh - (dno - top) * pena, nw * 2, (dno - top) * pena); }
      x.restore();
      const y1 = dno - (dno - top) * (cil + sirka / 2), y2 = dno - (dno - top) * (cil - sirka / 2);       // rysky
      x.strokeStyle = "#f2d38a"; x.lineWidth = 2; [y1, y2].forEach((yy) => { x.beginPath(); x.moveTo(nx + nw * 0.42, yy); x.lineTo(nx + nw * 0.62, yy); x.stroke(); });
      x.fillStyle = "#f2d38a33"; x.fillRect(nx + nw * 0.42, y1, nw * 0.2, y2 - y1);
      const naklon = -0.2 - prutok * 0.9;                                                                     // džbán / čep
      if (!obr(x, zdroj, nx - nw * 0.85, top - 34, nw * 1.05, v === "pivo" ? 0 : naklon)) { x.fillStyle = "#6b4a2a"; x.fillRect(nx - nw * 1.2, top - 70, nw * 0.6, 60); }
      if (prutok > 0.05) { x.strokeStyle = v === "pivo" ? "#d99a2a" : v === "banka" ? "#7aaa4a" : "#8a5a2a"; x.lineWidth = 2 + prutok * 5; x.beginPath(); x.moveTo(nx - nw * 0.25, top - 8); x.quadraticCurveTo(nx - nw * 0.1, top + 10, nx - nw * 0.05, yh); x.stroke();
        if (Math.random() < prutok) kapky.push([nx + (Math.random() - 0.5) * 20, yh, (Math.random() - 0.5) * 60, -60 - Math.random() * 60, 0]); }
      kapky = kapky.filter((k) => (k[4] += dt) < 0.5); kapky.forEach((k) => { k[0] += k[2] * dt; k[1] += k[3] * dt; k[3] += 400 * dt; x.fillStyle = "#f4ecd8aa"; x.fillRect(k[0], k[1], 2, 2); });
    });
    setStop(() => { stop(); removeEventListener("pointerup", nahoru); removeEventListener("keydown", kd); removeEventListener("keyup", ku); });
  };

  // ---------------------------------------------------------------- obsluha v hospodě: hosté chtějí, ty neseš
  MP_TYPY.obsluha = (sc, ovl, t, f, dalsi, setStop) => {
    const ZBOZI = [["pivo", "🍺", ["Pivo", "Beer"]], ["vino", "🍷", ["Víno", "Wine"]], ["chleb", "🍞", ["Chléb", "Bread"]], ["polevka", "🥣", ["Polévka", "Soup"]], ["klobasa", "🌭", ["Klobása", "Sausage"]]];
    const dur = 26000 - t * 6000, trpelivost = 7500 - t * 2500, STOLY = 4;
    let ruka = null, obslouzeno = 0, chyby = 0, prisli = 0, t0 = performance.now();
    const hoste = Array.from({ length: STOLY }, () => null);
    sc.innerHTML = `<div class="ob-hospoda"><div class="ob-stoly">${hoste.map((_, k) => `<button type="button" class="ob-stul" data-s="${k}"><span class="ob-host"></span><span class="ob-chce"></span><i class="ob-trp"></i></button>`).join("")}</div>
      <div class="ob-pult">${ZBOZI.map(([k, e, n]) => `<button type="button" class="ob-zbozi" data-z="${k}"><img alt="" src="${IMG_BASE}mini/prop-${k}.webp" data-pryc-pri-chybe><span>${e}</span><small>${esc(L(n))}</small></button>`).join("")}</div></div>`;
    const cs = cas(sc);
    pokyn(ovl, ["Vezmi z pultu, co host chce, a klikni na jeho stůl. Nečekej — hosté ztrácejí trpělivost.", "Take what a guest wants from the counter, then click the table."]);
    const stoly = [...sc.querySelectorAll(".ob-stul")], zbozi = [...sc.querySelectorAll(".ob-zbozi")];
    sc.querySelector(".ob-hospoda").style.setProperty("--stul", `url(${IMG_BASE}mini/prop-stul.webp)`);
    const kresli = (now) => stoly.forEach((el, k) => { const h = hoste[k]; el.classList.toggle("prazdny", !h);
      el.querySelector(".ob-host").style.backgroundImage = h ? `url(${IMG_BASE}mini/prop-host-${h.typ}.webp)` : "";
      el.querySelector(".ob-chce").textContent = h ? ZBOZI.find((z) => z[0] === h.chce)[1] : "";
      el.querySelector(".ob-trp").style.width = h ? clamp(100 - (now - h.od) / trpelivost * 100, 0, 100) + "%" : "0"; });
    zbozi.forEach((b) => b.onclick = () => { ruka = b.dataset.z; zbozi.forEach((x) => x.classList.toggle("vruce", x === b)); Zvuk.sfx("klik"); });
    stoly.forEach((el, k) => el.onclick = () => { const h = hoste[k]; if (!h || !ruka) return;
      if (h.chce === ruka) { obslouzeno++; hoste[k] = null; el.classList.add("diky"); setTimeout(() => el.classList.remove("diky"), 400); Zvuk.sfx("mince"); }
      else { chyby++; el.classList.add("spatne"); setTimeout(() => el.classList.remove("spatne"), 400); Zvuk.sfx("klik"); }
      ruka = null; zbozi.forEach((x) => x.classList.remove("vruce")); });
    let dalsiHost = performance.now() + 500;
    setStop(smycka((now) => {
      if (now > dalsiHost) { const vol = hoste.map((h, k) => h ? -1 : k).filter((k) => k >= 0); if (vol.length) { const k = vol[Math.floor(Math.random() * vol.length)];
        hoste[k] = { chce: ZBOZI[Math.floor(Math.random() * ZBOZI.length)][0], od: now, typ: 1 + Math.floor(Math.random() * 4) }; prisli++; } dalsiHost = now + 1700 - t * 500 + Math.random() * 900; }
      hoste.forEach((h, k) => { if (h && now - h.od > trpelivost) { hoste[k] = null; chyby += 0.5; stoly[k].classList.add("odesel"); setTimeout(() => stoly[k].classList.remove("odesel"), 500); } });
      kresli(now);
      const pr = (now - t0) / dur; cs.style.width = Math.min(100, pr * 100) + "%";
      if (pr >= 1) { dalsi(clamp((obslouzeno - chyby * 0.6) / Math.max(4, prisli * 0.8), 0, 1)); return false; }
    }));
  };

  // ---------------------------------------------------------------- rovnováha: nes vědro / tác / tlač vozík, ať se nepřevrhne
  MP_TYPY.vyvaha = (sc, ovl, t, f, dalsi, setStop) => {
    // 1.0-3-121 (Pavel: „minihra je krátká a vozík nejde naklánět“): delší (min. 11 s), nekončí předčasně, ruka působí silněji
    //   a myš se sleduje po celé stránce (ne jen nad plátnem)
    const P = platno(sc, 230, "vyvaha"), v = f.vzhled || "vedro", dur = Math.max(11000, f.dur || 7000), pomalu = f.pomalu || 1, PRIPRAVA = f.priprava || 0;
    const predmet = prop(v === "vozik" ? "vozik" : v === "tac" ? "tac" : v === "plizeni" ? "lucerna" : "vedro");
    let naklon = 0, rych = 0, ruka = 0, uvnitr = 0, rozlito = 0, t0 = performance.now() + PRIPRAVA, cesta = 0;
    const cs = cas(sc);
    pokyn(ovl, f.p2 || ["Pohybuj myší (prstem) doleva a doprava proti kymácení — drž to rovně.", "Move left and right against the sway — keep it level."]);
    const mv = (e) => { const r = P.c.getBoundingClientRect(); if (!r.width) return; ruka = clamp(((e.clientX - r.left) / r.width - 0.5) * 2.4, -1, 1); };
    addEventListener("pointermove", mv); P.c.addEventListener("pointerdown", mv);
    const kl = (e) => { if (e.code === "ArrowLeft") ruka = clamp(ruka - 0.25, -1, 1); if (e.code === "ArrowRight") ruka = clamp(ruka + 0.25, -1, 1); }; addEventListener("keydown", kl);
    const stop = smycka((now, dt) => {
      if (now < t0) {                                     // 1.0-3-75: chvilka na přípravu s návodem, než se vozík rozjede
        const x = P.x, W = P.W(), H = P.H(); x.clearRect(0, 0, W, H);
        obr(x, predmet, W / 2, H * 0.56, Math.min(190, W * 0.4), 0);
        x.fillStyle = "#f2d38a"; x.font = "600 16px serif"; x.textAlign = "center";
        x.fillText(L(["Vozík se nakloní — posuň myš (prst) na stranu, KAM se naklání.", "When it tips, move toward the tipping side."]), W / 2, 26);
        x.fillText(L([`Rozjíždí se za ${Math.ceil((t0 - now) / 1000)}…`, `Starting in ${Math.ceil((t0 - now) / 1000)}…`]), W / 2, 48);
        return;
      }
      dt *= pomalu;
      const tt = (now - t0) / 1000 * pomalu; cesta += dt;
      const vitr = Math.sin(tt * (1.1 + t)) * 0.9 + Math.sin(tt * 2.7 + 1) * (0.5 + t * 0.6) + (Math.random() - 0.5) * 0.6;
      rych += (vitr * (0.8 + t * 0.8) - ruka * 3.4 + naklon * 0.9) * dt * 1.6; rych *= Math.pow(0.35, dt); naklon = clamp(naklon + rych * dt, -1, 1);
      const okk = Math.abs(naklon) < 0.28; if (okk) uvnitr += dt; else rozlito += dt * Math.abs(naklon);
      const x = P.x, W = P.W(), H = P.H(); x.clearRect(0, 0, W, H);
      x.strokeStyle = "#5a432644"; x.lineWidth = 2; for (let k = 0; k < 8; k++) { const px = ((k * 90 - cesta * 120) % (W + 90) + W + 90) % (W + 90) - 45; x.beginPath(); x.moveTo(px, H - 20); x.lineTo(px + 40, H - 20); x.stroke(); }
      x.strokeStyle = "#f2d38a55"; x.setLineDash([4, 6]); x.beginPath(); x.moveTo(W / 2, 20); x.lineTo(W / 2, H - 30); x.stroke(); x.setLineDash([]);
      const cx = W / 2, cy = H * 0.56;
      if (!obr(x, predmet, cx, cy, Math.min(190, W * 0.4), naklon * 0.7)) { x.save(); x.translate(cx, cy); x.rotate(naklon * 0.7); x.fillStyle = "#6b4a2a"; x.fillRect(-50, -40, 100, 80); x.restore(); }
      if (!okk && Math.random() < 0.5) { x.fillStyle = v === "vozik" ? "#7a7a7a" : "#8ab0d0"; x.fillRect(cx + naklon * 80 + (Math.random() - 0.5) * 20, cy - 30 + Math.random() * 30, 3, 3); }
      x.fillStyle = okk ? "#9be15d" : "#e0603a"; x.fillRect(cx - 60, H - 12, 120, 4); x.fillStyle = "#fff"; x.fillRect(cx + naklon * 60 - 2, H - 16, 4, 12);
      if (Math.abs(naklon) > 0.14 && f.sipky) {             // 1.0-3-75: šipka, kam posunout ruku
        const sm = Math.sign(naklon), ax = cx + sm * Math.min(W * 0.38, 210); x.fillStyle = Math.abs(naklon) > 0.28 ? "#ffb35c" : "#f2d38a99";
        x.beginPath(); x.moveTo(ax + sm * 22, cy); x.lineTo(ax - sm * 4, cy - 20); x.lineTo(ax - sm * 4, cy + 20); x.closePath(); x.fill();
        x.font = "600 13px serif"; x.textAlign = "center"; x.fillText(L(["sem", "here"]), ax, cy + 38);
      }
      const pr = (now - t0) / dur; cs.style.width = Math.min(100, pr * 100) + "%";
      if (pr >= 1) { dalsi(clamp(uvnitr / (dur / 1000 * pomalu) * 1.25 - rozlito * 0.1, 0, 1)); return false; }
    });
    setStop(() => { stop(); removeEventListener("keydown", kl); removeEventListener("pointermove", mv); });
  };

  // ---------------------------------------------------------------- pořadí: zapamatuj si recept a přidávej ve správném sledu
  MP_TYPY.poradi = (sc, ovl, t, f, dalsi, setStop) => {
    const S = f.suroviny || [["Byliny", "🌿"], ["Voda", "💧"], ["Med", "🍯"], ["Cibule", "🧅"], ["Syrové maso", "🥩"], ["Mouka", "🌾"]];
    const delka = f.delka || (4 + (t > 0.45 ? 1 : 0)), poradi = Array.from({ length: delka }, () => Math.floor(Math.random() * S.length));
    let k = 0, dobre = 0, faze = "ukaz", tim;
    const dlazdice = (j, cls = "") => `<button type="button" class="po-s ${cls}" data-j="${j}"><img alt="" src="${ICON_SRC(S[j][0])}" data-pryc-pri-chybe><span>${S[j][1]}</span><small>${esc(S[j][0])}</small></button>`;
    sc.innerHTML = `<div class="po"><div class="po-recept"></div><div class="po-volby">${S.map((_, j) => dlazdice(j)).join("")}</div></div>`;
    const rec = sc.querySelector(".po-recept"), volby = [...sc.querySelectorAll(".po-volby .po-s")];
    pokyn(ovl, ["Zapamatuj si, v jakém pořadí se suroviny přidávají. Pak je přidej sám.", "Remember the order, then add them yourself."]);
    let i = 0;
    const ik = (j) => `<img alt="" src="${ICON_SRC(S[j][0])}" onerror="this.replaceWith(document.createTextNode('${S[j][1]}'))">`;
    const ukaz = () => { if (i < poradi.length) { rec.innerHTML = poradi.slice(0, i + 1).map((j, n) => `<span class="po-krok${n === i ? " nove" : ""}">${ik(j)}</span>`).join("<b>→</b>"); i++; tim = setTimeout(ukaz, 900 - t * 250); }
      else tim = setTimeout(() => { faze = "hraj"; rec.innerHTML = poradi.map(() => `<span class="po-krok skryty">?</span>`).join("<b>→</b>"); volby.forEach((b) => b.disabled = false); }, 900); };
    volby.forEach((b) => { b.disabled = true; b.onclick = () => { if (faze !== "hraj") return; const j = +b.dataset.j, sp = rec.querySelectorAll(".po-krok");
      const okk = j === poradi[k]; if (okk) dobre++; sp[k].innerHTML = ik(j); sp[k].className = "po-krok " + (okk ? "ok" : "ne"); Zvuk.sfx(okk ? "mince" : "klik");
      mpFx(okk ? "zasah" : "vedle", {}); k++; if (k >= poradi.length) { faze = "konec"; setTimeout(() => dalsi(dobre / poradi.length), 500); } }; });
    tim = setTimeout(ukaz, 400);
    setStop(() => clearTimeout(tim));
  };

  // ---------------------------------------------------------------- třídění: vlevo / vpravo, než to sjede ze skluzu
  MP_TYPY.trideni = (sc, ovl, t, f, dalsi, setStop) => {
    const D = f.druhy || [[["Ruda", "Ore"], ["Stříbrná ruda", "Železná ruda"]], [["Hlušina", "Waste"], ["Kámen", "Uhlí"]]];
    const N = 10, cas_ = 1900 - t * 700;
    let n = 0, dobre = 0, ted = null, tim;
    sc.innerHTML = `<div class="tr"><button type="button" class="tr-kos" data-k="0"><b>← ${esc(L(D[0][0]))}</b></button><div class="tr-skluz"><div class="tr-vec"></div><i class="tr-cas"></i></div><button type="button" class="tr-kos" data-k="1"><b>${esc(L(D[1][0]))} →</b></button></div>`;
    const vec = sc.querySelector(".tr-vec"), ci = sc.querySelector(".tr-cas"), cs = cas(sc);
    pokyn(ovl, ["Rozhoď, co jede po skluzu: klikni na koš, šipku nebo přejeď prstem doleva / doprava.", "Sort left or right: click a bin, arrow keys or swipe."]);
    const dalsiVec = () => { if (n >= N) { clearTimeout(tim); dalsi(dobre / N); return; } const k = Math.random() < 0.5 ? 0 : 1, jm = D[k][1][Math.floor(Math.random() * D[k][1].length)];
      ted = k; vec.className = "tr-vec prijizdi"; vec.innerHTML = `<img alt="" src="${ICON_SRC(jm)}"><small>${esc(jm)}</small>`; void vec.offsetWidth; vec.className = "tr-vec";
      ci.style.transition = "none"; ci.style.width = "100%"; void ci.offsetWidth; ci.style.transition = `width ${cas_}ms linear`; ci.style.width = "0";
      clearTimeout(tim); tim = setTimeout(() => vyber(-1), cas_); };
    const vyber = (k) => { if (ted === null) return; const okk = k === ted; if (okk) dobre++; n++; Zvuk.sfx(okk ? "mince" : "klik"); mpFx(okk ? "zasah" : "vedle", {});
      vec.className = "tr-vec " + (k === 0 ? "vlevo" : k === 1 ? "vpravo" : "dolu") + (okk ? " ok" : " ne"); ted = null; cs.style.width = n / N * 100 + "%"; setTimeout(dalsiVec, 260); };
    sc.querySelectorAll(".tr-kos").forEach((b) => b.onclick = () => vyber(+b.dataset.k));
    const kl = (e) => { if (e.code === "ArrowLeft") vyber(0); if (e.code === "ArrowRight") vyber(1); }; addEventListener("keydown", kl);
    let sx = null; const sk = sc.querySelector(".tr-skluz"); sk.addEventListener("pointerdown", (e) => { sx = e.clientX; }); sk.addEventListener("pointerup", (e) => { if (sx !== null && Math.abs(e.clientX - sx) > 30) vyber(e.clientX < sx ? 0 : 1); sx = null; });
    tim = setTimeout(dalsiVec, 400);
    setStop(() => { clearTimeout(tim); removeEventListener("keydown", kl); });
  };

  // ---------------------------------------------------------------- naložit / vyhodit (1.0-3-75, Pavel): hromada kusů z rubání — hráč sám vybere,
  // co naloží do vozíku (ruda) a co vyhodí na haldu (hlušina). Bez spěchu; kusy nejsou podepsané, ruda se pozná podle lesku a barvy.
  MP_TYPY.nalozit = (sc, ovl, t, f, dalsi, setStop) => {
    const RUDA = f.ruda || ["Stříbrná ruda", "Železná ruda"], HLUS = f.hlusina || ["Kámen"];
    const N = 8 + Math.round(t * 4);
    const kusy = Array.from({ length: N }, (_, i) => { const r = i < Math.ceil(N * 0.45) ? 1 : 0; return { r, jm: r ? RUDA[Math.floor(Math.random() * RUDA.length)] : HLUS[Math.floor(Math.random() * HLUS.length)], v: 0,   // 1.0-3-109: co nenaložíš, jde samo na haldu
      rot: Math.round((Math.random() - .5) * 50), sc: (0.85 + Math.random() * 0.3).toFixed(2) }; }).sort(() => Math.random() - 0.5);
    sc.innerHTML = `<div class="nl"><div class="nl-hromada">${kusy.map((k, i) => `<button type="button" class="nl-kus" data-i="${i}" style="--r:${k.rot}deg;--s:${k.sc}">
        <img alt="" src="${ICON_SRC(k.jm)}"><em></em></button>`).join("")}</div>
      <div class="nl-cile"><div class="nl-cil voz"><b>🛒 ${esc(L(["Do vozíku", "Into the cart"]))}</b><span data-n="1">0</span></div>
        <div class="nl-cil halda"><b>🪨 ${esc(L(["Na haldu", "On the heap"]))}</b><span data-n="0">0</span></div></div>
      <div class="nl-ovl"><small class="muted">${esc(L(["Ťukni na rudu → do vozíku (znovu ťukni → zpět). Co nenaložíš, jde samo na haldu.", "Tap ore to load it; the rest goes on the heap."]))}</small>
        <button type="button" class="btn primary nl-hotovo">${esc(L(["Hotovo — odvézt", "Done"]))}</button></div></div>`;
    pokyn(ovl, ["Z rubání je hromada kamení. Rudu naložíš do vozíku, hlušinu vyhodíš na haldu. Ruda se leskne nebo má rezavou či stříbrnou barvu; hlušina je matná šedá. Nespěchej — vybírej.",
      "Load the ore into the cart, throw the waste on the heap. Ore shines or is rusty/silvery; waste is dull grey."]);
    const btns = [...sc.querySelectorAll(".nl-kus")], hot = sc.querySelector(".nl-hotovo");
    const pocty = () => { sc.querySelector('[data-n="1"]').textContent = kusy.filter((k) => k.v === 1).length; sc.querySelector('[data-n="0"]').textContent = kusy.filter((k) => k.v !== 1).length; };
    btns.forEach((b) => b.onclick = () => { const k = kusy[+b.dataset.i]; k.v = k.v === 1 ? 0 : 1;
      b.classList.toggle("voz", k.v === 1); b.querySelector("em").textContent = k.v === 1 ? "🛒" : "";
      Zvuk.sfx(k.v === 1 ? "kladivo" : "klik"); pocty(); });
    pocty();
    hot.onclick = () => { hot.disabled = true; let dobre = 0;
      btns.forEach((b, i) => { const k = kusy[i], ok = k.v === k.r; if (ok) dobre++; b.classList.add(ok ? "ok" : "ne"); b.disabled = true;
        b.title = k.jm; b.insertAdjacentHTML("beforeend", `<small>${esc(k.jm)}</small>`); });
      Zvuk.sfx(dobre >= N * 0.8 ? "mince" : "klik");
      hot.textContent = L([`Správně ${dobre} z ${N}`, `${dobre} of ${N} right`]);
      setTimeout(() => dalsi(dobre / N), 1800); };
    setStop(() => {});
  };

  // ---------------------------------------------------------------- nové postupy řemesel (místo stále stejných lišt)
  const M = MPF;
  const latka = { vzhled: "latka" };
  Object.assign(POSTUPY.vyroba, {
    krejci: [M("steh", ["Stříhat", "Cut"], ["Veď nůžky po křídové čáře.", "Cut along the chalk line."], latka),
      M("rytmus", ["Šít", "Sew"], ["Steh za stehem — píchni jehlou, když se kruh stáhne.", "Stitch in rhythm."], { vzhled: "latka", zvuk: "klik", b: ["Píchnout", "Stitch"] }),
      M("steh", ["Obšít okraj", "Hem"], ["Veď jehlu po okraji látky.", "Follow the hem."], latka),
      M("okamzik", ["Vyžehlit", "Press"], ["Přilož žehličku, až je horká.", "Press when hot."], { vzhled: "latka", b: ["Přiložit žehličku", "Press"] })],
    kovar: [M("drz", ["Rozžhavit", "Heat"], ["Dmýchej měchy a drž kov v bílém žáru.", "Work the bellows."], { b: ["Dmýchat měchy", "Work the bellows"] }),
      M("rytmus", ["Kovat", "Forge"], ["Buš do žhavého kovu v rytmu kladiva.", "Strike in rhythm."], { vzhled: "zhavy", b: ["Udeřit", "Strike"] }),
      M("steh", ["Opracovat", "File"], ["Veď pilník po čáře.", "File along the line."], { vzhled: "plech" }),
      M("okamzik", ["Kalit", "Quench"], ["Ponoř do vody, až kov zčervená jako třešeň.", "Quench at cherry red."], { vzhled: "kaleni", b: ["Ponořit do vody", "Quench"] })],
    lovci: [M("drz", ["Napařit dřevo", "Steam"], ["Drž dřevo nad párou.", "Keep it over steam."], { b: ["Držet nad párou", "Hold over steam"] }),
      M("steh", ["Ohnout podle šablony", "Bend"], ["Veď luk po čáře šablony.", "Follow the template."], { vzhled: "drevo" }),
      M("rytmus", ["Ubírat dřevo", "Shave"], ["Ubírej nožem tam, kde je luk těžký.", "Shave in rhythm."], { vzhled: "poleno", zvuk: "klik", b: ["Ubrat", "Shave"] }),
      M("okamzik", ["Napnout tětivu", "String"], ["Zaklesni tětivu.", "Hook the string."], { vzhled: "napeti", b: ["Zaklesnout", "Hook"] })],
    apatykar: [M("trideni", ["Přebrat byliny", "Sort herbs"], ["Léčivé doleva, plevel a shnilé doprava.", "Healing left, weeds right."],
      { druhy: [[["Léčivé", "Healing"], ["Byliny", "Vzácné byliny", "Vrbová kůra", "Dubová kůra"]], [["Plevel", "Weeds"], ["Hnůj", "Kámen", "Netopýří křídlo"]]] }),
      M("michani", ["Rozdrtit", "Grind"], ["Krouž paličkou v hmoždíři.", "Grind in circles."], { vzhled: "hmozdir" }),
      M("naleva", ["Přelít do baňky", "Pour"], ["Nalij po rysku, ani kapku přes.", "Pour to the mark."], { vzhled: "banka", b: ["Lít", "Pour"] }),
      M("okamzik", ["Sejmout", "Take off"], ["Sejmi z ohně, až se směs zbarví.", "Take it off when it turns."], { vzhled: "odvar", b: ["Sejmout z ohně", "Take off"] })],
    lapka: [M("drz", ["Rozžhavit drát", "Heat wire"], ["Nažhav drát.", "Heat the wire."], { b: ["Dmýchat", "Blow"] }),
      M("steh", ["Pilovat zub", "File"], ["Pilníkem veď zub podle čáry.", "File the tooth."], { vzhled: "plech" }),
      M("rytmus", ["Začistit otřepy", "Deburr"], ["Klepni na každý otřep.", "Tap each burr."], { vzhled: "plech", zvuk: "klik", b: ["Klepnout", "Tap"] }),
      M("okamzik", ["Zkusit v zámku", "Test"], ["Otoč, až zub zapadne.", "Turn when it catches."], { b: ["Otočit", "Turn"] })],
    sedlak: [M("poradi", ["Připravit suroviny", "Prepare"], ["Zapamatuj si, co se přidává a v jakém pořadí.", "Remember the order."],
      { suroviny: [["Mouka", "🌾"], ["Mléko", "🥛"], ["Vejce", "🥚"], ["Med", "🍯"], ["Sádlo", "🧈"], ["Voda", "💧"]] }),
      M("michani", ["Prohníst", "Knead"], ["Krouž v díži, ať je těsto hladké.", "Knead in circles."], { vzhled: "hrnec" }),
      M("drz", ["Udržet žár", "Keep the heat"], ["Přikládej pod pec.", "Stoke the oven."], { b: ["Přiložit", "Stoke"] }),
      M("okamzik", ["Vytáhnout včas", "Take out"], ["Vytáhni, až je hotovo.", "Take it out in time."], { vzhled: "peceni", b: ["Vytáhnout", "Take out"] })],
  });
  Object.assign(POSTUPY.vylepseni, {
    krejci: [M("steh", ["Podšít", "Line"], ["Přišij podšívku po čáře.", "Sew in the lining."], latka),
      M("rytmus", ["Vyztužit", "Reinforce"], ["Přišívej výztuhy v rytmu.", "Stitch reinforcements."], { vzhled: "latka", zvuk: "klik", b: ["Píchnout", "Stitch"] }),
      M("okamzik", ["Zapošít", "Finish"], ["Zapošij poslední steh.", "Finish."], { vzhled: "latka", b: ["Zapošít", "Finish"] })],
    kovar: [M("kolo", ["Roztočit kolo", "Spin"], ["Šlapkou roztoč brusné kolo.", "Spin the wheel."]),
      M("steh", ["Brousit ostří", "Grind"], ["Veď ostří po čáře po celé délce.", "Grind along the line."], { vzhled: "cepel" }),
      M("drz", ["Popustit", "Temper"], ["Opatrně prohřej ostří.", "Temper gently."], { b: ["Prohřívat", "Heat"] }),
      M("okamzik", ["Zakalit", "Quench"], ["Zakal v oleji.", "Quench in oil."], { vzhled: "kaleni", b: ["Do oleje", "Into the oil"] })],
  });
  Object.assign(POSTUPY.oprava, {
    kovar: [M("drz", ["Prohřát", "Heat"], ["Prohřej poškozené místo.", "Heat the spot."], { b: ["Dmýchat měchy", "Bellows"] }),
      M("rytmus", ["Vyklepat", "Hammer out"], ["Vyklepej promáčkliny v rytmu.", "Hammer out the dents."], { vzhled: "plech", b: ["Udeřit", "Strike"] }),
      M("steh", ["Srovnat", "Straighten"], ["Srovnej ostří podle čáry.", "Straighten along the line."], { vzhled: "cepel" })],
    krejci: [M("steh", ["Sešít trhlinu", "Close the tear"], ["Veď šev po trhlině.", "Sew along the tear."], latka),
      M("rytmus", ["Zalátat", "Patch"], ["Steh za stehem.", "Stitch."], { vzhled: "latka", zvuk: "klik", b: ["Píchnout", "Stitch"] })],
  });
  POSTUP_DUL.splice(0, POSTUP_DUL.length,
    M("rytmus", ["Sekat do žíly", "Hit the vein"], ["Seč krumpáčem do lesklé žíly v rytmu.", "Strike the vein in rhythm."], { vzhled: "skala", zvuk: "klik", b: ["Seknout", "Strike"] }),
    M("nalozit", ["Naložit rudu", "Load the ore"], ["Vyber, co naložíš do vozíku a co vyhodíš na haldu.", "Choose what to load and what to throw away."]),
    M("vyvaha", ["Vytlačit vozík", "Push the cart"], ["Vozík se kymácí. Když se nakloní, posuň myš (prst) na tu stranu, kam se naklání — tím ho vyrovnáš.", "When the cart tips, move toward the tipping side."],
      { vzhled: "vozik", pomalu: 0.55, dur: 11000, priprava: 2500, sipky: true,
        p2: ["Myš (prst) na tu stranu, kam se vozík naklání — šipka ukáže kam. Zelený proužek dole = vozík jede rovně.", "Move toward the tipping side — follow the arrow."] }));
  // hospoda: každá práce jinak
  PV_FAZE.splice(0, PV_FAZE.length,
    [M("michani", ["Drhnout korbele", "Scrub"], ["Drhni kartáčem dokola, až se korbel leskne.", "Scrub in circles."], { vzhled: "korbel" }),
      M("rytmus", ["Opláchnout a ověsit", "Rinse and hang"], ["Pověs korbel na háček, když se kruh stáhne.", "Hang them in rhythm."], { vzhled: "latka", zvuk: "klik", uderu: 5, b: ["Pověsit", "Hang"] })],
    [M("michani", ["Točit rumpálem", "Turn the winch"], ["Krouž klikou rumpálu stejnoměrně.", "Turn the winch steadily."], { vzhled: "roznen" }),
      M("vyvaha", ["Donést vodu", "Carry water"], ["Nes vědro rovně, ať nevyšplícháš vodu.", "Carry it level."], { vzhled: "vedro" })],
    [M("rytmus", ["Štípat polena", "Split logs"], ["Seč do polena, když se kruh stáhne.", "Chop in rhythm."], { vzhled: "poleno", zvuk: "klik", b: ["Seknout", "Chop"] }),
      M("vyvaha", ["Odnést otep", "Carry the bundle"], ["Nes otep dříví ke krbu, ať ti nevypadne.", "Carry it steadily."], { vzhled: "tac" })],
    [M("steh", ["Vymést lokál", "Sweep"], ["Veď koště po stopě mezi stoly.", "Sweep along the trail."], { vzhled: "drevo" }),
      M("vyvaha", ["Vynést popel", "Carry ashes"], ["Nes kbelík s popelem rovně.", "Carry it level."], { vzhled: "vedro" })],
    [M("drz", ["Zvednout sud", "Lift the barrel"], ["Drž sud v rovnováze — moc ne, málo ne.", "Keep the barrel balanced."], { b: ["Zvedat", "Lift"] }),
      M("vyvaha", ["Skutálet do sklepa", "Roll it down"], ["Veď sud po prknech dolů, ať neujede.", "Guide it down."], { vzhled: "vozik" })],
    [M("naleva", ["Načepovat pivo", "Draw beer"], ["Natoč pivo po rysku — s pěnou, ale ne přes.", "Draw to the mark."], { vzhled: "pivo", b: ["Točit", "Draw"] }),
      M("obsluha", ["Obsloužit hosty", "Serve guests"], ["Hosté volají — nos, co chtějí.", "Serve what they want."])],
    [M("trideni", ["Přebrat zeleninu", "Sort vegetables"], ["Dobrou do hrnce, shnilou do koše.", "Good left, rotten right."],
      { druhy: [[["Do hrnce", "Pot"], ["Řepa", "Cibule", "Zelí", "Hrách"]], [["Shnilé", "Rotten"], ["Hnůj", "Kámen"]]] }),
      M("rytmus", ["Krájet", "Chop"], ["Krájej v rytmu, ať jsou kousky stejné.", "Chop in rhythm."], { vzhled: "poleno", zvuk: "klik", b: ["Říznout", "Cut"] })],
    [M("rytmus", ["Kydat hnůj", "Muck out"], ["Nabírej vidlemi v rytmu.", "Fork in rhythm."], { vzhled: "poleno", zvuk: "klik", b: ["Nabrat", "Fork"] }),
      M("vyvaha", ["Odvézt trakař", "Wheel it out"], ["Drž trakař rovně, ať se nepřevrátí.", "Keep the barrow steady."], { vzhled: "vozik" })]);
  // opékání: napíchnout v rytmu, otáčet rožněm dokola, sejmout
  OH_FAZE.splice(0, OH_FAZE.length,
    M("rytmus", ["Nabodnout na rožeň", "Skewer"], ["Napichuj kusy masa v rytmu.", "Skewer in rhythm."], { vzhled: "maso", zvuk: "klik", uderu: 5, b: ["Nabodnout", "Skewer"] }),
    M("michani", ["Otáčet nad ohněm", "Turn the spit"], ["Krouž klikou rožně stejnoměrně — ani rychle, ani pomalu.", "Turn the spit steadily."], { vzhled: "roznen" }),
    M("okamzik", ["Sejmout", "Take off"], ["Sejmi maso, až je dozlatova.", "Take it off when golden."], { vzhled: "odvar", b: ["Sejmout z ohně", "Take off"] }));
  // vaření doma: míchat, přidat suroviny v pořadí, zalít, sundat
  window.FAZE_VARENI = [M("drz", ["Rozpálit plotnu", "Heat the stove"], ["Přikládej pod plotnu.", "Stoke the fire."], { b: ["Přiložit", "Stoke"] }),
    M("poradi", ["Přidat suroviny", "Add ingredients"], ["Přidávej suroviny v pořadí podle receptu.", "Add in order."]),
    M("michani", ["Zamíchat", "Stir"], ["Míchej vařečkou dokola, ať se nepřipálí.", "Stir in circles."], { vzhled: "hrnec" }),
    M("okamzik", ["Sundat včas", "Take it off"], ["Sundej z plotny, až je hotové.", "Take it off in time."], { vzhled: "odvar", b: ["Sundat", "Take off"] })];
  // domácí dílna: brus, ponk, figurína
  window.FAZE_DILNA = {
    brus: [M("kolo", ["Roztočit brus", "Spin the stone"], ["Šlapkou roztoč brusný kámen.", "Spin the stone."]), M("steh", ["Nabrousit", "Hone"], ["Veď ostří po čáře.", "Follow the line."], { vzhled: "cepel" })],
    ponk: [M("rytmus", ["Vyklepat", "Hammer out"], ["Vyklepej promáčkliny v rytmu.", "Hammer out the dents."], { vzhled: "plech", b: ["Udeřit", "Strike"] }), M("steh", ["Srovnat lem", "Straighten"], ["Srovnej lem podle čáry.", "Straighten the rim."], { vzhled: "plech" })],
    figurina: [M("rytmus", ["Výpady", "Strikes"], ["Udeř do figuríny přesně v rytmu.", "Strike in rhythm."], { vzhled: "poleno", zvuk: "klik", b: ["Udeřit", "Strike"] }), M("vyvaha", ["Kryt", "Guard"], ["Drž kryt proti ranám figuríny.", "Hold your guard."], { vzhled: "tac" })],
  };
})();
