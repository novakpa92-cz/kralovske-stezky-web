// Královské stezky 1.1-25 — nový lov jako hra ve hře (Pavel 14. 12.: „na základě obou verzí vytvoř novou loveckou minihru,
// aby se dala hrát na telefonu i na počítači, byla zajímavá a napínavá; časově může být i delší“).
// Plátno 2D (běží všude, i bez WebGL). Prohlížeč jen hraje živé fáze (plížení, výstřel) s čísly ze serveru
// a pošle, jak to dopadlo; o zásahu a kořisti rozhoduje server (kostky + bonus za přesnost).
(() => {
  "use strict";
  const W = 960, H = 600;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ZVIRE = {   // obrys zvířete v obrázku (0–1), stejné jako v minihra-lov.js; komora = srdce a plíce (podíl šířky od hlavy)
    "Zajíc": { s: "zajic", box: [0.12, 0.016, 0.926, 0.973], vel: 0.45, komora: 0.42 },
    "Liška": { s: "liska", box: [0.047, 0.3, 0.98, 0.741], vel: 0.55, komora: 0.36 },
    "Srnec": { s: "srnec", box: [0.039, 0.221, 0.963, 0.826], vel: 0.8, komora: 0.38 },
    "Divočák": { s: "divocak", box: [0.047, 0.27, 0.969, 0.811], vel: 0.75, komora: 0.37 },
    "Jelen": { s: "jelen", box: [0.082, 0.022, 0.941, 0.991], vel: 1.05, komora: 0.4 },
    "Vlk": { s: "vlk", box: [0.051, 0.12, 0.963, 0.881], vel: 0.75, komora: 0.37 },
    "Bažant": { s: "bazant", box: [0.031, 0.429, 0.969, 0.846], vel: 0.42, komora: 0.35 },
    "Muflon": { s: "muflon", box: [0.061, 0.294, 0.939, 0.911], vel: 0.75, komora: 0.38 },
    "Medvěd": { s: "medved", box: [0.055, 0.268, 0.961, 0.789], vel: 1.0, komora: 0.36 },
  };
  // kam vítr fouká vůči lovci (lovec jde zleva doprava ke zvířeti): 1 = do tváře (dobře), -1 = do zad (zvíře tě cítí)
  const VITR = { "od západu": -1, "od východu": 1, "od severu": 0.3, "od jihu": -0.3 };

  function vytvor(host, o) {
    // o: { pozadi, zvire(soubor) -> url, animal, sfx(n), hotovo(druh, data), zprava(text), en }
    const cv = document.createElement("canvas");
    cv.className = "lv2-platno";
    host.appendChild(cv);
    const g = cv.getContext("2d");
    const st = { faze: "", a: null, par: null, t0: performance.now(), raf: 0, drz: false, pomalu: false, konec: false };
    const img = { bg: new Image(), z: new Image() };
    img.bg.src = o.pozadi;
    let rozmer = 1;
    function velikost() {
      const r = host.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.max(280, r.width), h = w * H / W;
      cv.style.width = w + "px"; cv.style.height = h + "px";
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      rozmer = cv.width / W;
    }
    velikost();
    const ro = window.ResizeObserver ? new ResizeObserver(velikost) : null;
    if (ro) ro.observe(host); else window.addEventListener("resize", velikost);

    // ---------------------------------------------------------------- náhoda se semenem ze serveru
    let sem = 1;
    const rnd = () => ((sem = (sem * 16807) % 2147483647) / 2147483647);
    const mezi = (a, b) => a + (b - a) * rnd();

    // ---------------------------------------------------------------- stav živých fází
    const P = {};          // plížení
    const S = {};          // střelba
    function startPlizeni(par) {
      sem = (par.seed % 2147483646) + 1;
      const listi = [];
      for (let i = 0; i < par.listi; i++) { const x = mezi(0.12 + i * 0.8 / par.listi, 0.12 + (i + 0.7) * 0.8 / par.listi); listi.push([x, x + mezi(0.05, 0.08)]); }
      Object.assign(P, { p: 0, podezreni: 0, cas: 0, pohyb: 0, listi, oko: "pase", okoDo: mezi(...par.rozhlizi) + 1.2,
        vitr: VITR[par.vitr] ?? 1, vitrDo: mezi(4, 7), hluk: 0, otres: 0 });
    }
    function startStrelba(par) {
      sem = (par.seed % 2147483646) + 7;
      Object.assign(S, { natah: 0, dech: par.dech, bokem: true, bokemDo: mezi(...[par.bokem[0], par.bokem[0] + 1.5]), cas: 0,
        mx: 0, my: 0, vx: 0, vy: 0, cil: [0, 0], cilDo: 0, strelil: false, zbyva: 25, kmit: 0 });
    }

    // ---------------------------------------------------------------- ovládání: drž tlačítko / mezerník / prst na plátně
    function dolu(pomalu) { if (st.konec) return; st.drz = true; st.pomalu = !!pomalu; if (st.faze === "strelba" && S.natah === 0 && o.sfx) o.sfx("lov-tetiva"); }
    function nahoru() {
      if (!st.drz) return;
      st.drz = false;
      if (st.faze === "strelba" && !S.strelil) {
        if (S.natah >= 1 || st.par.kuse) vystrel();
        else { S.natah = 0; o.zprava && o.zprava(o.en ? "You eased the string – draw fully before you release." : "Tětivu jsi povolil(a) – natáhni luk úplně a teprve pak pusť."); }
      }
    }
    // mezerník = jít / napnout luk, Shift = plížit se pomalu (potichu přes listí)
    const klDolu = (e) => { if (e.code !== "Space" && !e.code.startsWith("Shift")) return; if (e.target.closest && e.target.closest("input,textarea")) return; e.preventDefault(); if (!e.repeat) dolu(e.code.startsWith("Shift")); };
    const klNahoru = (e) => { if (e.code !== "Space" && !e.code.startsWith("Shift")) return; e.preventDefault(); nahoru(); };
    window.addEventListener("keydown", klDolu);
    window.addEventListener("keyup", klNahoru);
    cv.addEventListener("pointerdown", (e) => { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch { /* starší prohlížeč */ } dolu(false); });
    cv.addEventListener("pointerup", nahoru);
    cv.addEventListener("pointercancel", () => { st.drz = false; if (st.faze === "strelba") S.natah = 0; });
    cv.addEventListener("contextmenu", (e) => e.preventDefault());

    // ---------------------------------------------------------------- logika
    function krok(dt) {
      if (st.faze === "plizeni" && !st.konec) krokPlizeni(dt);
      if (st.faze === "strelba" && !st.konec) krokStrelba(dt);
    }
    function krokPlizeni(dt) {
      const par = st.par;
      P.cas += dt;
      // zvíře: pase se → ❓ (zbystří) → ❗ (dívá se) → pase se
      P.okoDo -= dt;
      if (P.okoDo <= 0) {
        if (P.oko === "pase") { P.oko = "zbystri"; P.okoDo = par.reakce / 1000; o.sfx && o.sfx("lov-sustot"); }
        else if (P.oko === "zbystri") { P.oko = "diva"; P.okoDo = mezi(1.1, 1.9); P.prichyceno = false; }
        else { P.oko = "pase"; P.okoDo = mezi(...par.rozhlizi); }
      }
      // vítr se stáčí
      P.vitrDo -= dt;
      if (P.vitrDo <= 0) { P.vitr = rnd() < 0.62 ? 1 : (rnd() < 0.5 ? -1 : 0.3); P.vitrDo = mezi(3.5, 6.5); }
      const jde = st.drz;
      const rychlost = (st.pomalu ? 0.42 : 1) / par.delka;
      const naListi = P.listi.some(([a, b]) => P.p >= a && P.p <= b);
      let r = 0;
      if (jde) {
        P.p = Math.min(1, P.p + rychlost * dt);
        P.pohyb += dt;
        if (P.oko === "diva") { r += P.prichyceno ? 55 : 0; if (!P.prichyceno) { r += 0; P.podezreni += 30; P.prichyceno = true; o.sfx && o.sfx("lov-srdce"); } }
        if (naListi && !st.pomalu) { r += 22; P.hluk = 1; }
        if (P.vitr < 0) r += 16;
        else if (P.vitr < 0.5) r += 4;
      } else {
        if (P.vitr < 0) r += 3;
        else r -= 7;
      }
      P.hluk = Math.max(0, P.hluk - dt * 2);
      P.podezreni = clamp(P.podezreni + r * dt, 0, 100);
      if (P.podezreni >= 100) return konec("utek");
      if (P.p >= 1) return konec("dosel");
    }
    function bokemZvirete(dt) {
      S.bokemDo -= dt;
      if (S.bokemDo <= 0) {
        S.bokem = !S.bokem;
        S.bokemDo = S.bokem ? mezi(st.par.bokem[0], st.par.bokem[0] + 1.6) : mezi(1.0, st.par.bokem[1]);
      }
    }
    function krokStrelba(dt) {
      const par = st.par;
      S.cas += dt; S.zbyva -= dt;
      bokemZvirete(dt);
      if (S.zbyva <= 0 && !S.strelil) return konec("pryc");
      if (st.drz && !S.strelil) {
        S.natah = par.kuse ? 1 : Math.min(1, S.natah + dt / 0.85);
        if (S.natah >= 1) S.dech -= dt;
      } else if (!S.strelil) {
        S.natah = Math.max(0, S.natah - dt * 3);
        S.dech = Math.min(par.dech, S.dech + dt * 0.6);
      }
      // muška bloudí kolem středu zvířete; zadržený dech (napnutý luk) ji zklidní, vyčerpaný dech rozkmitá
      const klid = S.natah >= 1 ? (S.dech > 0 ? 0.32 : 1.9) : 1;
      const rad = 120 * par.kolebani * klid;
      S.cilDo -= dt;
      if (S.cilDo <= 0) { S.cil = [mezi(-rad, rad), mezi(-rad * 0.6, rad * 0.6)]; S.cilDo = mezi(0.35, 0.9); }
      const k = 5 * dt;
      S.vx += (S.cil[0] - S.mx) * k; S.vy += (S.cil[1] - S.my) * k;
      S.vx *= 0.9; S.vy *= 0.9;
      S.mx += S.vx * dt * 6; S.my += S.vy * dt * 6;
      if (S.natah >= 1 && S.dech <= 0) { S.mx += (rnd() - 0.5) * 6; S.my += (rnd() - 0.5) * 6; }
    }
    let zvireBox = null;     // kde je zvíře na plátně (pro zásah)
    function vystrel() {
      S.strelil = true;
      o.sfx && o.sfx("lov-vystrel");
      const z = zvireBox, mx = W * 0.62 + S.mx, my = H * 0.5 + S.my;
      let zona = "vedle";
      if (z) {
        const bok = S.bokem;
        const tw = z.w * (bok ? 1 : 0.42), tx = z.x + (z.w - tw) / 2;
        const kx = tx + tw * (bok ? ZVIRE[st.a.animal].komora : 0.5), ky = z.y + z.h * 0.5;
        const dk = Math.hypot((mx - kx) / (tw * st.par.komora * 1.4), (my - ky) / (z.h * st.par.komora * 2.2));
        const dt_ = Math.hypot((mx - (tx + tw * 0.5)) / (tw * st.par.telo * 1.25), (my - ky) / (z.h * 0.34));
        if (dk <= 1) zona = "komora";
        else if (dt_ <= 1) zona = "telo";
        else if (mx >= tx && mx <= tx + tw && my >= z.y + z.h * 0.12 && my <= z.y + z.h * 0.86) zona = "kraj";
      }
      S.zasah = { x: mx, y: my, zona };
      setTimeout(() => konec("vystrel", { zona, bokem: S.bokem }), 650);
    }
    function konec(druh, data) {
      if (st.konec) return;
      st.konec = true;
      if (druh === "utek") o.sfx && o.sfx("lov-utek");
      o.hotovo && o.hotovo(druh, { ...(data || {}), podezreni: Math.round(P.podezreni || 0) });
    }

    // ---------------------------------------------------------------- kresba
    function kresliPozadi(prib) {
      const b = img.bg;
      if (b.complete && b.naturalWidth) {
        const zoom = 1 + 0.35 * prib, sw = b.naturalWidth / zoom, sh = sw * H / W;
        const sx = (b.naturalWidth - sw) * 0.62, sy = (b.naturalHeight - sh) * 0.55;
        g.drawImage(b, sx, sy, sw, sh, 0, 0, W, H);
      } else { g.fillStyle = "#2c3a1e"; g.fillRect(0, 0, W, H); }
    }
    function kresliZvire(prib, bok, oko, utek) {
      const z = img.z, d = ZVIRE[st.a.animal] || ZVIRE.Srnec;
      if (!(z.complete && z.naturalWidth)) return null;
      const [bx0, by0, bx1, by1] = d.box;
      const sw = (bx1 - bx0) * z.naturalWidth, sh = (by1 - by0) * z.naturalHeight;
      const vys = (60 + 260 * prib) * d.vel;
      const w = sw / sh * vys, h = vys;
      const x = W * 0.62 - w / 2 + (1 - prib) * 60 + (utek || 0) * 700, y = H * (0.58 + 0.1 * prib) - h;
      g.save();
      g.globalAlpha = 0.35; g.fillStyle = "#000"; g.beginPath(); g.ellipse(x + w / 2, y + h * 0.97, w * 0.42, h * 0.05, 0, 0, 7); g.fill(); g.globalAlpha = 1;
      const sk = bok ? 1 : 0.42;
      g.translate(x + w / 2, y + h);
      if (utek) g.scale(-1, 1);
      g.scale(sk, 1);
      const zved = oko === "diva" || oko === "zbystri" ? -0.04 : 0;
      g.rotate(zved);
      g.drawImage(z, bx0 * z.naturalWidth, by0 * z.naturalHeight, sw, sh, -w / 2, -h, w, h);
      g.restore();
      return { x, y, w, h };
    }
    // kapradí a tráva v popředí – úkryt lovce (listy kapradí podél zahnutého stonku)
    const KAPRADI = [];
    for (let i = 0; i < 16; i++) KAPRADI.push({ x: (i / 15) * W + (Math.sin(i * 7.3) * 40), uhel: -1.15 - Math.sin(i * 3.1) * 0.55, delka: 150 + (i * 37) % 90, odst: i % 3 });
    function kapradina(x, y, delka, uhel, kyv, barva) {
      g.strokeStyle = barva; g.fillStyle = barva; g.lineWidth = 3;
      const n = 14;
      let px = x, py = y, u = uhel;
      for (let i = 0; i < n; i++) {
        const t = i / n, kr = delka / n;
        u += 0.05 + kyv * 0.004;
        const nx = px + Math.cos(u) * kr, ny = py + Math.sin(u) * kr;
        g.beginPath(); g.moveTo(px, py); g.lineTo(nx, ny); g.stroke();
        const l = (1 - t) * 34 + 6;
        for (const str of [-1, 1]) {
          const lu = u + str * 1.25;
          g.beginPath(); g.moveTo(nx, ny);
          g.quadraticCurveTo(nx + Math.cos(lu - str * 0.3) * l * 0.6, ny + Math.sin(lu - str * 0.3) * l * 0.6, nx + Math.cos(lu) * l, ny + Math.sin(lu) * l + 6);
          g.quadraticCurveTo(nx + Math.cos(lu + str * 0.3) * l * 0.5, ny + Math.sin(lu + str * 0.3) * l * 0.5 + 4, nx, ny);
          g.fill();
        }
        px = nx; py = ny;
      }
    }
    function kresliKapradi(prib, pohyb) {
      g.save();
      const t = performance.now();
      const gr = g.createLinearGradient(0, H * 0.72, 0, H);
      gr.addColorStop(0, "rgba(8,12,4,0)"); gr.addColorStop(1, "rgba(8,12,4,0.85)");
      g.fillStyle = gr; g.fillRect(0, H * 0.72, W, H * 0.28);
      for (const k of KAPRADI) {
        const kyv = Math.sin(t / 900 + k.x) * 4 + (st.drz && st.faze === "plizeni" ? Math.sin(t / 110 + k.x) * 5 : 0);
        const barva = ["rgba(24,40,14,0.96)", "rgba(36,56,18,0.94)", "rgba(16,28,10,0.97)"][k.odst];
        kapradina(k.x, H + 10, k.delka * (1.15 - 0.35 * prib), k.uhel, kyv, barva);
        kapradina(k.x + 30, H + 10, k.delka * (1 - 0.35 * prib), -Math.PI - k.uhel, -kyv, barva);
      }
      g.restore();
    }
    function pas(x, y, w, h, hod, barva, popis) {
      g.fillStyle = "rgba(10,8,4,0.7)"; g.fillRect(x - 2, y - 2, w + 4, h + 4);
      g.fillStyle = barva; g.fillRect(x, y, w * clamp(hod, 0, 1), h);
      g.strokeStyle = "rgba(232,194,122,0.7)"; g.lineWidth = 1.5; g.strokeRect(x - 2, y - 2, w + 4, h + 4);
      if (popis) { g.fillStyle = "#f3e6c8"; g.font = "600 15px Georgia, serif"; g.textAlign = "left"; g.fillText(popis, x, y - 7); }
    }
    function kresliPlizeni() {
      const prib = P.p;
      kresliPozadi(prib);
      zvireBox = kresliZvire(prib, true, P.oko, 0);
      if (zvireBox && P.oko !== "pase") {
        g.font = "bold 46px Georgia, serif"; g.textAlign = "center";
        g.fillStyle = P.oko === "diva" ? "#ff4a3a" : "#ffd04a";
        g.strokeStyle = "rgba(0,0,0,0.8)"; g.lineWidth = 5;
        const t = P.oko === "diva" ? "!" : "?";
        g.strokeText(t, zvireBox.x + zvireBox.w * 0.25, zvireBox.y - 10); g.fillText(t, zvireBox.x + zvireBox.w * 0.25, zvireBox.y - 10);
      }
      kresliKapradi(prib, st.drz);
      // cesta s listím
      const y = H - 34, x0 = 40, x1 = W - 40;
      g.fillStyle = "rgba(10,8,4,0.65)"; g.fillRect(x0 - 6, y - 10, x1 - x0 + 12, 26);
      for (const [a, b] of P.listi) { g.fillStyle = "rgba(196,120,40,0.85)"; g.fillRect(x0 + (x1 - x0) * a, y - 6, (x1 - x0) * (b - a), 18); }
      g.fillStyle = "#e8c27a"; g.beginPath(); g.arc(x0 + (x1 - x0) * P.p, y + 3, 9, 0, 7); g.fill();
      g.fillStyle = "#cfe3a5"; g.font = "600 14px Georgia, serif"; g.textAlign = "right"; g.fillText(o.en ? "within range" : "na dostřel", x1, y - 14);
      // podezření a vítr
      pas(40, 40, 260, 14, P.podezreni / 100, P.podezreni > 66 ? "#d8402f" : P.podezreni > 33 ? "#d89a2f" : "#7fb04a", (o.en ? "Suspicion " : "Podezření ") + Math.round(P.podezreni) + " %");
      const vt = P.vitr >= 0.5 ? (o.en ? "Wind in your face" : "Vítr do tváře") : P.vitr > -0.5 ? (o.en ? "Crosswind" : "Vítr z boku") : (o.en ? "Wind at your back – it smells you!" : "Vítr do zad – cítí tě!");
      g.fillStyle = P.vitr < 0 ? "#ff8a70" : "#f3e6c8"; g.font = "600 16px Georgia, serif"; g.textAlign = "right";
      g.fillText("🍃 " + vt, W - 40, 52);
      if (P.hluk > 0.2) { g.fillStyle = `rgba(255,190,90,${P.hluk})`; g.textAlign = "center"; g.font = "600 18px Georgia, serif"; g.fillText(o.en ? "crunch… dry leaves – go slowly!" : "křup… suché listí – jdi pomalu!", W / 2, H - 70); }
    }
    function kresliStrelba() {
      kresliPozadi(1);
      zvireBox = kresliZvire(1, S.bokem, S.bokem ? "pase" : "zbystri", S.konecUtek || 0);
      kresliKapradi(1, false);
      const mx = W * 0.62 + S.mx, my = H * 0.5 + S.my;
      // muška
      if (!S.strelil) {
        g.save(); g.translate(mx, my);
        const napnuto = S.natah >= 1;
        g.strokeStyle = napnuto ? (S.dech > 0 ? "rgba(255,90,60,0.95)" : "rgba(255,200,80,0.95)") : "rgba(255,255,255,0.55)";
        g.lineWidth = 2.5; const r = 16 + (1 - S.natah) * 14;
        g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke();
        g.beginPath(); g.moveTo(-r - 8, 0); g.lineTo(-6, 0); g.moveTo(6, 0); g.lineTo(r + 8, 0); g.moveTo(0, -r - 8); g.lineTo(0, -6); g.moveTo(0, 6); g.lineTo(0, r + 8); g.stroke();
        g.restore();
      } else if (S.zasah) {
        g.fillStyle = S.zasah.zona === "komora" ? "#ffd04a" : S.zasah.zona === "vedle" ? "#bbb" : "#ff4a3a";
        g.beginPath(); g.arc(S.zasah.x, S.zasah.y, 7, 0, 7); g.fill();
      }
      pas(40, 40, 220, 12, S.natah, "#e8c27a", o.en ? "Draw" : "Natažení");
      pas(40, 80, 220, 12, S.dech / st.par.dech, S.dech > 0 ? "#7fb0d8" : "#d8402f", o.en ? "Breath" : "Dech");
      pas(W - 260, 40, 220, 10, S.zbyva / 25, "#a6c46a", o.en ? "It will wander off" : "Než odejde");
      g.textAlign = "center"; g.font = "bold 22px Georgia, serif";
      g.fillStyle = S.bokem ? "#ffd04a" : "#f3e6c8";
      g.strokeStyle = "rgba(0,0,0,0.7)"; g.lineWidth = 4;
      const t = S.bokem ? (o.en ? "Broadside – aim for the heart!" : "Stojí bokem – miř na komoru!") : (o.en ? "It's turning… wait" : "Otáčí se… počkej");
      g.strokeText(t, W / 2, H - 30); g.fillText(t, W / 2, H - 30);
    }
    function kresliKlid() { kresliPozadi(0.2); kresliKapradi(0.2, false); }
    let posl = performance.now();
    function smycka(ted) {
      const dt = Math.min(0.05, (ted - posl) / 1000); posl = ted;
      krok(dt);
      g.setTransform(rozmer, 0, 0, rozmer, 0, 0);
      if (st.faze === "plizeni") kresliPlizeni();
      else if (st.faze === "strelba") kresliStrelba();
      else kresliKlid();
      st.raf = requestAnimationFrame(smycka);
    }
    st.raf = requestAnimationFrame(smycka);

    function update(a) {
      st.a = a;
      if (a.animal && !img.z.src) img.z.src = o.zvire((ZVIRE[a.animal] || ZVIRE.Srnec).s);
      if (a.stage !== st.faze) {
        st.faze = a.stage; st.konec = false; st.drz = false; st.par = a.par || null;
        if (a.stage === "plizeni" && a.par) startPlizeni(a.par);
        if (a.stage === "strelba" && a.par) startStrelba(a.par);
      }
    }
    function znic() {
      cancelAnimationFrame(st.raf);
      window.removeEventListener("keydown", klDolu); window.removeEventListener("keyup", klNahoru);
      if (ro) ro.disconnect(); else window.removeEventListener("resize", velikost);
      cv.remove();
    }
    return { update, znic, dolu, nahoru, faze: () => st.faze };
  }
  window.KSLov2 = { vytvor };
})();
