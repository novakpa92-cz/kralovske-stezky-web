// Královské stezky 1.0-3-59 — sklizeň na poli jako živá scéna (PixiJS) pro sedláka.
// Pravidla a skóre počítá miniPostup v hra.js (kroky terce / drz / okamzik); tady je jen obraz:
// klasy ve větru, srp, padající stébla a plevy, snop s povříslem a vůz, na který se hází snopy.
// Rozhraní stejné jako KSRemeslo: KSPole.vytvor(host, { pozadi, sfx }) → { fx, znic, st }.
(() => {
  "use strict";
  const W = 1280, H = 720;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let semeno = 29;
  const rnd = () => ((semeno = (semeno * 16807) % 2147483647) / 2147483647);
  function platno(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; }
  function nactiObrazek(url, vyska) {
    return new Promise((ok) => {
      const im = new Image(); im.crossOrigin = "anonymous";
      im.onload = () => { const k = Math.min(1, vyska / im.height), [c, x] = platno(Math.round(im.width * k), Math.round(im.height * k));
        x.imageSmoothingQuality = "high"; x.drawImage(im, 0, 0, c.width, c.height); ok(c); };
      im.onerror = () => { const [c, x] = platno(16, 9); x.fillStyle = "#6b5a2a"; x.fillRect(0, 0, 16, 9); ok(c); };
      im.src = url;
    });
  }
  function texZar() {
    const [c, x] = platno(64, 64), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.4, "rgba(255,255,255,.5)"); g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c;
  }

  async function vytvor(host, o) {
    const PIXI = window.PIXI;
    const app = new PIXI.Application();
    await app.init({ resizeTo: host, backgroundAlpha: 0, antialias: true, resolution: Math.min(2, window.devicePixelRatio || 1), autoDensity: true, preference: "webgl" });
    app.canvas.className = "mp-platno";
    host.prepend(app.canvas);
    const tZar = PIXI.Texture.from(texZar());
    const svet = new PIXI.Container(); app.stage.addChild(svet);
    const bg = new PIXI.Sprite(PIXI.Texture.from(await nactiObrazek(o.pozadi, 900)));
    const kb = Math.max(W / bg.texture.width, H / bg.texture.height); bg.scale.set(kb); bg.anchor.set(0.5); bg.position.set(W / 2, H / 2);
    const tlum = new PIXI.ColorMatrixFilter(); tlum.brightness(0.62, false); bg.filters = [new PIXI.BlurFilter({ strength: 2 }), tlum];
    svet.addChild(bg);
    const nebe = new PIXI.Graphics().rect(0, 0, W, H).fill({ color: 0x2a1a08, alpha: 0.18 }); svet.addChild(nebe);
    const zadni = new PIXI.Graphics(), vuz = new PIXI.Graphics(), klasy = new PIXI.Graphics(), snop = new PIXI.Graphics(), nastroj = new PIXI.Graphics();
    const vrstvaCastic = new PIXI.Container();
    [zadni, klasy, vuz, snop, nastroj, vrstvaCastic].forEach((g) => svet.addChild(g));

    const st = { cas: 0, typ: "", ok: false, v: 50, otres: 0, uder: 0, uderX: 0, uderY: 0, castice: [], vozX: 640, letici: [], naVoze: 0, konec: false, konecT: 0, sc: 0, mys: { x: 640, y: 460 } };
    // pole klasů: řada stébel s klasem, každé se kývá ve větru; posečená leží
    const STEBLA = [];
    for (let i = 0; i < 150; i++) {
      const x = 40 + rnd() * 1200, h = 150 + rnd() * 120, z = rnd();
      STEBLA.push({ x, h, f: rnd() * 6, y0: 560 + z * 150, sirka: 2 + z * 2, poseceno: 0, z });
    }
    STEBLA.sort((a, b) => a.y0 - b.y0);

    function plevy(x, y, n, sila = 1, barva = 0xe8cf7a) {
      for (let i = 0; i < n; i++) {
        const s = new PIXI.Sprite(tZar); s.anchor.set(0.5); s.tint = barva; s.scale.set(0.06 + rnd() * 0.08); s.position.set(x, y); vrstvaCastic.addChild(s);
        const a = -Math.PI / 2 + (rnd() - 0.5) * 2.4, v = (0.15 + rnd() * 0.45) * sila;
        st.castice.push({ s, vx: Math.cos(a) * v + 0.06, vy: Math.sin(a) * v, g: 0.0006, zivot: 900 + rnd() * 900, t: 0 });
      }
    }

    const mer = { k: 1, ox: 0, oy: 0 };
    function doSceny(cx, cy) {
      const r = app.canvas.getBoundingClientRect();
      return { x: (cx - r.left - mer.ox) / mer.k, y: (cy - r.top - mer.oy) / mer.k };
    }
    const pohyb = (e) => { const p = doSceny(e.clientX, e.clientY); st.mys = p; };
    host.addEventListener("pointermove", pohyb);

    function kresliVuz() {
      vuz.clear();
      if (st.typ !== "okamzik" && !st.konec) return;
      const x = st.vozX, y = 470;
      vuz.ellipse(x, y + 130, 190, 18).fill({ color: 0x000000, alpha: 0.3 });
      vuz.roundRect(x - 170, y + 20, 340, 70, 6).fill(0x6b4423).stroke({ width: 4, color: 0x2e1a0b });
      for (let i = 0; i < 5; i++) vuz.rect(x - 160 + i * 68, y + 24, 4, 62).fill({ color: 0x2e1a0b, alpha: 0.6 });
      for (const dx of [-110, 110]) {
        vuz.circle(x + dx, y + 100, 38).fill(0x4a2e14).stroke({ width: 6, color: 0x24150a });
        for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + st.vozX / 38; vuz.moveTo(x + dx, y + 100).lineTo(x + dx + Math.cos(a) * 34, y + 100 + Math.sin(a) * 34).stroke({ width: 3, color: 0x24150a }); }
      }
      vuz.moveTo(x + 170, y + 60).lineTo(x + 280, y + 80).stroke({ width: 6, color: 0x4a2e14 });
      // naložené snopy
      for (let i = 0; i < st.naVoze; i++) { const sx = x - 130 + (i % 4) * 85, sy = y + 10 - Math.floor(i / 4) * 34; kresliSnop(vuz, sx, sy, 0.6, 1); }
    }
    function kresliSnop(g, x, y, m, utazeni) {
      const sir = 46 * m * (1.25 - 0.35 * utazeni);
      g.poly([x - sir, y + 70 * m, x - 14 * m, y, x + 14 * m, y, x + sir, y + 70 * m]).fill(0xd9b24a).stroke({ width: 2, color: 0x8a6420 });
      for (let i = -3; i <= 3; i++) g.moveTo(x + i * 5 * m, y + 2).lineTo(x + i * 3 * m, y - 40 * m).stroke({ width: 3 * m, color: 0xe3c05a });
      for (let i = -3; i <= 3; i++) g.ellipse(x + i * 3 * m, y - 44 * m, 4 * m, 10 * m).fill(0xc99a32);
      g.rect(x - 18 * m, y + 22 * m, 36 * m, 7 * m).fill(0x8a6a2a);
    }

    app.ticker.add((tk) => {
      const dt = Math.min(50, tk.deltaMS); st.cas += dt;
      const sw = app.screen.width, sh = app.screen.height, k = Math.max(sw / W, sh / H);
      mer.k = k; mer.ox = (sw - W * k) / 2; mer.oy = (sh - H * k) / 2;
      const ot = st.otres > 0 ? (rnd() - 0.5) * st.otres : 0; st.otres = Math.max(0, st.otres - dt / 60);
      svet.scale.set(k); svet.position.set(mer.ox + ot, mer.oy + ot * 0.6);
      // klasy ve větru (vítr sílí s nárazy)
      const vitr = Math.sin(st.cas / 1700) * 0.5 + Math.sin(st.cas / 530) * 0.2;
      klasy.clear();
      zadni.clear(); zadni.rect(0, 540, W, 180).fill({ color: 0x6b5220, alpha: 0.45 });
      for (const s of STEBLA) {
        s.f += dt / 900;
        if (s.poseceno) {
          klasy.moveTo(s.x - 30, s.y0).lineTo(s.x + 30, s.y0 - 6).stroke({ width: s.sirka, color: 0xb08a3a, alpha: 0.85 });
          klasy.rect(s.x - 4, s.y0 - 14, 8, 14).fill({ color: 0x9a7a30, alpha: 0.9 });
          continue;
        }
        const ohyb = (vitr + Math.sin(s.f + s.x / 90) * 0.25) * (0.5 + s.z * 0.6) * 26;
        const tx = s.x + ohyb, ty = s.y0 - s.h;
        klasy.moveTo(s.x, s.y0).quadraticCurveTo(s.x + ohyb * 0.3, s.y0 - s.h * 0.6, tx, ty).stroke({ width: s.sirka, color: s.z > 0.5 ? 0xcfa94a : 0xb89236 });
        klasy.ellipse(tx, ty - 14, 5 + s.z * 3, 16 + s.z * 6).fill(s.z > 0.5 ? 0xe2bf5e : 0xc9a240);
      }
      // srp jde za myší při sekání
      nastroj.clear();
      if (st.typ === "terce") {
        const m = st.mys, sek = st.uder > 0 ? st.uder / 180 : 0; st.uder = Math.max(0, st.uder - dt);
        nastroj.position.set(m.x, m.y); nastroj.rotation = -0.6 + sek * 1.6;
        nastroj.roundRect(-8, 0, 16, 90, 5).fill(0x7a4a24).stroke({ width: 2, color: 0x2e1a0b });
        nastroj.moveTo(0, 0).arc(-48, 0, 48, 0, -Math.PI * 0.95, true).stroke({ width: 9, color: 0xbfc3c8 });
        nastroj.moveTo(0, 0).arc(-48, 0, 48, 0, -Math.PI * 0.95, true).stroke({ width: 2, color: 0x5a5e64 });
      }
      // snop uprostřed při vázání: povříslo se utahuje
      snop.clear();
      if (st.typ === "drz") {
        const u = clamp(st.v / 100, 0, 1);
        kresliSnop(snop, 640, 420, 2.2, u);
        snop.rect(640 - 50 * (1.3 - 0.4 * u), 470, 100 * (1.3 - 0.4 * u), 12).fill(st.ok ? 0x6a8a3a : u > 0.85 ? 0xa83a24 : 0x8a6a2a);
        if (u > 0.9 && rnd() < dt / 120) plevy(640, 470, 1, 0.6);
      }
      // vůz jede, snop letí
      if (st.typ === "okamzik") st.vozX += ((180 + st.v * 9.2) - st.vozX) * Math.min(1, dt / 120);
      kresliVuz();
      for (let i = st.letici.length - 1; i >= 0; i--) {
        const l = st.letici[i]; l.t += dt; const z = Math.min(1, l.t / 600);
        const x = l.x0 + (l.x1 - l.x0) * z, y = l.y0 + (l.y1 - l.y0) * z - Math.sin(z * Math.PI) * 220;
        kresliSnop(snop, x, y, 0.8, 1);
        if (z >= 1) { st.letici.splice(i, 1); if (l.trefa) st.naVoze = Math.min(8, st.naVoze + 1); plevy(x, y + 40, l.trefa ? 10 : 18, 0.8); st.otres = l.trefa ? 2 : 4; }
      }
      for (let i = st.castice.length - 1; i >= 0; i--) {
        const c = st.castice[i]; c.t += dt;
        c.vy += c.g * dt; c.s.x += c.vx * dt; c.s.y += c.vy * dt; c.s.rotation += dt / 200;
        const z = c.t / c.zivot; c.s.alpha = 1 - z;
        if (z >= 1) { c.s.removeFromParent(); c.s.destroy(); st.castice.splice(i, 1); }
      }
      if (st.konec) { st.konecT += dt; if (st.konecT < 900 && st.sc >= 3 && rnd() < dt / 40) plevy(200 + rnd() * 880, 200, 2, 0.4, 0xffe08a); }
    });

    function fx(udalost, d = {}) {
      switch (udalost) {
        case "faze":
          st.typ = d.typ; st.ok = false; st.v = d.typ === "drz" ? 10 : 50;
          if (d.typ !== "terce") for (const s of STEBLA) s.poseceno = 1;          // po sekání zůstane strniště
          if (d.typ === "okamzik") { st.vozX = 180; st.naVoze = 2; }
          break;
        case "drz": st.v = d.v; st.ok = d.ok; break;
        case "okamzik": st.v = d.x; break;
        case "ted": {
          const trefa = Math.abs(st.vozX - 640) < 140;
          st.letici.push({ x0: 640, y0: 700, x1: trefa ? st.vozX : 640, y1: trefa ? 450 : 640, t: 0, trefa });
          o.sfx && o.sfx("klik");
          break;
        }
        case "zasah": {
          const p = doSceny(d.x, d.y);
          st.uder = 180; st.otres = 3;
          let n = 0;
          for (const s of STEBLA) if (!s.poseceno && Math.abs(s.x - p.x) < 90 && n < 9) { s.poseceno = 1; n++; }
          plevy(p.x, p.y, 16, 1.1);
          break;
        }
        case "vedle": { const p = doSceny(d.x, d.y); st.uder = 120; plevy(p.x, p.y, 3, 0.4, 0x9a8a5a); break; }
        case "konec": st.konec = true; st.konecT = 0; st.sc = d.sc || 0; st.typ = ""; break;
        default: break;
      }
    }
    function znic() { host.removeEventListener("pointermove", pohyb); const gl0 = app.renderer && app.renderer.gl; try { app.destroy(true, { children: true, texture: false }); } catch { /* už pryč */ } try { const ext = gl0 && gl0.getExtension("WEBGL_lose_context"); if (ext) ext.loseContext(); } catch { /* 1.0-3-64: kontext vrátit prohlížeči hned */ } }
    return { fx, znic, st };
  }

  window.KSPole = { vytvor };
})();
