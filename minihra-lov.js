// Královské stezky 1.0-3-57 — lov jako živá scéna (PixiJS).
// Pravidla (stopy, plížení, větření, chvíle na výstřel, zásah) počítá dál server; tady je kresba, pohyb a ovládání.
// Zvíře je malovaný obrázek rozdělený na síť bodů: dýchá, pase se, při větření zvedne hlavu, natočí se bokem, uteče nebo padne.
(() => {
  "use strict";
  const W = 1536, H = 1024, NOHY = { x: 1000, y: 668 };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const hladce = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  let semeno = 77;
  const rnd = () => ((semeno = (semeno * 16807) % 2147483647) / 2147483647);
  // výška ve světě, obrys v obrázku (0–1) a krk (kolem něj se otáčí hlava); pastva = hlava dole, zvedne ji při větření
  const ZVIRE = {
    "Zajíc": { soubor: "zajic", vyska: 150, box: [0.12, 0.016, 0.926, 0.973], krk: [0.42, 0.36], zvedni: 0.07, pastva: false },
    "Liška": { soubor: "liska", vyska: 118, box: [0.047, 0.3, 0.98, 0.741], krk: [0.34, 0.37], zvedni: 0.42, pastva: true },
    "Srnec": { soubor: "srnec", vyska: 205, box: [0.039, 0.221, 0.963, 0.826], krk: [0.37, 0.41], zvedni: 0.8, pastva: true },
    "Divočák": { soubor: "divocak", vyska: 150, box: [0.047, 0.27, 0.969, 0.811], krk: [0.4, 0.42], zvedni: 0.34, pastva: true },
    "Jelen": { soubor: "jelen", vyska: 330, box: [0.082, 0.022, 0.941, 0.991], krk: [0.41, 0.4], zvedni: -0.1, pastva: false },
    "Vlk": { soubor: "vlk", vyska: 205, box: [0.051, 0.12, 0.963, 0.881], krk: [0.36, 0.37], zvedni: 0.08, pastva: false },
    // vlákno A (Pavel 8. 12.): nová zvěř – bažant, muflon, medvěd (box se doladí podle obrázku)
    "Bažant": { soubor: "bazant", vyska: 95, box: [0.031, 0.429, 0.969, 0.846], krk: [0.2, 0.47], zvedni: 0.15, pastva: true },
    "Muflon": { soubor: "muflon", vyska: 175, box: [0.061, 0.294, 0.939, 0.911], krk: [0.3, 0.4], zvedni: 0.4, pastva: true },
    "Medvěd": { soubor: "medved", vyska: 230, box: [0.055, 0.268, 0.961, 0.789], krk: [0.3, 0.42], zvedni: 0.25, pastva: true },
  };
  const VITR = { "od západu": 1, "od východu": -1, "od severu": 0.4, "od jihu": -0.4 };

  function platno(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; }

  function texTrava(w, h, hustota, tmava) {
    const [c, x] = platno(w, h);
    const barvy = tmava ? ["#1c2611", "#25311a", "#2f3b17", "#3a3617", "#2a2410", "#33421c"] : ["#a7a24c", "#b9a653", "#8f9a3e", "#c2a85a", "#9d8a3e", "#7f8c38"];
    for (let i = 0; i < hustota; i++) {
      const bx = rnd() * w, vy = h * (tmava ? 0.25 + rnd() * 0.75 : 0.4 + rnd() * 0.6), sklon = (rnd() - 0.5) * (tmava ? 140 : 50), sir = tmava ? 3 + rnd() * 6 : 1.5 + rnd() * 2.5;
      const g = x.createLinearGradient(0, h, 0, h - vy);
      const b = barvy[Math.floor(rnd() * barvy.length)];
      g.addColorStop(0, tmava ? "#0d1208" : b); g.addColorStop(1, b);
      x.beginPath(); x.moveTo(bx - sir, h); x.quadraticCurveTo(bx + sklon * 0.15, h - vy * 0.55, bx + sklon, h - vy);
      x.quadraticCurveTo(bx + sklon * 0.15 + sir * 0.3, h - vy * 0.55, bx + sir, h); x.closePath();
      x.fillStyle = g; x.globalAlpha = tmava ? 0.95 : 0.55 + rnd() * 0.35; x.fill();
    }
    if (tmava) {                                               // kapradí po stranách (úkryt lovce)
      for (const [kx, smer, vel] of [[w * 0.04, 1, 1], [w * 0.97, -1, 1.1], [w * 0.17, 1, 0.8], [w * 0.86, -1, 0.85], [w * 0.5, 1, 0.5]]) {
        for (let l = 0; l < 7; l++) {
          const a = smer * (-0.9 + l * 0.28), d = h * vel * (0.6 + rnd() * 0.35);
          x.save(); x.translate(kx, h + 10); x.rotate(a);
          x.globalAlpha = 1; x.strokeStyle = "#16200d"; x.lineWidth = 4; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(smer * 18, -d * 0.6, smer * 40, -d); x.stroke();
          for (let k = 10; k < d; k += 8) {
            const q = k / d, lis = (1 - q) * 38 * vel + 6, px = smer * 40 * q * q, py = -k;
            x.fillStyle = (k / 8) % 2 ? "#22301a" : "#2b3c1d";
            x.beginPath(); x.ellipse(px - lis / 2, py, lis / 2, 4, -0.5, 0, 7); x.ellipse(px + lis / 2, py, lis / 2, 4, 0.5, 0, 7); x.fill();
          }
          x.restore();
        }
      }
    }
    x.globalAlpha = 1;
    if (!tmava) {                                              // měkké okraje — tráva vrůstá do louky
      x.globalCompositeOperation = "destination-in";
      const gv = x.createLinearGradient(0, 0, 0, h); gv.addColorStop(0, "#000"); gv.addColorStop(0.55, "#000"); gv.addColorStop(1, "rgba(0,0,0,0)");
      x.fillStyle = gv; x.fillRect(0, 0, w, h);
      const gh = x.createLinearGradient(0, 0, w, 0); gh.addColorStop(0, "rgba(0,0,0,0)"); gh.addColorStop(0.2, "#000"); gh.addColorStop(0.8, "#000"); gh.addColorStop(1, "rgba(0,0,0,0)");
      x.fillStyle = gh; x.fillRect(0, 0, w, h);
      x.globalCompositeOperation = "source-over";
    }
    return c;
  }
  // obrázek zvířete zmenšený v prohlížeči kvalitně (síť jinak zrní a třepí okraje)
  function nactiObrazek(url, vyska) {
    return new Promise((ok, ne) => {
      const im = new Image(); im.crossOrigin = "anonymous"; im.decoding = "async";
      im.onload = () => {
        const k = Math.min(1, vyska / im.height), [c, x] = platno(Math.round(im.width * k), Math.round(im.height * k));
        x.imageSmoothingQuality = "high"; x.drawImage(im, 0, 0, c.width, c.height); ok(c);
      };
      im.onerror = ne; im.src = url;
    });
  }
  function texList(barva) {
    const [c, x] = platno(32, 32);
    x.translate(16, 16); x.fillStyle = barva;
    x.beginPath(); x.moveTo(0, -14);
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.55; x.lineTo(Math.cos(a) * 14, Math.sin(a) * 14 + 4); x.lineTo(Math.cos(a + 0.27) * 7, Math.sin(a + 0.27) * 7 + 4); }
    x.closePath(); x.fill();
    x.strokeStyle = "rgba(60,30,10,.6)"; x.lineWidth = 1; x.beginPath(); x.moveTo(0, -10); x.lineTo(0, 14); x.stroke();
    return c;
  }
  function texZar() {
    const [c, x] = platno(128, 128);
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.3, "rgba(255,255,255,.5)"); g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g; x.fillRect(0, 0, 128, 128); return c;
  }
  function texPaprsek() {
    const [c, x] = platno(64, 512);
    const g = x.createLinearGradient(0, 0, 64, 0);
    g.addColorStop(0, "rgba(255,240,200,0)"); g.addColorStop(0.5, "rgba(255,240,200,.9)"); g.addColorStop(1, "rgba(255,240,200,0)");
    x.fillStyle = g; x.fillRect(0, 0, 64, 512);
    const m = x.createLinearGradient(0, 0, 0, 512); m.addColorStop(0, "rgba(0,0,0,0)"); m.addColorStop(0.3, "rgba(0,0,0,1)"); m.addColorStop(1, "rgba(0,0,0,0)");
    x.globalCompositeOperation = "destination-in"; x.fillStyle = m; x.fillRect(0, 0, 64, 512);
    return c;
  }
  function texVineta() {
    const [c, x] = platno(512, 512);
    const g = x.createRadialGradient(256, 256, 120, 256, 256, 362);
    g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,1)");
    x.fillStyle = g; x.fillRect(0, 0, 512, 512); return c;
  }

  async function vytvor(host, o) {
    const PIXI = window.PIXI;
    const app = new PIXI.Application();
    await app.init({ resizeTo: host, backgroundAlpha: 0, antialias: true, resolution: Math.min(2, window.devicePixelRatio || 1), autoDensity: true, preference: "webgl" });
    host.appendChild(app.canvas);
    const T = (c) => PIXI.Texture.from(c);
    const tZar = T(texZar()), tListy = ["#c8641e", "#d98c2a", "#a8461a", "#b8a03a"].map((b) => T(texList(b)));
    const pozadi = PIXI.Texture.from(await nactiObrazek(o.pozadi, 1024));   // ne Assets: ty si zakládají worker z blob:, CSP ho zakáže

    const svet = new PIXI.Container(), hud = new PIXI.Container();
    app.stage.addChild(svet, hud);
    const bg = new PIXI.Sprite(pozadi); bg.width = W; bg.height = H; svet.addChild(bg);
    const paprsky = Array.from({ length: 3 }, (_, i) => {
      const s = new PIXI.Sprite(T(texPaprsek())); s.anchor.set(0.5, 0); s.blendMode = "add";
      s.position.set(1040 + i * 70, 150); s.rotation = 0.62; s.scale.set(1.4 + i * 0.5, 1.5); s.alpha = 0.12; svet.addChild(s); return s;
    });
    const mlha = new PIXI.Sprite(tZar); mlha.anchor.set(0.5); mlha.position.set(760, 470); mlha.scale.set(14, 1.2); mlha.alpha = 0.14; mlha.blendMode = "add"; svet.addChild(mlha);
    const zvireObal = new PIXI.Container(); svet.addChild(zvireObal);
    const stin = new PIXI.Sprite(tZar); stin.anchor.set(0.5); stin.tint = 0x000000; stin.alpha = 0.35; zvireObal.addChild(stin);
    const travaStred = new PIXI.Sprite(T(texTrava(640, 80, 1000, false))); travaStred.anchor.set(0.5, 1); travaStred.position.set(NOHY.x, NOHY.y + 8); svet.addChild(travaStred);
    const sipky = new PIXI.Container(); svet.addChild(sipky);
    const listi = new PIXI.Container(); svet.addChild(listi);
    const travaPopredi = new PIXI.Sprite(T(texTrava(W, 330, 700, true))); travaPopredi.anchor.set(0.5, 1); travaPopredi.position.set(W / 2, H + 6); svet.addChild(travaPopredi);
    const vineta = new PIXI.Sprite(T(texVineta())); hud.addChild(vineta);
    const zamer = new PIXI.Graphics(); hud.addChild(zamer);
    const sipLet = new PIXI.Graphics(); hud.addChild(sipLet);

    const st = {
      a: null, druh: null, mesh: null, puvodni: null, cas: 0, uhel: 0, otoc: 1, otocCil: 1, zoom: 1, zoomCil: 1, posX: 0,
      utek: 0, pad: 0, utok: 0, otres: 0, napnuti: 0, drzi: false, drziOd: 0, strelil: false, poz: { x: 0, y: 0 }, vitr: 1, listy: [],
      zvedaHlavu: 0, pristiOhlednuti: 4000, sipka: null, popredi: 0, cervena: 0, konec: null,
    };

    for (let i = 0; i < 34; i++) {
      const s = new PIXI.Sprite(tListy[i % 4]); s.anchor.set(0.5); s.scale.set(0.5 + rnd() * 0.6); listi.addChild(s);
      st.listy.push({ s, x: rnd() * W, y: rnd() * H, v: 0.6 + rnd() * 1.2, f: rnd() * 6, r: rnd() * 6 });
    }

    async function nastavZvire(druh) {
      const d = ZVIRE[druh] || ZVIRE["Srnec"];
      const dpr = Math.min(2, window.devicePixelRatio || 1), potreba = d.vyska / (d.box[3] - d.box[1]) * 2.2 * dpr * Math.max(app.screen.width / W, app.screen.height / H);
      const tex = PIXI.Texture.from(await nactiObrazek(o.zvire(d.soubor), clamp(potreba, 380, 1536)));
      if (st.mesh) { const stary = st.mesh; stary.removeFromParent(); requestAnimationFrame(() => stary.destroy()); }   // 1.0-3-64: zničit až po snímku
      const mesh = new PIXI.MeshPlane({ texture: tex, verticesX: 22, verticesY: 22 });
      const tw = tex.width, th = tex.height, sc = d.vyska / ((d.box[3] - d.box[1]) * th);
      mesh.pivot.set(((d.box[0] + d.box[2]) / 2) * tw, d.box[3] * th);
      mesh.scale.set(sc);
      zvireObal.addChild(mesh);
      st.mesh = mesh; st.d = d; st.tw = tw; st.th = th; st.sc = sc;
      st.puvodni = Float32Array.from(mesh.geometry.positions);
      zvireObal.position.set(NOHY.x, NOHY.y);
      stin.scale.set((d.box[2] - d.box[0]) * tw * sc / 110, 0.32);
      st.druh = druh;
      st.hlas = false; o.predem && o.predem("hlas-" + d.soubor);
    }

    function deformuj() {                                       // dech, pohyb hlavy kolem krku
      const d = st.d, p = st.puvodni, pos = st.mesh.geometry.positions;
      const kx = d.krk[0] * st.tw, ky = d.krk[1] * st.th, cs = Math.cos(st.uhel), sn = Math.sin(st.uhel);
      const dech = Math.sin(st.cas / 450) * 0.012, bx = ((d.box[0] + d.box[2]) / 2 + 0.08) * st.tw, by = (d.box[1] + d.box[3]) / 2 * st.th;
      for (let i = 0; i < p.length; i += 2) {
        let x = p[i], y = p[i + 1];
        const nx = x / st.tw, w = hladce(d.krk[0] + 0.03, d.krk[0] - 0.12, nx);
        x += (x - bx) * dech * (1 - w) * 0.6; y += (y - by) * dech * (1 - w);
        if (w > 0) {
          const dx = x - kx, dy = y - ky, a = w;
          const rx = kx + dx * cs - dy * sn, ry = ky + dx * sn + dy * cs;
          x = x + (rx - x) * a; y = y + (ry - y) * a;
        }
        pos[i] = x; pos[i + 1] = y;
      }
      st.mesh.geometry.getBuffer("aPosition").update();
    }

    function stredZvirete() {
      const d = st.d, b = st.mesh.getBounds();
      const sir = b.width, vys = b.height;
      return { x: b.x + sir / 2, y: b.y + vys * 0.45, w: sir * (d.box[2] - d.box[0]) / 1, h: vys };
    }

    function zobrazeni() {
      const w = app.screen.width, h = app.screen.height;
      const zakl = Math.max(w / W, h / H);
      const z = zakl * st.zoom;
      const nasirku = w / h > 1.2;
      const t = clamp((st.zoom - 1) / 0.9, 0, 1);
      const cilX = nasirku ? W / 2 + (NOHY.x - 40 - W / 2) * t : NOHY.x - 40;
      const cilY = H / 2 + (NOHY.y - 110 - H / 2) * t;
      let x = w / 2 - cilX * z, y = h / 2 - cilY * z;
      x = clamp(x, w - W * z, 0); y = clamp(y, h - H * z, 0);
      return { w, h, z, x, y };
    }

    app.ticker.add((tk) => {
      if (!st.mesh || !st.a) return;
      const dt = Math.min(50, tk.deltaMS); st.cas += dt;
      const a = st.a, d = st.d;
      st.zoom += (st.zoomCil - st.zoom) * Math.min(1, dt / 500);
      const v = zobrazeni(), ot = st.otres * (rnd() - 0.5);
      st.otres = Math.max(0, st.otres - dt * 0.02);
      svet.scale.set(v.z); svet.position.set(v.x + ot, v.y + ot * 0.5);
      vineta.width = v.w; vineta.height = v.h;
      vineta.alpha = 0.22 + (a.stage === "aim" ? 0.14 : a.stage === "freeze" ? 0.14 + 0.06 * Math.sin(st.cas / 140) : 0);   // 1.0-3-62: světlejší
      vineta.tint = st.cervena > 0 ? 0x5a0000 : 0x000000; st.cervena = Math.max(0, st.cervena - dt / 900);
      // hlava: pastva s občasným ohlédnutím, při větření nahoru
      let cilUhel = 0;
      if (a.stage === "freeze") cilUhel = d.zvedni;
      else if (d.pastva) {
        st.pristiOhlednuti -= dt;
        if (st.pristiOhlednuti < 0) { st.zvedaHlavu = 1800; st.pristiOhlednuti = 5000 + rnd() * 5000; }
        st.zvedaHlavu = Math.max(0, st.zvedaHlavu - dt);
        cilUhel = (st.zvedaHlavu > 0 ? d.zvedni * 0.55 : 0) + Math.sin(st.cas / 160) * 0.025 * (st.zvedaHlavu > 0 ? 0 : 1);
      } else cilUhel = Math.sin(st.cas / 900) * 0.03 + (Math.sin(st.cas / 2300) > 0.85 ? 0.05 : 0);
      if (st.konec !== "pad") st.uhel += (cilUhel - st.uhel) * Math.min(1, dt / (a.stage === "freeze" ? 140 : 380));
      deformuj();
      // natočení (bokem / jinak), útěk, pád, útok
      st.otoc += (st.otocCil - st.otoc) * Math.min(1, dt / 220);
      let sx = st.otoc, x = NOHY.x + st.posX, y = NOHY.y, rot = 0, alfa = 1, mer = 1;
      if (st.konec === "utek") {
        st.utek += dt;
        const t = st.utek / 1000;
        sx = -1; x += t * t * 900 + t * 300; y -= Math.abs(Math.sin(t * 9)) * 26; alfa = clamp(1.8 - t, 0, 1);
      } else if (st.konec === "pad") {
        st.pad = Math.min(1, st.pad + dt / 650);
        const e = 1 - Math.pow(1 - st.pad, 3);
        rot = e * 0.22; mer = 1; st.mesh.scale.y = st.sc * (1 - e * 0.5); st.uhel += (d.zvedni * -0.3 - st.uhel) * 0.05; y += e * 6;
      } else if (st.konec === "utok") {
        st.utok += dt;
        const t = Math.min(1, st.utok / 900);
        sx = 0.55 + 0.1 * Math.sin(st.utok / 40); mer = 1 + t * t * 2.6; y += t * 160; x -= t * 140; st.otres = 10 * t;
      }
      zvireObal.position.set(x, y); zvireObal.rotation = rot; zvireObal.alpha = alfa;
      st.mesh.scale.x = st.sc * sx * mer; if (st.konec !== "pad") st.mesh.scale.y = st.sc * mer * (1 + Math.sin(st.cas / 450) * 0.004);
      stin.alpha = 0.35 * alfa;
      // vítr: tráva a listí
      const vit = st.vitr;
      travaStred.skew.x = Math.sin(st.cas / 700) * 0.04 * vit + vit * 0.03;
      travaPopredi.skew.x = Math.sin(st.cas / 900 + 1) * 0.05 * vit + vit * 0.02;
      st.popredi += ((a.stage === "aim" ? 1 : 0) - st.popredi) * Math.min(1, dt / 400);
      travaPopredi.y = H + 6 + st.popredi * 220;
      for (const l of st.listy) {
        l.f += dt / 600; l.x += (vit * 1.4 * l.v + Math.sin(l.f) * 0.6) * dt / 16; l.y += (0.5 * l.v + Math.cos(l.f * 1.3) * 0.4) * dt / 16;
        if (l.x > W + 30) l.x = -30; if (l.x < -30) l.x = W + 30; if (l.y > H + 30) { l.y = -30; l.x = rnd() * W; }
        l.s.position.set(l.x, l.y); l.s.rotation = l.r + l.f * 1.5 * Math.sign(vit || 1); l.s.scale.y = Math.abs(Math.cos(l.f * 2)) * 0.8 + 0.2;
      }
      paprsky.forEach((p, i) => { p.alpha = 0.09 + 0.05 * Math.sin(st.cas / (1700 + i * 400) + i); });
      // míření
      zamer.clear();
      if (a.stage === "aim" && !st.konec) {
        const c = stredZvirete();
        const zakl = Math.max(0.04, (0.12 - 0.007 * (a.lov || 0))) * Math.min(v.w, v.h);   // 1.0-3-62: muška krouží méně (dřív 0,2)
        if (st.drzi) st.napnuti = Math.min(1, st.napnuti + dt / 600); else st.napnuti = Math.max(0, st.napnuti - dt / 300);
        const drziMs = st.drzi ? performance.now() - st.drziOd : 0;
        const unava = drziMs > 3000 ? Math.min(1.2, (drziMs - 3000) / 2000) : 0;
        const amp = zakl * (1 - st.napnuti * 0.85 + unava);
        const u = st.cas / 1400;                                   // 1.0-3-62 (Pavel): muška se pohybuje o něco pomaleji
        st.poz.x = c.x + amp * Math.sin(u * 1.7) * Math.cos(u * 0.6) + (unava ? (rnd() - 0.5) * 6 * unava : 0);
        st.poz.y = c.y + amp * 0.7 * Math.sin(u * 2.3 + 1);
        const na = naZvireti(), r = 18 + (1 - st.napnuti) * 10, barva = a.side ? (na ? 0xff4a2a : 0xffb08a) : 0xf3e2b8;
        zamer.circle(st.poz.x, st.poz.y, r).stroke({ width: 2, color: barva, alpha: 0.9 });
        zamer.circle(st.poz.x, st.poz.y, 2.2).fill({ color: barva });
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) zamer.moveTo(st.poz.x + dx * (r + 4), st.poz.y + dy * (r + 4)).lineTo(st.poz.x + dx * (r + 14), st.poz.y + dy * (r + 14)).stroke({ width: 2, color: barva, alpha: 0.9 });
        // šíp na tětivě (zespodu do středu)
        const sx0 = v.w * 0.5 + 30, sy0 = v.h + 10, k = 0.32 + st.napnuti * 0.1;
        kresliSip(zamer, sx0, sy0, sx0 + (st.poz.x - sx0) * k, sy0 + (st.poz.y - sy0) * k, 1);
      }
      if (st.sipka) {                                          // šíp v letu
        const s = st.sipka; s.t += dt;
        const q = Math.min(1, s.t / 240), e = q;
        const hx = s.x0 + (s.x1 - s.x0) * e, hy = s.y0 + (s.y1 - s.y0) * e - Math.sin(q * Math.PI) * 30;
        sipLet.clear();
        if (q < 1) kresliSip(sipLet, hx - (s.x1 - s.x0) * 0.12 * (1 - q), hy - (s.y1 - s.y0) * 0.12 * (1 - q), hx, hy, 1 - q * 0.75);
        else { st.sipka = null; sipLet.clear(); }
      }
    });

    function kresliSip(g, x0, y0, x1, y1, m) {
      g.moveTo(x0, y0).lineTo(x1, y1).stroke({ width: 4 * m, color: 0x6b4423 });
      g.moveTo(x0, y0).lineTo(x1, y1).stroke({ width: 1.4 * m, color: 0xc49a62, alpha: 0.8 });
      const a = Math.atan2(y1 - y0, x1 - x0), hx = x1 + Math.cos(a) * 12 * m, hy = y1 + Math.sin(a) * 12 * m;
      g.poly([x1 + Math.cos(a + 1.6) * 5 * m, y1 + Math.sin(a + 1.6) * 5 * m, hx, hy, x1 + Math.cos(a - 1.6) * 5 * m, y1 + Math.sin(a - 1.6) * 5 * m]).fill({ color: 0x9aa0a8 });
      for (const s of [-1, 1]) g.poly([x0, y0, x0 + Math.cos(a + s * 2.7) * 16 * m, y0 + Math.sin(a + s * 2.7) * 16 * m, x0 + Math.cos(a) * 18 * m, y0 + Math.sin(a) * 18 * m]).fill({ color: 0xe8e0d0, alpha: 0.9 });
    }

    function naZvireti() {
      const b = st.mesh.getBounds(), d = st.d;
      const sx = b.width, sy = b.height;
      const x0 = b.x + sx * 0.22, x1 = b.x + sx * 0.78, y0 = b.y + sy * 0.25, y1 = b.y + sy * 0.78;
      void d;
      return st.poz.x > x0 && st.poz.x < x1 && st.poz.y > y0 && st.poz.y < y1;
    }

    async function update(a) {
      const P = st.a;
      st.a = a;
      if (!P || P.animal !== a.animal) { await nastavZvire(a.animal); st.konec = null; }
      st.vitr = VITR[a.wind] ?? 0.6;
      if (a.stage === "approach") {
        st.zoomCil = 1; st.otocCil = 1;
        if (!st.hlas) { st.hlas = true; setTimeout(() => o.sfx && o.sfx("hlas-" + st.d.soubor), 600 + Math.random() * 900); }
      }
      else if (a.stage === "freeze") {
        st.zoomCil = 1.3; st.otocCil = 1;
        if (!P || P.stage !== "freeze") { o.sfx && o.sfx("lov-srdce"); if (navigator.vibrate) navigator.vibrate([20, 120, 20]); }
      } else if (a.stage === "aim") {
        st.zoomCil = 1.9;
        st.otocCil = a.side ? 1 : 0.42;
        if (a.side && !(P && P.side)) { o.sfx && o.sfx("lov-sustot"); if (navigator.vibrate) navigator.vibrate(60); }
      }
    }

    function napni() {
      if (!st.a || st.a.stage !== "aim" || st.konec || st.strelil) return;
      if (!st.drzi) { st.drzi = true; st.drziOd = performance.now(); o.sfx && o.sfx("lov-tetiva"); }
    }
    function pust() {
      if (!st.drzi) return;
      st.drzi = false;
      if (st.napnuti < 0.35) { st.napnuti = 0; return; }              // jen ťukl — nic
      if (!st.a.side) { o.vedle && o.vedle("brzy"); st.napnuti = 0; return; }   // 1.0-3-62: dřív než se natočí bokem se nestřílí
      if (!naZvireti()) { o.vedle && o.vedle(); st.napnuti = 0; return; }
      vystrel();
    }
    function vystrel() {
      if (st.strelil) return;
      st.strelil = true;
      const v = zobrazeni();
      st.sipka = { x0: v.w * 0.5 + 30, y0: v.h + 10, x1: st.poz.x, y1: st.poz.y, t: 0 };
      st.cil = { x: (st.poz.x - v.x) / v.z, y: (st.poz.y - v.y) / v.z };
      st.napnuti = 0;
      o.sfx && o.sfx("lov-vystrel");
      setTimeout(() => o.strel(), 200);
    }
    function konec(druh) {                                            // "pad" | "utek" | "utok"
      st.konec = druh; st.utek = st.pad = st.utok = 0;
      if (druh === "pad") {
        st.otres = 4; o.sfx && o.sfx("lov-zasah");
        if (st.cil) { const g = new PIXI.Graphics(); kresliSip(g, st.cil.x - 26, st.cil.y + 10, st.cil.x, st.cil.y, 0.8); zvireObal.addChild(g); g.position.set(-NOHY.x - st.posX, -NOHY.y); }
      } else if (druh === "utek") {
        o.sfx && o.sfx("lov-utek");
        if (st.cil) { const g = new PIXI.Graphics(); kresliSip(g, st.cil.x - 30, st.cil.y + 30, st.cil.x + 20, st.cil.y + 60, 0.8); sipky.addChild(g); }
      } else { st.cervena = 1; o.sfx && o.sfx("lov-utok"); if (navigator.vibrate) navigator.vibrate([90, 40, 160]); }
    }
    function znic() { const gl0 = app.renderer && app.renderer.gl; try { app.destroy(true, { children: true, texture: false }); } catch { /* už pryč */ } try { const ext = gl0 && gl0.getExtension("WEBGL_lose_context"); if (ext) ext.loseContext(); } catch { /* 1.0-3-64: kontext vrátit prohlížeči hned */ } }

    const cv = app.canvas; cv.style.touchAction = "none";
    cv.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse" || e.button === 0) { napni(); cv.setPointerCapture(e.pointerId); } });
    cv.addEventListener("pointerup", pust);
    cv.addEventListener("pointercancel", () => { st.drzi = false; });

    function povol() { st.drzi = false; }                          // 1.0-3-65: zrušený dotyk — tětiva se povolí bez výstřelu
    return { update, napni, pust, povol, konec, znic, strilel: () => st.strelil };
  }

  window.KSLov = { vytvor };
})();
