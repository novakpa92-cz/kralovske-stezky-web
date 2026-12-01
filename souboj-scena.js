// Královské stezky 1.0-3-58 — souboj jako živá scéna (PixiJS): družina vlevo, nepřátelé vpravo.
// Pravidla boje počítá dál server; scéna jen ukazuje, kdo stojí, kdo je na tahu, kdo koho zasáhl a jak moc.
// Postavy: složená postava hráče (Postava.platno) nebo malovaný portrét nepřítele; dýchají, napřahují se, výpad, zásah, pád.
(() => {
  "use strict";
  const W = 1600, H = 900, ZEM = 800;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  let semeno = 9;
  const rnd = () => ((semeno = (semeno * 16807) % 2147483647) / 2147483647);
  function platno(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; }
  function nactiObrazek(url) {
    return new Promise((ok, ne) => { const im = new Image(); im.crossOrigin = "anonymous"; im.onload = () => ok(im); im.onerror = ne; im.src = url; });
  }
  // zmenší obraz a ořízne ho na obrys postavy (průhlednost) — scéna pak staví na chodidla a měří výšku
  function orizni(zdroj, vyska) {
    const k = Math.min(1, vyska / zdroj.height), [c, x] = platno(Math.round(zdroj.width * k), Math.round(zdroj.height * k));
    x.imageSmoothingQuality = "high"; x.drawImage(zdroj, 0, 0, c.width, c.height);
    const d = x.getImageData(0, 0, c.width, c.height).data;
    let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
    for (let y = 0; y < c.height; y += 2) for (let xx = 0; xx < c.width; xx += 2) if (d[(y * c.width + xx) * 4 + 3] > 40) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 <= x0) return c;
    const [o, ox] = platno(x1 - x0 + 4, y1 - y0 + 4); ox.drawImage(c, x0 - 2, y0 - 2, o.width, o.height, 0, 0, o.width, o.height);
    return o;
  }
  function texZar() {
    const [c, x] = platno(128, 128), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.35, "rgba(255,255,255,.45)"); g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g; x.fillRect(0, 0, 128, 128); return c;
  }
  function texVineta() {
    const [c, x] = platno(512, 288), g = x.createRadialGradient(256, 150, 90, 256, 150, 330);
    g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,.9)"); x.fillStyle = g; x.fillRect(0, 0, 512, 288); return c;
  }
  // rozmístění: přední řada blíž (větší, níž), zadní řada za ní
  const MISTA_D = [[560, 1], [400, 0.84], [700, 0.84], [470, 0.72]];
  const MISTA_N = [[1060, 1], [1290, 0.8], [870, 0.8], [1200, 0.68], [960, 0.68]];

  async function vytvor(host, o) {
    const PIXI = window.PIXI;
    const app = new PIXI.Application();
    await app.init({ resizeTo: host, backgroundAlpha: 0, antialias: true, resolution: Math.min(2, window.devicePixelRatio || 1), autoDensity: true, preference: "webgl" });
    host.appendChild(app.canvas);
    const T = (c) => PIXI.Texture.from(c), tZar = T(texZar());
    const zadni = new PIXI.Container(), svet = new PIXI.Container(), hud = new PIXI.Container(); app.stage.addChild(zadni, svet, hud);
    const pozadi = new PIXI.Sprite(); pozadi.anchor.set(0.5); zadni.addChild(pozadi);   // pozadí přes celé okno (cover), postavy ve světě
    const prizemi = new PIXI.Graphics(); svet.addChild(prizemi);
    const postavy = new PIXI.Container(); postavy.sortableChildren = true; svet.addChild(postavy);
    const efekty = new PIXI.Container(); svet.addChild(efekty);
    const vineta = new PIXI.Sprite(T(texVineta())); hud.addChild(vineta);
    const stitky = new PIXI.Container(); svet.addChild(stitky);
    svet.addChild(efekty);                                   // čísla a jiskry nad štítky a bublinami
    const prach = Array.from({ length: 24 }, () => { const s = new PIXI.Sprite(tZar); s.anchor.set(0.5); s.blendMode = "add"; s.tint = 0xffe0b0; s.scale.set(0.03 + rnd() * 0.04); s.alpha = 0.3; svet.addChild(s); return { s, x: rnd() * W, y: 200 + rnd() * 650, f: rnd() * 6 }; });

    const st = { cas: 0, fig: new Map(), castice: [], cisla: [], otres: 0, fronta: Promise.resolve(), naTahu: null, cil: null };

    async function nastavPozadi(url) {
      if (!url || st.bgUrl === url) return;
      st.bgUrl = url;
      try { const im = await nactiObrazek(url); pozadi.texture = T(im); } catch { /* bez pozadí */ }
    }

    // ---------------------------------------------------------- jedna postava ve scéně
    function novaFigura(klic, strana) {
      const c = new PIXI.Container(), stin = new PIXI.Sprite(tZar), telo = new PIXI.Sprite(), zar = new PIXI.Sprite(), kruh = new PIXI.Graphics();
      stin.anchor.set(0.5); stin.tint = 0x000000; stin.alpha = 0.45;
      telo.anchor.set(0.5, 1); zar.anchor.set(0.5, 1); zar.blendMode = "add"; zar.alpha = 0;
      c.addChild(kruh, stin, telo, zar);
      const stitek = new PIXI.Container(), jm = new PIXI.Text({ text: "", style: { fontFamily: "Georgia, serif", fontSize: 30, fontWeight: "700", fill: 0xf6e2b0, dropShadow: { color: 0, blur: 3, distance: 1, alpha: 1 } } }), bar = new PIXI.Graphics();
      jm.anchor.set(0.5, 1); jm.resolution = 2; stitek.addChild(bar, jm); stitky.addChild(stitek);
      postavy.addChild(c);
      const f = { klic, strana, c, stin, telo, zar, kruh, stitek, jm, bar, x: 0, y: ZEM, m: 1, vyska: 520, zdroj: null,
        hp: 1, max: 1, hpZobr: 1, ziva: true, umira: 0, faze: rnd() * 6, vypad: 0, uskok: 0, odraz: 0, napriah: 0, blesk: 0, bleskBarva: 0xffffff };
      st.fig.set(klic, f);
      return f;
    }
    async function nastavObraz(f, zdroj, vyska) {
      if (f.zdroj === zdroj) return;
      f.zdroj = zdroj;
      let cv = null;
      try { cv = typeof zdroj === "string" ? orizni(await nactiObrazek(zdroj), 900) : zdroj ? orizni(zdroj, 900) : null; } catch { cv = null; }
      if (!cv) return;
      const tex = T(cv); f.telo.texture = tex; f.zar.texture = tex;
      f.vyska = vyska; f.pomer = cv.width / cv.height;
      const k = vyska / cv.height; f.telo.scale.set(k * (f.strana === "n" && f.otocit ? -1 : 1), k); f.zar.scale.copyFrom(f.telo.scale);
      f.sirka = cv.width * k;
    }

    // ---------------------------------------------------------- stav ze serveru
    async function nastav(s) {
      await nastavPozadi(s.pozadi);
      const ted = new Set();
      const druz = s.druzina || [], nep = s.nepratele || [];
      // aktivní člen do přední řady
      const poradi = [...druz].sort((a, b) => (b.aktivni ? 1 : 0) - (a.aktivni ? 1 : 0));
      for (let i = 0; i < poradi.length; i++) {
        const d = poradi[i], k = "d:" + d.id, f = st.fig.get(k) || novaFigura(k, "d"), [x, m] = MISTA_D[Math.min(i, 3)];
        ted.add(k); f.cilX = x; f.m = m; f.jmeno = d.name; f.max = d.max || 1; if (!d.drzHp) f.hp = d.hp; f.aktivni = !!d.aktivni;
        f.vydrz = d.vydrz || null;                      // [teď, max] — pruh výdrže pod životy
        if (f.x === 0) { f.x = x - 260; f.vstup = 1; }
        await nastavObraz(f, d.obraz, 470);
      }
      for (let i = 0; i < nep.length; i++) {
        const n = nep[i], k = "n:" + i, f = st.fig.get(k) || novaFigura(k, "n"), [x, m] = MISTA_N[Math.min(i, 4)];
        ted.add(k); f.cilX = x; f.m = m * (n.boss ? 1.06 : 1); f.jmeno = n.name; f.max = n.max || n.hp || 1; if (!n.drzHp) f.hp = n.hp;
        f.vydrz = n.vydrz || null; f.zamer = n.zamer || ""; f.boss = !!n.boss;
        f.otocit = !!n.otocit;
        if (f.x === 0) { f.x = x + 260; f.vstup = 1; }
        await nastavObraz(f, n.obraz, n.vyska || 470);
      }
      for (const [k, f] of st.fig) if (!ted.has(k) && f.ziva) { f.ziva = false; f.umira = 0.001; }
      st.naTahu = druz.find((d) => d.aktivni) ? "d:" + druz.find((d) => d.aktivni).id : null;
      st.cil = nep.length ? "n:0" : null;
    }

    // ---------------------------------------------------------- akce (výpad, zásah, vykrytí, vedle)
    function cislo(x, y, text, barva, vel = 54) {
      const t = new PIXI.Text({ text, style: { fontFamily: "Georgia, serif", fontSize: vel, fontWeight: "900", fill: barva, stroke: { color: 0x1a0c06, width: 6 } } });
      t.anchor.set(0.5); t.resolution = 2; t.position.set(x, y); efekty.addChild(t); st.cisla.push({ t, y0: y, cas: 0 });
    }
    function jiskry(x, y, n, barva, sila = 1) {
      for (let i = 0; i < n; i++) {
        const s = new PIXI.Sprite(tZar); s.anchor.set(0.5); s.blendMode = "add"; s.tint = barva; s.scale.set(0.05 + rnd() * 0.07); s.position.set(x, y); efekty.addChild(s);
        const a = rnd() * Math.PI * 2, v = (0.2 + rnd() * 0.5) * sila; st.castice.push({ s, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.2, t: 0, zivot: 400 + rnd() * 350 });
      }
    }
    function sek(x, y, smer, barva) {                       // oblouk čepele
      const g = new PIXI.Graphics(); efekty.addChild(g);
      st.castice.push({ g, t: 0, zivot: 260, sek: { x, y, smer, barva } });
    }
    const cekej = (ms) => new Promise((r) => setTimeout(r, ms));
    function akce(a) {                                    // a = {kdo, komu, vysledek: "zasah"|"vedle"|"vykryto"|"uhyb", dmg, silny, smrt}
      st.fronta = st.fronta.then(() => provedAkci(a)).catch(() => {});
      return st.fronta;
    }
    async function provedAkci(a) {
      const u = st.fig.get(a.kdo), t = st.fig.get(a.komu);
      if (!u || !t) return;
      const smer = u.strana === "d" ? 1 : -1;
      u.napriah = 1; o.sfx && o.sfx(a.silny ? "mec" : "uhyb");
      await cekej(a.silny ? 380 : 220);
      u.napriah = 0; u.vypad = 1;
      await cekej(170);
      const hx = t.x - smer * (t.sirka || 200) * 0.15 * t.m, hy = ZEM - t.vyska * t.m * 0.55;
      if (a.vysledek === "zasah") {
        t.odraz = smer * (a.silny ? 1.4 : 1); t.blesk = 1; t.bleskBarva = 0xff3a2a;
        sek(hx, hy, smer, 0xffe6c0); jiskry(hx, hy, a.silny ? 22 : 14, 0xff6a3a, a.silny ? 1.4 : 1);
        st.otres = a.silny ? 9 : 5;
        cislo(t.x, ZEM - t.vyska * t.m - 30, "−" + a.dmg, 0xff5a3a, a.silny ? 70 : 56);
        o.sfx && o.sfx(a.silny ? "uder" : "zasah");
        if (navigator.vibrate && t.strana === "d") navigator.vibrate(60);
      } else if (a.vysledek === "vykryto") {
        t.odraz = smer * 0.4; t.blesk = 0.8; t.bleskBarva = 0x9fd0ff;
        jiskry(hx, hy, 18, 0xcfe6ff, 1.1); st.otres = 3;
        cislo(t.x, ZEM - t.vyska * t.m - 30, "vykryto", 0xbfe0ff, 38); o.sfx && o.sfx("odrazeno");
      } else {
        t.uskok = -smer; sek(hx, hy, smer, 0x8a8a8a);
        cislo(t.x, ZEM - t.vyska * t.m - 30, a.vysledek === "uhyb" ? "uhnul" : "vedle", 0xd8d0c0, 38); o.sfx && o.sfx("mimo");
      }
      if (typeof a.hp === "number") t.hp = a.hp;
      await cekej(260);
      u.vypad = 0;
      if (a.smrt) { t.ziva = false; t.umira = 0.001; o.sfx && o.sfx("uder"); }
      await cekej(380);
    }

    // ---------------------------------------------------------- smyčka
    app.ticker.add((tk) => {
      const dt = Math.min(50, tk.deltaMS); st.cas += dt;
      const w = app.screen.width, h = app.screen.height, nasirku = w / h > 1.15;
      // 1.0-3-59 (Pavel): na mobilu kamera blíž na dvojici, která se právě bije (kdo je na tahu × jeho cíl)
      const uzky = w < 600;
      const z = uzky ? Math.min(w / 980, h / 640) : Math.min(w / (nasirku ? 1380 : 1160), h / 720);
      let stred = 840;
      if (uzky) {
        const a = st.fig.get(st.naTahu) || [...st.fig.values()].find((f) => f.strana === "d"), b = st.fig.get(st.cil) || [...st.fig.values()].find((f) => f.strana === "n");
        if (a && b) stred = clamp((a.x + b.x) / 2, 380 / 1, 1300);
      }
      st.kamX = (st.kamX ?? stred) + (stred - (st.kamX ?? stred)) * Math.min(1, dt / 500);
      const ot = st.otres * (rnd() - 0.5); st.otres = Math.max(0, st.otres - dt * 0.03);
      svet.scale.set(z); svet.position.set(w / 2 - st.kamX * z + ot, h * (uzky ? 0.86 : 0.84) - ZEM * z + ot * 0.4);
      if (pozadi.texture && pozadi.texture.width > 1) {
        const k = Math.max(w / pozadi.texture.width, h / pozadi.texture.height) * 1.04;
        pozadi.scale.set(k); pozadi.position.set(w / 2 + ot * 0.3, h / 2 + ot * 0.2);
      }
      vineta.width = w; vineta.height = h;
      prizemi.clear();
      for (const p of prach) { p.f += dt / 1800; p.s.position.set(p.x + Math.sin(p.f) * 40, p.y + Math.cos(p.f * 1.3) * 20); p.s.alpha = 0.18 + 0.15 * Math.sin(p.f * 3); }
      for (const f of st.fig.values()) {
        f.faze += dt / 1000;
        if (f.vstup) { f.vstup = 0; }
        f.x += (f.cilX - f.x) * Math.min(1, dt / 350);
        // pohyb: výpad k soupeři, odraz po zásahu, úskok, nádech
        const smer = f.strana === "d" ? 1 : -1;
        f.vyp = (f.vyp || 0) + ((f.vypad ? 1 : 0) - (f.vyp || 0)) * Math.min(1, dt / (f.vypad ? 90 : 220));
        f.nap = (f.nap || 0) + ((f.napriah ? 1 : 0) - (f.nap || 0)) * Math.min(1, dt / 160);
        f.odraz *= Math.pow(0.0025, dt / 1000); f.uskok *= Math.pow(0.004, dt / 1000);
        f.blesk = Math.max(0, f.blesk - dt / 260);
        const dech = Math.sin(f.faze * 2.1) * 0.008;
        const dx = smer * (f.vyp * 230 * f.m - f.nap * 30) - f.odraz * smer * -40 + f.uskok * 60;
        const naklon = smer * (f.vyp * 0.16 - f.nap * 0.1) + (f.odraz ? -f.odraz * 0.05 : 0) + Math.sin(f.faze * 0.9) * 0.012;
        let alfa = 1, pad = 0;
        if (f.umira) { f.umira = Math.min(1, f.umira + dt / 900); pad = ease(f.umira); alfa = 1 - Math.max(0, f.umira - 0.5) * 2; }
        const zadni = f.m < 0.95 && !f.aktivni;
        f.c.position.set(f.x + dx, ZEM - (1 - f.m) * 150 + pad * 10);
        f.c.zIndex = Math.round(f.m * 100);
        const sx = Math.sign(f.telo.scale.x) || 1, k = f.vyska ? (f.telo.texture.height ? f.vyska / f.telo.texture.height : 1) : 1;
        f.telo.scale.set(sx * k * f.m * (1 + f.vyp * 0.05), k * f.m * (1 + dech + f.vyp * 0.05) * (1 - pad * 0.35));
        f.telo.skew.x = -naklon - pad * smer * 0.5; f.zar.scale.copyFrom(f.telo.scale); f.zar.skew.x = f.telo.skew.x;
        f.telo.tint = zadni ? 0xb8b0a4 : 0xffffff; f.telo.alpha = alfa;
        f.zar.tint = f.bleskBarva; f.zar.alpha = f.blesk * 0.85;
        f.stin.position.set(0, 0); f.stin.scale.set((f.sirka || 200) * f.m / 100, 0.35 * f.m); f.stin.alpha = 0.45 * alfa;
        // kruh pod nohama: kdo je na tahu (zlatý), cíl (rudý)
        f.kruh.clear();
        const naTahu = st.naTahu === f.klic, cil = st.cil === f.klic && st.naTahu;
        if ((naTahu || cil) && !f.umira) {
          const pul = 0.6 + 0.4 * Math.sin(st.cas / 260), rx = (f.sirka || 200) * f.m * 0.55;
          f.kruh.ellipse(0, 0, rx, rx * 0.22).stroke({ width: 4, color: naTahu ? 0xffd36a : 0xff5a3a, alpha: 0.85 * pul });
          f.kruh.ellipse(0, 0, rx * 1.12, rx * 0.25).stroke({ width: 2, color: naTahu ? 0xffd36a : 0xff5a3a, alpha: 0.35 * pul });
        }
        // štítek: jméno a životy
        f.hpZobr += (f.hp - f.hpZobr) * Math.min(1, dt / 400);
        const sw = 190 * Math.max(0.8, f.m), y = ZEM - (1 - f.m) * 150 + 46;
        f.stitek.position.set(f.x, y); f.stitek.alpha = alfa * (zadni ? 0.85 : 1);
        f.jm.text = f.jmeno || ""; f.jm.style.fontSize = f.m >= 0.95 ? 32 : 26; f.jm.position.set(0, 0);
        const q = clamp(f.hpZobr / f.max, 0, 1), qq = clamp(f.hp / f.max, 0, 1);
        f.bar.clear();
        f.bar.roundRect(-sw / 2, 6, sw, 16, 8).fill({ color: 0x1a0f08, alpha: 0.85 }).stroke({ width: 1.5, color: 0x8a6a3c });
        if (q > qq) f.bar.roundRect(-sw / 2 + 2, 8, (sw - 4) * q, 12, 6).fill({ color: 0xffe0a0 });
        f.bar.roundRect(-sw / 2 + 2, 8, (sw - 4) * qq, 12, 6).fill({ color: f.strana === "d" ? 0xc8402a : 0x9a2a1a });
        if (f.vydrz && f.vydrz[1]) {                    // výdrž (energie) — žluté tečky pod životy (Pavel: „jak naposledy“)
          const max = f.vydrz[1], n = Math.min(max, 12), plne = Math.round(clamp(f.vydrz[0] / max, 0, 1) * n);
          const r = 6.5, mez = Math.min(19, (sw - 2 * r) / Math.max(1, n - 1)), x0 = -(n - 1) * mez / 2;
          for (let i = 0; i < n; i++) {
            const x = x0 + i * mez, y = 33;
            if (i < plne) f.bar.circle(x, y, r).fill({ color: 0xf2c94c }).stroke({ width: 1.4, color: 0x6a4a10 });
            else f.bar.circle(x, y, r - 1).fill({ color: 0x1a0f08, alpha: 0.8 }).stroke({ width: 1.4, color: 0x8a6a3c, alpha: 0.9 });
          }
        }
        if (f.zamer && !f.umira) {                       // záměr nepřítele: malý štítek nad hlavou
          if (!f.zamerT) {                              // bublina se záměrem (co nepřítel chystá)
            f.zamerT = new PIXI.Container();
            const bg = new PIXI.Graphics(), t = new PIXI.Text({ text: "", style: { fontFamily: "Georgia, serif", fontSize: 28, fontStyle: "italic", fontWeight: "700", fill: 0xffd8b8 } });
            t.anchor.set(0.5); t.resolution = 2; f.zamerT.addChild(bg, t); f.zamerT.bg = bg; f.zamerT.t = t; stitky.addChild(f.zamerT);
          }
          if (f.zamerT.t.text !== f.zamer) {
            f.zamerT.t.text = f.zamer; const bw = f.zamerT.t.width + 36, bh = 48;
            f.zamerT.bg.clear().roundRect(-bw / 2, -bh / 2, bw, bh, 24).fill({ color: 0x2a0e08, alpha: 0.85 }).stroke({ width: 2, color: 0xc0502a })
              .poly([-12, bh / 2, 12, bh / 2, 0, bh / 2 + 14]).fill({ color: 0x2a0e08, alpha: 0.85 });
          }
          f.zamerT.visible = true;
          f.zamerT.position.set(f.x, ZEM - (1 - f.m) * 150 - f.vyska * f.m - 50 + Math.sin(st.cas / 300) * 4);
          f.zamerT.alpha = alfa;
        } else if (f.zamerT) f.zamerT.visible = false;
        if (f.umira >= 1 && alfa <= 0) { /* zůstane pryč */ }
      }
      // částice, sek, čísla
      st.castice = st.castice.filter((p) => {
        p.t += dt;
        if (p.sek) {
          const q = p.t / p.zivot, g = p.g, s = p.sek; g.clear();
          if (q < 1) {
            const a0 = s.smer > 0 ? -2.2 : -0.9, a1 = a0 + s.smer * 1.6 * ease(q);
            g.arc(s.x, s.y, 120, Math.min(a0, a1), Math.max(a0, a1)).stroke({ width: 10 * (1 - q), color: s.barva, alpha: 0.9 * (1 - q) });
            return true;
          }
          g.removeFromParent(); g.destroy(); return false;
        }
        p.vy += 0.0012 * dt; p.s.x += p.vx * dt; p.s.y += p.vy * dt; p.s.alpha = 1 - p.t / p.zivot;
        if (p.t >= p.zivot) { (p.s.removeFromParent(), p.s.destroy()); return false; } return true;
      });
      st.cisla = st.cisla.filter((c) => {
        c.cas += dt; const q = c.cas / 1100;
        c.t.y = c.y0 - ease(Math.min(1, q)) * 70; c.t.alpha = q < 0.7 ? 1 : 1 - (q - 0.7) / 0.3; c.t.scale.set(q < 0.12 ? 0.6 + q * 4 : 1);
        if (q >= 1) { (c.t.removeFromParent(), c.t.destroy()); return false; } return true;
      });
    });

    function znic() { const gl0 = app.renderer && app.renderer.gl; try { app.destroy(true, { children: true, texture: false }); } catch { /* pryč */ } try { const ext = gl0 && gl0.getExtension("WEBGL_lose_context"); if (ext) ext.loseContext(); } catch { /* 1.0-3-64: kontext vrátit prohlížeči hned */ } }
    return { nastav, akce, znic, nastavCil: (k) => { st.cil = k; } };
  }

  window.KSBoj = { vytvor };
})();
