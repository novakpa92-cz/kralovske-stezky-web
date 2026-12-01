// Královské stezky 1.0-3-59 — řemeslné minihry jako živá scéna (PixiJS): kovárna a vaření.
// Pravidla a skóre počítá dál miniPostup v hra.js (kroky drz / terce / naklon / okamzik / kolo);
// tady je jen obraz, který na to, co hráč dělá, reaguje: výheň, žhnoucí kov, jiskry pod kladivem, pára při kalení,
// brusné kolo — nebo plotna, hrnec, bubliny a pára. Rozhraní: KSRemeslo.vytvor(host, { scena, pozadi }) → { fx, znic }.
(() => {
  "use strict";
  const W = 1280, H = 720;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let semeno = 17;
  const rnd = () => ((semeno = (semeno * 16807) % 2147483647) / 2147483647);
  function platno(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; }
  function nactiObrazek(url, vyska) {
    return new Promise((ok) => {
      const im = new Image(); im.crossOrigin = "anonymous";
      im.onload = () => { const k = Math.min(1, vyska / im.height), [c, x] = platno(Math.round(im.width * k), Math.round(im.height * k));
        x.imageSmoothingQuality = "high"; x.drawImage(im, 0, 0, c.width, c.height); ok(c); };
      im.onerror = () => { const [c, x] = platno(16, 9); x.fillStyle = "#1a120b"; x.fillRect(0, 0, 16, 9); ok(c); };
      im.src = url;
    });
  }
  function texZar() {
    const [c, x] = platno(128, 128), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.35, "rgba(255,255,255,.45)"); g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g; x.fillRect(0, 0, 128, 128); return c;
  }
  // barva žhavého kovu podle teploty 0–100: šedá → tmavě rudá → třešňová → oranžová → žlutá → bílá
  const ZAR = [[0, [110, 108, 104]], [25, [120, 40, 28]], [45, [190, 30, 20]], [62, [235, 90, 20]], [80, [255, 190, 60]], [100, [255, 250, 225]]];
  function barvaZaru(t) {
    t = clamp(t, 0, 100);
    for (let i = 1; i < ZAR.length; i++) if (t <= ZAR[i][0]) {
      const [t0, a] = ZAR[i - 1], [t1, b] = ZAR[i], k = (t - t0) / (t1 - t0);
      return (Math.round(a[0] + (b[0] - a[0]) * k) << 16) | (Math.round(a[1] + (b[1] - a[1]) * k) << 8) | Math.round(a[2] + (b[2] - a[2]) * k);
    }
    return 0xfffae1;
  }
  // barva jídla v hrnci: syrové → hotové → připálené
  function barvaJidla(t) {
    const S = [[0, [150, 130, 90]], [55, [150, 90, 40]], [75, [120, 60, 25]], [100, [40, 25, 15]]];
    t = clamp(t, 0, 100);
    for (let i = 1; i < S.length; i++) if (t <= S[i][0]) {
      const [t0, a] = S[i - 1], [t1, b] = S[i], k = (t - t0) / (t1 - t0);
      return (Math.round(a[0] + (b[0] - a[0]) * k) << 16) | (Math.round(a[1] + (b[1] - a[1]) * k) << 8) | Math.round(a[2] + (b[2] - a[2]) * k);
    }
    return 0x28190f;
  }

  async function vytvor(host, o) {
    const PIXI = window.PIXI, kov = o.scena !== "vareni";
    const app = new PIXI.Application();
    await app.init({ resizeTo: host, backgroundAlpha: 0, antialias: true, resolution: Math.min(2, window.devicePixelRatio || 1), autoDensity: true, preference: "webgl" });
    app.canvas.className = "mp-platno";
    host.prepend(app.canvas);
    const T = (c) => PIXI.Texture.from(c), tZar = T(texZar());
    const svet = new PIXI.Container(); app.stage.addChild(svet);
    const bg = new PIXI.Sprite(T(await nactiObrazek(o.pozadi, 900)));
    const kb = Math.max(W / bg.texture.width, H / bg.texture.height); bg.scale.set(kb); bg.anchor.set(0.5); bg.position.set(W / 2, H / 2);
    const tlum = new PIXI.ColorMatrixFilter(); tlum.brightness(0.45, false); bg.filters = [new PIXI.BlurFilter({ strength: 3 }), tlum];
    svet.addChild(bg);
    const sero = new PIXI.Graphics().rect(0, 0, W, H).fill({ color: 0x0b0704, alpha: 0.35 }); svet.addChild(sero);

    const st = { cas: 0, typ: "", vzhled: "", tep: 15, tepCil: 15, ok: false, kolo: 0, koloV: 0, naklon: 0, cil: 0, otres: 0, uder: 0, uderX: 0, uderY: 0,
      castice: [], para: 0, varH: 15, jidlo: 10, konec: null, konecT: 0, sc: 0 };
    const vrstvaOhen = new PIXI.Container(); svet.addChild(vrstvaOhen);
    const svetloOhne = new PIXI.Sprite(tZar); svetloOhne.anchor.set(0.5); svetloOhne.blendMode = "add"; svetloOhne.tint = 0xff7a20;
    const stul = new PIXI.Graphics(); svet.addChild(stul);
    const kus = new PIXI.Graphics(); svet.addChild(kus);
    const zarKusu = new PIXI.Sprite(tZar); zarKusu.anchor.set(0.5); zarKusu.blendMode = "add"; svet.addChild(zarKusu);
    const nastroj = new PIXI.Graphics(); svet.addChild(nastroj);
    const vrstvaCastic = new PIXI.Container(); svet.addChild(vrstvaCastic);
    const plameny = [];

    // ---------------------------------------------------------------- kulisy
    const OHEN = kov ? { x: 250, y: 560, s: 1 } : { x: 640, y: 640, s: 1.25 };
    svetloOhne.position.set(OHEN.x, OHEN.y - 40); svetloOhne.scale.set(5 * OHEN.s); vrstvaOhen.addChild(svetloOhne);
    if (kov) {
      // výheň: kamenné ohniště vlevo
      stul.roundRect(110, 560, 290, 160, 14).fill(0x3a3029).stroke({ width: 4, color: 0x1e1814 });
      for (let i = 0; i < 9; i++) stul.roundRect(120 + (i % 3) * 92, 575 + Math.floor(i / 3) * 46, 86, 40, 6).stroke({ width: 2, color: 0x241c17, alpha: 0.8 });
      stul.rect(120, 548, 270, 18).fill(0x1b1310);
      // kovadlina uprostřed
      stul.poly([560, 520, 980, 520, 1010, 540, 940, 560, 860, 560, 840, 620, 900, 680, 640, 680, 700, 620, 680, 560, 590, 560, 520, 540]).fill(0x2b2a2c).stroke({ width: 4, color: 0x121113 });
      stul.rect(560, 520, 420, 8).fill({ color: 0x77767a, alpha: 0.6 });
      stul.roundRect(600, 680, 340, 40, 8).fill(0x3b2a1a);
      // necky s vodou vpravo
      stul.roundRect(1050, 590, 200, 120, 12).fill(0x4a3420).stroke({ width: 4, color: 0x22170d });
      stul.ellipse(1150, 600, 96, 18).fill(0x1c2a30);
    } else {
      // ohniště s plotnou a hrnec
      stul.roundRect(380, 600, 520, 120, 16).fill(0x3a3029).stroke({ width: 4, color: 0x1e1814 });
      stul.rect(400, 588, 480, 16).fill(0x18120e);
    }
    for (let i = 0; i < (kov ? 26 : 30); i++) {
      const p = new PIXI.Sprite(tZar); p.anchor.set(0.5, 0.8); p.blendMode = "add"; vrstvaOhen.addChild(p);
      plameny.push({ p, f: rnd() * 6, x: (rnd() - 0.5) * (kov ? 220 : 300), r: 0.25 + rnd() * 0.35 });
    }
    const HRNEC = { x: 640, y: 470, rx: 170, ry: 40 };
    const bubliny = [];

    function jiskry(x, y, n, sila = 1, barva = 0xffc060) {
      for (let i = 0; i < n; i++) {
        const s = new PIXI.Sprite(tZar); s.anchor.set(0.5); s.blendMode = "add"; s.tint = barva; s.scale.set(0.03 + rnd() * 0.04); s.position.set(x, y); vrstvaCastic.addChild(s);
        const a = -Math.PI / 2 + (rnd() - 0.5) * 2.6, v = (0.35 + rnd() * 0.7) * sila;
        st.castice.push({ s, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 0.0016, zivot: 500 + rnd() * 600, t: 0, druh: "jiskra" });
      }
    }
    function para(x, y, n, sila = 1) {
      for (let i = 0; i < n; i++) {
        const s = new PIXI.Sprite(tZar); s.anchor.set(0.5); s.tint = 0xdfe4ea; s.alpha = 0; s.scale.set(0.6 + rnd() * 0.8); s.position.set(x + (rnd() - 0.5) * 120, y); vrstvaCastic.addChild(s);
        st.castice.push({ s, vx: (rnd() - 0.5) * 0.05, vy: -(0.06 + rnd() * 0.08) * sila, g: 0, zivot: 1400 + rnd() * 1200, t: 0, druh: "para" });
      }
    }
    function kapky(x, y, n, barva) {
      for (let i = 0; i < n; i++) {
        const s = new PIXI.Sprite(tZar); s.anchor.set(0.5); s.tint = barva; s.scale.set(0.05 + rnd() * 0.05); s.position.set(x, y); vrstvaCastic.addChild(s);
        const a = -Math.PI / 2 + (rnd() - 0.5) * 1.8, v = 0.25 + rnd() * 0.4;
        st.castice.push({ s, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 0.0014, zivot: 700, t: 0, druh: "kapka" });
      }
    }

    // ---------------------------------------------------------------- převod souřadnic DOM → scéna
    const mer = { k: 1, ox: 0, oy: 0 };
    function doSceny(cx, cy) {
      const r = app.canvas.getBoundingClientRect();
      return { x: (cx - r.left - mer.ox) / mer.k, y: (cy - r.top - mer.oy) / mer.k };
    }

    // ---------------------------------------------------------------- kreslení každý snímek
    app.ticker.add((tk) => {
      const dt = Math.min(50, tk.deltaMS); st.cas += dt;
      const sw = app.screen.width, sh = app.screen.height, k = Math.max(sw / W, sh / H);
      mer.k = k; mer.ox = (sw - W * k) / 2; mer.oy = (sh - H * k) / 2;
      const ot = st.otres > 0 ? (rnd() - 0.5) * st.otres : 0; st.otres = Math.max(0, st.otres - dt / 60);
      svet.scale.set(k); svet.position.set(mer.ox + ot, mer.oy + ot * 0.6);
      st.tep += (st.tepCil - st.tep) * Math.min(1, dt / 220);
      // oheň: síla podle žáru (kovárna) nebo plotny (vaření)
      const sila = kov ? clamp(0.35 + st.tep / 110, 0.3, 1.3) : clamp(0.3 + st.varH / 100, 0.3, 1.3);
      svetloOhne.alpha = 0.35 + 0.35 * sila + Math.sin(st.cas / 90) * 0.04;
      svetloOhne.scale.set((4.2 + sila * 1.6) * OHEN.s);
      for (const pl of plameny) {
        pl.f += dt / (380 + pl.r * 300);
        const fz = pl.f % 1, v = (60 + 160 * sila) * OHEN.s;
        pl.p.position.set(OHEN.x + pl.x * (1 - fz * 0.6) + Math.sin(pl.f * 7) * 8, OHEN.y - 10 - fz * v);
        pl.p.scale.set(pl.r * (1 - fz) * (0.9 + sila * 0.5) * OHEN.s, pl.r * 1.6 * (1 - fz) * (0.9 + sila * 0.5) * OHEN.s);
        pl.p.alpha = (1 - fz) * 0.9; pl.p.tint = fz < 0.3 ? 0xffe4a0 : fz < 0.6 ? 0xff9a30 : 0xd2401a;
      }
      if (kov) kresliKovarnu(dt); else kresliHrnec(dt);
      for (let i = st.castice.length - 1; i >= 0; i--) {
        const c = st.castice[i]; c.t += dt;
        c.vy += c.g * dt; c.s.x += c.vx * dt; c.s.y += c.vy * dt;
        const z = c.t / c.zivot;
        if (c.druh === "para") { c.s.alpha = Math.sin(Math.min(1, z) * Math.PI) * (kov ? 0.35 : 0.18); c.s.scale.set(c.s.scale.x + dt * 0.0006); }
        else c.s.alpha = 1 - z;
        if (z >= 1) { c.s.removeFromParent(); c.s.destroy(); st.castice.splice(i, 1); }
      }
      if (st.konec) {
        st.konecT += dt;
        if (st.konecT < 60 && st.sc >= 3) jiskry(kov ? 780 : HRNEC.x, kov ? 500 : HRNEC.y, 3, 1.2, 0xffe08a);
      }
    });

    function kresliKovarnu(dt) {
      // obrobek na kovadlině (nebo kolo / čepel podle kroku)
      kus.clear(); nastroj.clear(); kus.position.set(0, 0); kus.rotation = 0;
      const barva = barvaZaru(st.tep);
      if (st.typ === "kolo") {
        st.kolo += st.koloV * dt * 0.0006;
        const cx = 780, cy = 420, R = 150;
        kus.circle(cx, cy, R).fill(0x7d7468).stroke({ width: 8, color: 0x3d342a });
        kus.circle(cx, cy, R * 0.7).fill(0x958b7c);
        for (let i = 0; i < 10; i++) { const a = st.kolo + i * Math.PI / 5; kus.moveTo(cx, cy).lineTo(cx + Math.cos(a) * R * 0.92, cy + Math.sin(a) * R * 0.92).stroke({ width: 4, color: 0x5b5146 }); }
        kus.circle(cx, cy, 20).fill(0x3d2a17);
        kus.rect(cx - 12, cy + R - 4, 24, 150).fill(0x3b2a1a);
        if (st.ok && rnd() < dt / 30) jiskry(cx - R + 10, cy + 20, 2, 0.9);
        zarKusu.alpha = 0;
        return;
      }
      // čepel/plát na kovadlině
      const nak = st.typ === "naklon" ? st.naklon : 0;
      kus.position.set(780, 505); kus.rotation = nak * Math.PI / 360;
      kus.roundRect(-220, -20, 400, 34, 8).fill(barva).stroke({ width: 3, color: 0x2a1510, alpha: 0.6 });
      kus.poly([180, -20, 250, -3, 180, 14]).fill(barva);
      kus.rect(-300, -8, 80, 10).fill(0x3a2a1c);                    // kleště
      if (st.typ === "naklon") {                                     // čára, podle které se pilníkuje
        kus.moveTo(-200, -4).lineTo(170, -4).stroke({ width: 2, color: 0xfff0c0, alpha: 0.5 });
        if (st.ok && rnd() < dt / 40) jiskry(780 + Math.cos(kus.rotation) * 120, 500 + Math.sin(kus.rotation) * 120, 2, 0.6);
      }
      zarKusu.position.set(780, 505); zarKusu.tint = barva; zarKusu.alpha = clamp((st.tep - 35) / 80, 0, 0.75); zarKusu.scale.set(4.4, 1.2);
      // kladivo: po úderu se švihne zpátky nahoru
      st.uder = Math.max(0, st.uder - dt);
      const f = st.uder > 0 ? Math.sin((st.uder / 180) * Math.PI) : 0;
      const hx = st.uderX || 820, hy = (st.uderY || 470) - 150 + f * 120;
      if (st.typ === "terce") {
        nastroj.position.set(hx, hy); nastroj.rotation = -0.5 + f * 0.6;
        nastroj.roundRect(-8, 0, 16, 190, 6).fill(0x6b4a2a).stroke({ width: 2, color: 0x2e1d10 });
        nastroj.roundRect(-46, -26, 92, 44, 6).fill(0x4a4a4e).stroke({ width: 3, color: 0x1a1a1c });
      }
      // kalení: ponoření do necek
      if (st.typ === "okamzik" && st.ponor > 0) { st.ponor = Math.max(0, st.ponor - dt); if (rnd() < dt / 25) para(1150, 590, 1, 1.2); }
    }

    function kresliHrnec(dt) {
      kus.clear(); nastroj.clear(); zarKusu.alpha = 0;
      const { x, y, rx, ry } = HRNEC;
      // hrnec
      kus.ellipse(x, y + 120, rx * 1.05, 26).fill({ color: 0x000000, alpha: 0.35 });
      kus.moveTo(x - rx, y).bezierCurveTo(x - rx, y + 150, x + rx, y + 150, x + rx, y).fill(0x1d1b1c).stroke({ width: 5, color: 0x0c0b0b });
      kus.ellipse(x, y, rx, ry).fill(0x121011).stroke({ width: 6, color: 0x2b2829 });
      kus.ellipse(x, y + 4, rx - 14, ry - 10).fill(barvaJidla(st.jidlo));
      kus.moveTo(x - rx - 10, y - 10).bezierCurveTo(x - rx - 40, y - 160, x + rx + 40, y - 160, x + rx + 10, y - 10).stroke({ width: 4, color: 0x2b2829 });
      // bubliny podle plotny
      const var_ = clamp(st.varH, 0, 100);
      if (rnd() < dt * (0.002 + var_ / 2500)) bubliny.push({ x: x + (rnd() - 0.5) * (rx - 30) * 2, y: y + (rnd() - 0.5) * (ry - 14), r: 0, max: 5 + rnd() * 10 });
      for (let i = bubliny.length - 1; i >= 0; i--) {
        const b = bubliny[i]; b.r += dt * 0.02 * (0.5 + var_ / 100);
        kus.circle(b.x, b.y, b.r).stroke({ width: 2, color: 0xe8d9b0, alpha: 0.6 });
        if (b.r >= b.max) { bubliny.splice(i, 1); if (var_ > 60 && rnd() < 0.4) kapky(b.x, b.y, 2, barvaJidla(st.jidlo)); }
      }
      if (rnd() < dt * (0.0015 + var_ / 3200)) para(x, y - 20, 1, 0.8 + var_ / 120);
      // vařečka při míchání
      if (st.typ === "terce") {
        const a = st.cas / 260;
        nastroj.position.set(x + Math.cos(a) * 70, y + Math.sin(a) * 12 - 10); nastroj.rotation = 0.5 + Math.cos(a) * 0.15;
        nastroj.roundRect(-7, -230, 14, 230, 6).fill(0x8a5a32).stroke({ width: 2, color: 0x3e2614 });
        nastroj.ellipse(0, 4, 18, 26).fill(0x8a5a32);
      }
    }

    // ---------------------------------------------------------------- události z minihry
    function fx(udalost, d = {}) {
      switch (udalost) {
        case "faze":
          st.typ = d.typ; st.vzhled = d.vzhled || ""; st.ok = false;
          if (kov && d.typ === "okamzik") st.tepCil = 60;
          if (!kov && d.typ === "drz") st.varH = 20;
          break;
        case "drz":                                   // v 0–100: žár kovu / plotny
          st.ok = d.ok;
          if (kov) st.tepCil = d.v; else { st.varH = d.v; st.jidlo = Math.min(55, st.jidlo + 0.02); }
          break;
        case "kolo": st.koloV = d.v; st.ok = d.ok; break;
        case "naklon": st.naklon = d.a; st.ok = d.ok; if (kov) st.tepCil = 30; break;
        case "okamzik":                               // jezdec 0–100: barva kovu při kalení / barva jídla
          if (kov) st.tepCil = 20 + d.x * 0.8; else st.jidlo = d.x;
          break;
        case "ted": {
          if (kov) { st.ponor = 900; st.tepCil = 8; st.tep = Math.min(st.tep, 30); para(1150, 590, 18, 1.4); st.otres = 2; o.sfx && o.sfx("ryba-prasklo"); }
          else { para(HRNEC.x, HRNEC.y - 30, 12, 1.2); }
          break;
        }
        case "zasah": {
          const p = doSceny(d.x, d.y);
          st.uder = 180; st.uderX = p.x; st.uderY = p.y; st.otres = 5;
          if (kov) { jiskry(p.x, p.y, 14 + Math.round(st.tep / 10), 1.1); st.tep = Math.min(100, st.tep + 3); }
          else kapky(p.x, p.y, 8, barvaJidla(st.jidlo));
          break;
        }
        case "vedle": { const p = doSceny(d.x, d.y); st.otres = 2; if (kov) jiskry(p.x, p.y, 3, 0.4, 0x9a9a9a); break; }
        case "terce-plocha": break;
        case "konec": st.konec = true; st.konecT = 0; st.sc = d.sc || 0; break;
        default: break;
      }
    }
    function znic() { const gl0 = app.renderer && app.renderer.gl; try { app.destroy(true, { children: true, texture: false }); } catch { /* už pryč */ } try { const ext = gl0 && gl0.getExtension("WEBGL_lose_context"); if (ext) ext.loseContext(); } catch { /* 1.0-3-64: kontext vrátit prohlížeči hned */ } }
    return { fx, znic, st };
  }

  window.KSRemeslo = { vytvor };
})();
