// Královské stezky 1.0-3-57 — rybaření jako živá scéna (PixiJS).
// Záběr, pohyby ryby i výsledek určuje dál server (op "mini"); tady je hladina, prut, vlasec, splávek a ryba.
(() => {
  "use strict";
  const W = 1536, H = 1024, SPLAVEK = { x: 880, y: 690 }, ZAKLAD = { x: 60, y: 1130 }, SPICKA = { x: 560, y: 470 };
  const VODA = [[215, 600], [520, 585], [940, 518], [1260, 520], [1300, 640], [1120, 720], [1040, 830], [600, 845], [250, 805]];
  // pohyb ryby podle tahu serveru: kam pod hladinou míří (relativně ke splávku) a jak rychle
  const POHYB = [
    { cil: [300, -40], rych: 1.6, hloubka: 0.45 },   // utíká proti proudu
    { cil: [80, -20], rych: 1.0, hloubka: 0, skok: true },   // vyskočila
    { cil: [-260, 120], rych: 0.35, hloubka: 0.2 },  // ochabla, nechá se táhnout
    { cil: [40, 40], rych: 0.2, hloubka: 0.9 },      // stojí u dna
    { cil: [-560, -40], rych: 1.1, hloubka: 0.5 },   // ke kořenům
    { cil: [-380, 200], rych: 0.9, hloubka: 0.35 },  // k tobě
  ];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let semeno = 31;
  const rnd = () => ((semeno = (semeno * 16807) % 2147483647) / 2147483647);
  function platno(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; }
  function nactiObrazek(url, vyska) {
    return new Promise((ok, ne) => {
      const im = new Image(); im.crossOrigin = "anonymous";
      im.onload = () => { const k = Math.min(1, vyska / im.height), [c, x] = platno(Math.round(im.width * k), Math.round(im.height * k)); x.imageSmoothingQuality = "high"; x.drawImage(im, 0, 0, c.width, c.height); ok(c); };
      im.onerror = ne; im.src = url;
    });
  }
  function texZar() {
    const [c, x] = platno(128, 128), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.3, "rgba(255,255,255,.5)"); g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g; x.fillRect(0, 0, 128, 128); return c;
  }
  function texRyba() {
    const [c, x] = platno(260, 110);
    x.translate(10, 55);
    // ocas
    x.fillStyle = "#4d5a3a"; x.beginPath(); x.moveTo(40, 0); x.lineTo(0, -34); x.quadraticCurveTo(14, 0, 0, 34); x.closePath(); x.fill();
    // tělo
    const g = x.createLinearGradient(0, -40, 0, 40);
    g.addColorStop(0, "#3d4a2a"); g.addColorStop(0.35, "#7d8a56"); g.addColorStop(0.6, "#c9c7a0"); g.addColorStop(1, "#e9e4cc");
    x.fillStyle = g; x.beginPath(); x.moveTo(34, 0); x.bezierCurveTo(70, -48, 190, -46, 238, -4); x.quadraticCurveTo(244, 4, 236, 8); x.bezierCurveTo(190, 44, 70, 42, 34, 0); x.fill();
    // šupiny
    x.strokeStyle = "rgba(40,50,25,.25)"; x.lineWidth = 1;
    for (let a = 70; a < 210; a += 11) for (let b = -26; b < 26; b += 10) { x.beginPath(); x.arc(a + (b % 20 ? 5 : 0), b, 6, -1.2, 1.2); x.stroke(); }
    // ploutve, oko, skřele
    x.fillStyle = "#5b6a3c"; x.beginPath(); x.moveTo(110, -38); x.quadraticCurveTo(140, -62, 170, -38); x.closePath(); x.fill();
    x.fillStyle = "#b8784a"; x.beginPath(); x.moveTo(150, 26); x.quadraticCurveTo(160, 46, 176, 28); x.closePath(); x.fill();
    x.strokeStyle = "rgba(60,40,20,.5)"; x.lineWidth = 2; x.beginPath(); x.arc(200, 0, 18, -1.3, 1.3); x.stroke();
    x.fillStyle = "#f3e9c8"; x.beginPath(); x.arc(218, -8, 6, 0, 7); x.fill(); x.fillStyle = "#111"; x.beginPath(); x.arc(219, -8, 3.2, 0, 7); x.fill();
    x.fillStyle = "rgba(255,255,255,.35)"; x.beginPath(); x.ellipse(150, -14, 60, 6, -0.05, 0, 7); x.fill();
    return c;
  }
  function texRakos() {                                        // rákos v popředí
    const [c, x] = platno(420, 520);
    for (let i = 0; i < 70; i++) {
      const bx = 20 + rnd() * 380, v = 220 + rnd() * 290, sk = (rnd() - 0.5) * 90;
      x.strokeStyle = ["#2d3a18", "#3a4a1e", "#4a5524", "#28331a"][i % 4]; x.lineWidth = 2 + rnd() * 4; x.lineCap = "round";
      x.beginPath(); x.moveTo(bx, 520); x.quadraticCurveTo(bx + sk * 0.2, 520 - v * 0.6, bx + sk, 520 - v); x.stroke();
      if (i % 7 === 0) { x.fillStyle = "#4a3018"; x.beginPath(); x.ellipse(bx + sk, 520 - v, 5, 22, sk / 300, 0, 7); x.fill(); }
    }
    return c;
  }
  function vNadrzi(x, y) {
    let uvnitr = false;
    for (let i = 0, j = VODA.length - 1; i < VODA.length; j = i++) {
      const [xi, yi] = VODA[i], [xj, yj] = VODA[j];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) uvnitr = !uvnitr;
    }
    return uvnitr;
  }

  async function vytvor(host, o) {
    const PIXI = window.PIXI;
    const app = new PIXI.Application();
    await app.init({ resizeTo: host, backgroundAlpha: 0, antialias: true, resolution: Math.min(2, window.devicePixelRatio || 1), autoDensity: true, preference: "webgl" });
    host.appendChild(app.canvas);
    const T = (c) => PIXI.Texture.from(c), tZar = T(texZar());
    const svet = new PIXI.Container(); app.stage.addChild(svet);
    const bg = new PIXI.Sprite(T(await nactiObrazek(o.pozadi, 1024))); bg.width = W; bg.height = H; svet.addChild(bg);
    const odlesky = new PIXI.Graphics(); odlesky.blendMode = "add"; svet.addChild(odlesky);
    const kruhy = new PIXI.Graphics(); svet.addChild(kruhy);
    const rybaStin = new PIXI.Sprite(T(texRyba())); rybaStin.anchor.set(0.55, 0.5); rybaStin.tint = 0x101a14; rybaStin.alpha = 0; rybaStin.filters = [new PIXI.BlurFilter({ strength: 3 })]; svet.addChild(rybaStin);
    const vlasec = new PIXI.Graphics(); svet.addChild(vlasec);
    const splavek = new PIXI.Graphics(); svet.addChild(splavek);
    const ryba = new PIXI.Sprite(T(texRyba())); ryba.anchor.set(0.55, 0.5); ryba.alpha = 0; svet.addChild(ryba);
    const kapky = new PIXI.Container(); svet.addChild(kapky);
    const vazky = Array.from({ length: 3 }, (_, i) => { const g = new PIXI.Graphics(); svet.addChild(g); return { g, x: 400 + i * 300, y: 520 + i * 40, vx: 0, vy: 0, t: rnd() * 5 }; });
    const svetlusky = Array.from({ length: 22 }, () => { const s = new PIXI.Sprite(tZar); s.anchor.set(0.5); s.blendMode = "add"; s.tint = 0xffd890; s.scale.set(0.04 + rnd() * 0.05); svet.addChild(s); return { s, x: rnd() * W, y: 300 + rnd() * 500, f: rnd() * 6 }; });
    const rakos = new PIXI.Sprite(T(texRakos())); rakos.anchor.set(1, 1); rakos.position.set(W + 20, H + 10); svet.addChild(rakos);
    const prut = new PIXI.Graphics(); svet.addChild(prut);

    const st = {
      f: null, faze: "pre", cas: 0, zoom: 1, plovak: { ...SPLAVEK }, ponor: 0, hod: 0, hodi: false, zaber: false, trhnuti: 0,
      ohyb: 0, ohybCil: 0, napeti: 0, ryba: { x: SPLAVEK.x + 120, y: SPLAVEK.y + 40, h: 0.5, vx: 0, vy: 0 }, tah: 0, skok: 0,
      kruhy: [], kapky: [], otres: 0, konec: null, konecT: 0, prasklo: false, cervena: 0, kousek: 0, kousekT: 2000,
    };

    function kruh(x, y, sila) { st.kruhy.push({ x, y, t: 0, sila }); }
    function cakanec(x, y, n, sila = 1) {
      for (let i = 0; i < n; i++) {
        const s = new PIXI.Sprite(tZar); s.anchor.set(0.5); s.tint = 0xdfeeff; s.scale.set(0.05 + rnd() * 0.06); s.position.set(x, y); kapky.addChild(s);
        const a = -Math.PI / 2 + (rnd() - 0.5) * 2.2, v = (0.25 + rnd() * 0.45) * sila;
        st.kapky.push({ s, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, zivot: 500 + rnd() * 400 });
      }
      kruh(x, y, 1.6 * sila); kruh(x, y, 1 * sila);
    }

    function zobrazeni() {
      const w = app.screen.width, h = app.screen.height, z = Math.max(w / W, h / H) * st.zoom;
      const nasirku = w / h > 1.2;
      const t = clamp((st.zoom - 1) / 0.3, 0, 1);
      st.kx = st.kx ?? SPLAVEK.x;                                // na mobilu kamera sleduje rybu
      st.kx += (((st.faze === "fight" || st.konec) ? clamp(st.ryba.x, 500, 1250) : SPLAVEK.x - 120) - st.kx) * 0.04;
      const cx = nasirku ? W / 2 + (SPLAVEK.x - 80 - W / 2) * t : st.kx;
      const cy = H / 2 + (SPLAVEK.y + (st.faze === "fight" ? 170 : 110) - H / 2) * t;   // hladina v horní půlce, dole ovládání
      return { w, h, z, x: clamp(w / 2 - cx * z, w - W * z, 0), y: clamp(h / 2 - cy * z, h - H * z, 0) };
    }

    app.ticker.add((tk) => {
      const dt = Math.min(50, tk.deltaMS); st.cas += dt;
      st.zoom += (((st.faze === "fight") ? 1.3 : st.faze === "wait" ? 1.15 : 1.05) - st.zoom) * Math.min(1, dt / 600);
      const v = zobrazeni(), ot = st.otres * (rnd() - 0.5); st.otres = Math.max(0, st.otres - dt * 0.02);
      svet.scale.set(v.z); svet.position.set(v.x + ot, v.y + ot * 0.4);
      // třpyt hladiny
      odlesky.clear();
      for (let i = 0; i < 70; i++) {
        const bx = 240 + ((i * 197) % 1040), by = 560 + ((i * 89) % 280), fx = bx + Math.sin(st.cas / 900 + i) * 14;
        if (!vNadrzi(fx, by)) continue;
        const a = 0.05 + 0.08 * (0.5 + 0.5 * Math.sin(st.cas / 380 + i * 1.7)), d = 10 + (i % 5) * 6;
        odlesky.moveTo(fx - d, by).lineTo(fx + d, by).stroke({ width: 1.4, color: 0xffd6a8, alpha: a });
      }
      // kruhy na vodě
      kruhy.clear();
      st.kruhy = st.kruhy.filter((k) => {
        k.t += dt; const q = k.t / 1600; if (q >= 1) return false;
        kruhy.ellipse(k.x, k.y, 8 + q * 70 * k.sila, (8 + q * 70 * k.sila) * 0.28).stroke({ width: 1.6, color: 0xe8f0ff, alpha: (1 - q) * 0.55 });
        return true;
      });
      st.kapky = st.kapky.filter((k) => {
        k.t += dt; k.vy += 0.0014 * dt; k.s.x += k.vx * dt; k.s.y += k.vy * dt; k.s.alpha = 1 - k.t / k.zivot;
        if (k.t >= k.zivot) { (k.s.removeFromParent(), k.s.destroy()); return false; } return true;
      });
      // splávek
      let px = SPLAVEK.x, py = SPLAVEK.y, nahore = 0; void nahore;
      if (st.faze === "pre") { nahore = 1; px = SPICKA.x + 14 + Math.sin(st.cas / 700) * 6; py = SPICKA.y + 150; }   // splávek visí u špičky prutu
      else if (st.hodi) {
        st.hod = Math.min(1, st.hod + dt / 700);
        const q = st.hod; px = SPICKA.x + (SPLAVEK.x - SPICKA.x) * q; py = SPICKA.y + (SPLAVEK.y - SPICKA.y) * q - Math.sin(q * Math.PI) * 220;
        if (q >= 1) { st.hodi = false; cakanec(SPLAVEK.x, SPLAVEK.y, 10, 0.8); o.sfx && o.sfx("voda"); }
      } else if (st.faze === "wait") {
        st.kousekT -= dt;                                         // drobné ťukání (ryby okusují) — jen pro život, záběr hlásí server
        if (st.kousekT < 0) { st.kousek = 260; st.kousekT = 1800 + rnd() * 3500; kruh(px, py, 0.5); }
        st.kousek = Math.max(0, st.kousek - dt);
        const cil = st.zaber ? 1 : st.kousek > 0 ? 0.25 : 0;
        st.ponor += (cil - st.ponor) * Math.min(1, dt / (st.zaber ? 90 : 140));
        py += Math.sin(st.cas / 600) * 2 + st.ponor * 14;
        if (st.zaber && rnd() < dt / 260) kruh(px, py, 0.8);
      }
      st.plovak.x = px; st.plovak.y = py;
      splavek.clear();
      if (st.faze !== "fight" && !st.konec) {
        const hl = 1 - st.ponor;
        splavek.rect(px - 2, py - 26 * hl, 4, 26 * hl).fill({ color: 0xc8262a });
        splavek.rect(px - 2, py - 30 * hl, 4, 4 * hl).fill({ color: 0xfff4dc });
        splavek.ellipse(px, py - 2, 6 * hl + 1, 5 * hl + 1).fill({ color: 0xe8dcc0, alpha: hl });
        if (!st.hodi && st.faze !== "pre") splavek.ellipse(px, py + 1, 9, 2.5).fill({ color: 0x000000, alpha: 0.25 });
      }
      // ryba při zdolávání
      const f = st.f;
      if (st.faze === "fight" && f && !st.konec) {
        const p = POHYB[f.move] || POHYB[0], r = st.ryba;
        const cx = SPLAVEK.x + p.cil[0] * (1 - f.round * 0.22) - f.round * 90, cy = SPLAVEK.y + p.cil[1] * 0.5 + f.round * 40;
        r.vx += ((cx + Math.sin(st.cas / 300) * 30 - r.x) * 0.002 * p.rych - r.vx * 0.06) * dt / 16;
        r.vy += ((cy + Math.cos(st.cas / 410) * 14 - r.y) * 0.002 * p.rych - r.vy * 0.06) * dt / 16;
        r.x += r.vx * dt / 16; r.y += r.vy * dt / 16; r.h += (p.hloubka - r.h) * Math.min(1, dt / 500);
        if (p.skok) {
          st.skok += dt;
          const q = (st.skok % 1900) / 900;
          if (q < 1) {
            ryba.alpha = 1; ryba.position.set(r.x, r.y - Math.sin(q * Math.PI) * 120); ryba.rotation = -0.9 + q * 1.8; ryba.scale.set(0.55 * Math.sign(-r.vx || -1), 0.55);
            if (Math.abs(q - 0.02) < dt / 900) cakanec(r.x, r.y, 12, 1); if (Math.abs(q - 0.98) < dt / 900) cakanec(r.x, r.y, 14, 1.1);
          } else ryba.alpha = 0;
        } else ryba.alpha = Math.max(0, ryba.alpha - dt / 200);
        rybaStin.alpha = (1 - r.h * 0.6) * 0.85 * (ryba.alpha > 0.5 ? 0 : 1);
        rybaStin.position.set(r.x, r.y + r.h * 30); rybaStin.scale.set(0.5 * (r.vx > 0 ? -1 : 1) * (1 - r.h * 0.2), 0.42); rybaStin.rotation = Math.atan2(r.vy, Math.abs(r.vx) + 0.01) * 0.4 * Math.sign(-r.vx || 1);
        if (rnd() < dt / (p.rych > 1 ? 120 : 500)) kruh(r.x, r.y, 0.4 + p.rych * 0.3);
        st.napeti += ((0.35 + p.rych * 0.35 + (f.slack || 0) * 0.25) - st.napeti) * Math.min(1, dt / 300);
        st.plovak.x = r.x; st.plovak.y = r.y;
      } else if (!st.konec) { rybaStin.alpha = Math.max(0, rybaStin.alpha - dt / 300); st.napeti += ((st.zaber ? 0.25 : 0.05) - st.napeti) * Math.min(1, dt / 300); }
      // konec: vytažená ryba / prasklý vlasec
      if (st.konec) {
        st.konecT += dt;
        if (st.konec === "ulovek") {
          const q = clamp(st.konecT / 900, 0, 1), e = 1 - Math.pow(1 - q, 3);
          const x0 = st.ryba.x, y0 = st.ryba.y, x1 = SPICKA.x + 40, y1 = SPICKA.y + 150;
          ryba.alpha = 1; ryba.position.set(x0 + (x1 - x0) * e, y0 + (y1 - y0) * e - Math.sin(e * Math.PI) * 120);
          ryba.rotation = 1.3 + Math.sin(st.konecT / 70) * 0.25 * (1 - q * 0.6); ryba.scale.set(0.6, 0.6); rybaStin.alpha = 0;
          st.napeti = 0.6; st.plovak.x = ryba.x + 8; st.plovak.y = ryba.y - 50;
        } else { st.napeti = 0; rybaStin.alpha = Math.max(0, rybaStin.alpha - dt / 500); rybaStin.x += 2; }
      }
      // prut a vlasec
      st.ohybCil = st.trhnuti > 0 ? 0.9 : st.napeti;
      st.trhnuti = Math.max(0, st.trhnuti - dt);
      st.ohyb += (st.ohybCil - st.ohyb) * Math.min(1, dt / 120);
      const chv = st.faze === "fight" && !st.konec ? Math.sin(st.cas / 35) * st.napeti * 3 : 0;
      const sx = SPICKA.x + st.ohyb * 60 + chv, sy = SPICKA.y + st.ohyb * 110 + (st.faze === "pre" ? 30 : 0);
      prut.clear();
      const ox = (ZAKLAD.x + sx) / 2 + st.ohyb * 40, oy = (ZAKLAD.y + sy) / 2 - 40 + st.ohyb * 30;
      prut.moveTo(ZAKLAD.x, ZAKLAD.y).quadraticCurveTo(ox, oy, sx, sy).stroke({ width: 9, color: 0x5a3a1c, cap: "round" });
      prut.moveTo(ZAKLAD.x + 2, ZAKLAD.y - 2).quadraticCurveTo(ox + 2, oy - 2, sx, sy).stroke({ width: 2, color: 0xc49a62, alpha: 0.6, cap: "round" });
      prut.moveTo(ZAKLAD.x, ZAKLAD.y).lineTo(ZAKLAD.x + (ox - ZAKLAD.x) * 0.35, ZAKLAD.y + (oy - ZAKLAD.y) * 0.35).stroke({ width: 13, color: 0x3a2412, cap: "round" });
      for (const q of [0.45, 0.7, 0.9]) {                       // očka
        const t = q, bx = (1 - t) * (1 - t) * ZAKLAD.x + 2 * (1 - t) * t * ox + t * t * sx, by = (1 - t) * (1 - t) * ZAKLAD.y + 2 * (1 - t) * t * oy + t * t * sy;
        prut.circle(bx, by - 4, 3).stroke({ width: 1.2, color: 0x9aa0a8 });
      }
      vlasec.clear();
      if (!(st.konec === "prasklo" && st.konecT > 120)) {
        const tx = st.plovak.x, ty = st.plovak.y - (st.faze === "fight" || st.konec ? 0 : 28 * (1 - st.ponor)), prohyb = (1 - clamp(st.napeti * 1.6, 0, 1)) * 60;
        vlasec.moveTo(sx, sy).quadraticCurveTo((sx + tx) / 2, (sy + ty) / 2 + prohyb, tx, ty)
          .stroke({ width: 1.3, color: st.napeti > 0.9 ? 0xffb0a0 : 0xe8e4d8, alpha: 0.75 });
      } else if (st.konecT < 600) {                             // utržený vlasec švihne k prutu
        const q = (st.konecT - 120) / 480;
        vlasec.moveTo(sx, sy).quadraticCurveTo(sx + 80 * (1 - q), sy - 120 * (1 - q), sx + 200 * (1 - q), sy + 40 * (1 - q)).stroke({ width: 1.2, color: 0xe8e4d8, alpha: 1 - q });
      }
      // vážky a světlušky
      for (const z of vazky) {
        z.t += dt / 1000;
        if (rnd() < dt / 700) { z.vx = (rnd() - 0.5) * 6; z.vy = (rnd() - 0.5) * 3; }
        z.x = clamp(z.x + z.vx * dt / 16, 260, 1260); z.y = clamp(z.y + z.vy * dt / 16 + Math.sin(z.t * 9) * 0.3, 470, 760);
        const kr = Math.sin(st.cas / 18) * 0.6 + 0.6;
        z.g.clear(); z.g.position.set(z.x, z.y); z.g.rotation = Math.atan2(z.vy, z.vx || 0.01);
        z.g.moveTo(-14, 0).lineTo(10, 0).stroke({ width: 2.4, color: 0x2a6a7a });
        z.g.ellipse(0, -6 * kr, 9, 2.5).fill({ color: 0xcfe6ff, alpha: 0.5 }); z.g.ellipse(0, 6 * kr, 9, 2.5).fill({ color: 0xcfe6ff, alpha: 0.5 });
      }
      for (const s of svetlusky) { s.f += dt / 1500; s.s.position.set(s.x + Math.sin(s.f) * 30, s.y + Math.cos(s.f * 1.3) * 20); s.s.alpha = 0.25 + 0.25 * Math.sin(s.f * 4); }
      rakos.skew.x = Math.sin(st.cas / 1100) * 0.025;
    });

    function update(f, faze) {
      const P = st.f, pf = st.faze;
      st.f = f; st.faze = faze;
      if (faze === "wait" && pf !== "wait") { st.hodi = true; st.hod = 0; st.ponor = 0; st.zaber = false; o.sfx && o.sfx("lov-sustot"); }
      if (faze === "wait") {
        const z = !!(f && f.bite);
        if (z && !st.zaber) { cakanec(SPLAVEK.x, SPLAVEK.y, 8, 0.6); o.sfx && o.sfx("voda"); if (navigator.vibrate) navigator.vibrate(120); }
        st.zaber = z;
      }
      if (faze === "fight") {
        if (pf !== "fight") { st.trhnuti = 300; st.ryba.x = SPLAVEK.x; st.ryba.y = SPLAVEK.y; cakanec(SPLAVEK.x, SPLAVEK.y, 16, 1.2); st.otres = 4; st.skok = 0; }
        else if (P && f.slack > P.slack) { st.otres = 7; st.trhnuti = 420; o.sfx && o.sfx("ryba-napeti"); if (navigator.vibrate) navigator.vibrate([40, 30, 60]); }
        else if (P && f.round > P.round) { st.otres = 2; o.sfx && o.sfx("ryba-navijeni"); }
        if (P && f.move !== P.move) st.skok = 0;
      }
    }
    function zaseknout() { st.trhnuti = 280; o.sfx && o.sfx("lov-sustot"); }
    function konec(druh) {
      st.konec = druh === "ulovek" ? "ulovek" : "prasklo"; st.konecT = 0;
      if (druh === "ulovek") { cakanec(st.ryba.x, st.ryba.y, 22, 1.4); st.otres = 3; o.sfx && o.sfx("voda"); }
      else { st.otres = 6; o.sfx && o.sfx("ryba-prasklo"); if (navigator.vibrate) navigator.vibrate([80, 40, 120]); }
    }
    function znic() { const gl0 = app.renderer && app.renderer.gl; try { app.destroy(true, { children: true, texture: false }); } catch { /* už pryč */ } try { const ext = gl0 && gl0.getExtension("WEBGL_lose_context"); if (ext) ext.loseContext(); } catch { /* 1.0-3-64: kontext vrátit prohlížeči hned */ } }
    app.canvas.addEventListener("pointerdown", () => o.klik && o.klik());
    return { update, zaseknout, konec, znic };
  }

  window.KSRyba = { vytvor };
})();
