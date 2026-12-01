// Královské stezky 1.0-3-57 — páčení zámku jako živá scéna (PixiJS).
// Pravidla, polohy kolíků i výsledek počítá dál server (op "mini" / raid_click); tady je jen kresba, fyzika a ovládání.
// Zámek je v řezu: kované tělo, mosazný válec s klíčovou dírkou, kolíky s pružinami, napínák a paklíč.
// Paklíčem se kolík zvedá (myš nahoru/dolů, na mobilu tah prstem), podržením „Otočit“ se napíná zámek a zkouší poloha.
(() => {
  "use strict";
  const W = 1000, H = 560, SHEAR = 300, KW0 = 332, KW1 = 382, BORE_TOP = 96, STACK = 150, REST_BOT = 378;
  const KROK_ZVEDU = 5.2, PRAV_Y1 = 236, PRAV_KROK = 14;
  const BARVA = { hot: 0xff7a2a, warm: 0xe8b84a, cold: 0x6aa7d8 };
  const rnd = (() => { let s = 1403; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ------------------------------------------------------------------ textury (Canvas 2D, jednou)
  function platno(w, h, S) {
    const c = document.createElement("canvas");
    c.width = Math.ceil(w * S); c.height = Math.ceil(h * S);
    const x = c.getContext("2d"); x.scale(S, S);
    return [c, x];
  }
  function zrnit(x, c, sila) {
    const d = x.getImageData(0, 0, c.width, c.height), p = d.data;
    for (let i = 0; i < p.length; i += 4) { if (!p[i + 3]) continue; const n = (rnd() - 0.5) * sila; p[i] += n; p[i + 1] += n; p[i + 2] += n; }
    x.putImageData(d, 0, 0);
  }
  function rr(x, a, b, w, h, r) { x.beginPath(); x.roundRect(a, b, w, h, r); }
  function skvrny(x, a, b, w, h, n, barva, rMin, rMax) {
    for (let i = 0; i < n; i++) {
      const cx = a + rnd() * w, cy = b + rnd() * h, r = rMin + rnd() * (rMax - rMin);
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, barva); g.addColorStop(1, "rgba(0,0,0,0)");
      x.fillStyle = g; x.fillRect(cx - r, cy - r, 2 * r, 2 * r);
    }
  }
  function nyt(x, cx, cy, r) {
    x.save(); x.shadowColor = "rgba(0,0,0,.7)"; x.shadowBlur = 4; x.shadowOffsetY = 2;
    const g = x.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.1, cx, cy, r);
    g.addColorStop(0, "#c9ccd0"); g.addColorStop(0.45, "#6c7077"); g.addColorStop(1, "#1d1f23");
    x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); x.restore();
  }

  function texTelo(piny, S) {
    const [c, x] = platno(W, H, S);
    // stín pod zámkem
    x.save(); x.shadowColor = "rgba(0,0,0,.75)"; x.shadowBlur = 50; x.shadowOffsetY = 22;
    rr(x, 140, 40, 820, 480, 26); x.fillStyle = "#2a2c30"; x.fill(); x.restore();
    // kovaný rám
    x.save(); rr(x, 140, 40, 820, 480, 26); x.clip();
    let g = x.createLinearGradient(0, 40, 0, 520); g.addColorStop(0, "#4d5056"); g.addColorStop(0.5, "#34373c"); g.addColorStop(1, "#1d1f23");
    x.fillStyle = g; x.fillRect(140, 40, 820, 480);
    for (let i = 0; i < 260; i++) {                         // důlky od kladiva
      const cx = 140 + rnd() * 820, cy = 40 + rnd() * 480, r = 6 + rnd() * 16, gg = x.createRadialGradient(cx - r * 0.3, cy - r * 0.3, 0, cx, cy, r);
      gg.addColorStop(0, "rgba(255,255,255,.07)"); gg.addColorStop(0.6, "rgba(0,0,0,.08)"); gg.addColorStop(1, "rgba(0,0,0,0)");
      x.fillStyle = gg; x.fillRect(cx - r, cy - r, 2 * r, 2 * r);
    }
    skvrny(x, 140, 40, 820, 480, 46, "rgba(122,62,22,.30)", 10, 46);      // rez
    skvrny(x, 140, 40, 820, 480, 18, "rgba(150,82,30,.22)", 4, 12);
    x.restore();
    // řez — světlejší ocel s jemným šrafováním
    x.save(); rr(x, 172, 70, 758, 420, 12); x.clip();
    g = x.createLinearGradient(172, 70, 930, 490); g.addColorStop(0, "#80868e"); g.addColorStop(0.5, "#6a7078"); g.addColorStop(1, "#4f545b");
    x.fillStyle = g; x.fillRect(172, 70, 758, 420);
    x.strokeStyle = "rgba(20,24,30,.09)"; x.lineWidth = 1;
    for (let k = -500; k < 1000; k += 7) { x.beginPath(); x.moveTo(172 + k, 70); x.lineTo(172 + k + 420, 490); x.stroke(); }
    x.strokeStyle = "rgba(255,255,255,.06)";
    for (let i = 0; i < 40; i++) { const a = 172 + rnd() * 758, b = 70 + rnd() * 420; x.beginPath(); x.moveTo(a, b); x.lineTo(a + 20 + rnd() * 60, b + (rnd() - 0.5) * 8); x.stroke(); }
    x.restore();
    // hrana řezu (zkosení)
    rr(x, 172, 70, 758, 420, 12); x.lineWidth = 4; x.strokeStyle = "#121315"; x.stroke();
    rr(x, 174, 72, 754, 416, 11); x.lineWidth = 1.2; x.strokeStyle = "rgba(220,226,232,.35)"; x.stroke();
    rr(x, 141, 41, 818, 478, 25); x.lineWidth = 2; x.strokeStyle = "rgba(210,214,220,.22)"; x.stroke();
    // nýty
    for (let a = 220; a <= 900; a += 85) { nyt(x, a, 55, 7); nyt(x, a, 505, 7); }
    for (let b = 130; b <= 450; b += 80) { nyt(x, 945, b, 7); }
    nyt(x, 156, 70, 8); nyt(x, 156, 490, 8);
    // drážka závory (spodní část)
    rr(x, 600, 428, 330, 52, 6); x.fillStyle = "#0e0f11"; x.fill();
    g = x.createLinearGradient(0, 428, 0, 480); g.addColorStop(0, "rgba(0,0,0,.7)"); g.addColorStop(1, "rgba(255,255,255,.05)");
    x.fillStyle = g; x.fill();
    // otvor pro válec
    rr(x, 170, 294, 736, 114, 10); x.fillStyle = "#0b0c0e"; x.fill();
    // vývrty v těle
    for (const px of piny) {
      g = x.createLinearGradient(px - 19, 0, px + 19, 0);
      g.addColorStop(0, "#050506"); g.addColorStop(0.5, "#1b1d21"); g.addColorStop(1, "#050506");
      x.fillStyle = g; x.fillRect(px - 19, BORE_TOP, 38, SHEAR - BORE_TOP);
      x.fillStyle = "rgba(255,255,255,.18)"; x.fillRect(px - 20, BORE_TOP, 1.2, SHEAR - BORE_TOP); x.fillRect(px + 19, BORE_TOP, 1.2, SHEAR - BORE_TOP);
      x.fillStyle = "#050506"; x.fillRect(px - 19, BORE_TOP - 4, 38, 6);
      // vyrytá stupnice 1–9 vedle vývrtu
      x.strokeStyle = "rgba(10,12,16,.55)"; x.lineWidth = 2;
      for (let k = 1; k <= 9; k++) { const y = PRAV_Y1 - (k - 1) * PRAV_KROK; x.beginPath(); x.moveTo(px - 44, y); x.lineTo(px - (k % 2 ? 32 : 36), y); x.stroke(); }
    }
    zrnit(x, c, 16);
    return c;
  }

  function texValec(piny, S) {
    const [c, x] = platno(W, H, S);
    let g = x.createLinearGradient(0, 300, 0, 402);
    g.addColorStop(0, "#f0d58c"); g.addColorStop(0.18, "#c9a253"); g.addColorStop(0.65, "#8f6b2c"); g.addColorStop(1, "#4b3412");
    rr(x, 172, 300, 726, 102, [0, 30, 30, 0]); x.fillStyle = g; x.fill();
    x.save(); rr(x, 172, 300, 726, 102, [0, 30, 30, 0]); x.clip();
    x.strokeStyle = "rgba(255,240,200,.09)"; x.lineWidth = 1;                 // broušení
    for (let y = 302; y < 402; y += 2.3) { x.beginPath(); x.moveTo(172, y + rnd()); x.lineTo(898, y + rnd()); x.stroke(); }
    skvrny(x, 172, 300, 726, 102, 22, "rgba(70,110,80,.16)", 6, 20);       // měděnka
    skvrny(x, 172, 300, 726, 102, 30, "rgba(60,36,10,.22)", 4, 14);
    x.restore();
    // klíčová dírka s rozrážkami
    x.beginPath(); x.moveTo(140, KW0); x.lineTo(870, KW0);
    for (let a = 860; a > 220; a -= 95) { x.lineTo(a, KW0); x.lineTo(a - 8, KW0 + 7); x.lineTo(a - 26, KW0 + 7); x.lineTo(a - 34, KW0); }
    x.lineTo(140, KW0); x.closePath();
    x.rect(140, KW0, 740, KW1 - KW0);
    g = x.createLinearGradient(0, KW0, 0, KW1); g.addColorStop(0, "#030303"); g.addColorStop(0.7, "#141517"); g.addColorStop(1, "#24262a");
    x.fillStyle = g; x.fillRect(140, KW0, 740, KW1 - KW0);
    x.fillStyle = "rgba(255,230,170,.35)"; x.fillRect(172, KW1, 700, 1.5);
    // vývrty ve válci
    for (const px of piny) {
      g = x.createLinearGradient(px - 19, 0, px + 19, 0);
      g.addColorStop(0, "#0a0806"); g.addColorStop(0.5, "#2a1f10"); g.addColorStop(1, "#0a0806");
      x.fillStyle = g; x.fillRect(px - 19, SHEAR, 38, KW0 - SHEAR);
    }
    // čelo válce vlevo (u lícní desky)
    rr(x, 140, 296, 34, 112, 4); g = x.createLinearGradient(140, 0, 174, 0); g.addColorStop(0, "#3a3d42"); g.addColorStop(1, "#16171a");
    x.fillStyle = g; x.fill(); x.fillStyle = "#020202"; x.fillRect(140, KW0, 34, KW1 - KW0);
    zrnit(x, c, 12);
    return c;
  }

  function texKolik(druh, S) {          // druh: "stack" | "ridici" | "spodni"
    const delka = druh === "stack" ? STACK : druh === "ridici" ? 78 : 64, w = 28;
    const [c, x] = platno(w + 4, delka + 4, S);
    const valec = (y0, y1, mosaz) => {
      const g = x.createLinearGradient(2, 0, w + 2, 0);
      if (mosaz) { g.addColorStop(0, "#5a3f14"); g.addColorStop(0.42, "#f2d68e"); g.addColorStop(0.6, "#c39a4c"); g.addColorStop(1, "#3c2a0d"); }
      else { g.addColorStop(0, "#26282c"); g.addColorStop(0.4, "#b3b8bf"); g.addColorStop(0.6, "#7a8088"); g.addColorStop(1, "#1d1f22"); }
      x.fillStyle = g; x.fillRect(2, y0, w, y1 - y0);
    };
    if (druh === "stack") {
      valec(2, delka - 16, false);
      x.beginPath(); x.moveTo(2, delka - 16); x.lineTo(w + 2, delka - 16); x.lineTo(w / 2 + 6, delka + 1); x.lineTo(w / 2 - 2, delka + 1); x.closePath();
      const g = x.createLinearGradient(2, 0, w + 2, 0); g.addColorStop(0, "#5a3f14"); g.addColorStop(0.45, "#f2d68e"); g.addColorStop(1, "#3c2a0d");
      x.fillStyle = g; x.fill();
      x.fillStyle = "rgba(0,0,0,.35)"; x.fillRect(2, delka - 17, w, 1.5);
    } else if (druh === "ridici") {
      valec(2, delka + 2, false);
    } else {
      valec(2, delka - 14, true);
      x.beginPath(); x.moveTo(2, delka - 14); x.lineTo(w + 2, delka - 14); x.lineTo(w / 2 + 6, delka + 1); x.lineTo(w / 2 - 2, delka + 1); x.closePath();
      x.fillStyle = "#a88236"; x.fill();
    }
    x.fillStyle = "rgba(255,255,255,.4)"; x.fillRect(2, 2, w, 1.4);
    zrnit(x, c, 10);
    return c;
  }

  function texZavora(S) {
    const [c, x] = platno(330, 46, S);
    const g = x.createLinearGradient(0, 0, 0, 46); g.addColorStop(0, "#9aa0a8"); g.addColorStop(0.3, "#5d6269"); g.addColorStop(1, "#1f2125");
    rr(x, 0, 0, 330, 46, 5); x.fillStyle = g; x.fill();
    skvrny(x, 0, 0, 330, 46, 10, "rgba(122,62,22,.35)", 4, 14);
    x.fillStyle = "rgba(255,255,255,.3)"; x.fillRect(2, 2, 326, 1.5);
    zrnit(x, c, 14);
    return c;
  }

  function texRukojet(S) {
    const [c, x] = platno(170, 44, S);
    let g = x.createLinearGradient(0, 0, 0, 44); g.addColorStop(0, "#8a5a30"); g.addColorStop(0.45, "#5c3818"); g.addColorStop(1, "#2a170a");
    rr(x, 0, 4, 170, 36, 14); x.fillStyle = g; x.fill();
    x.strokeStyle = "rgba(20,10,4,.45)"; x.lineWidth = 1;
    for (let i = 0; i < 9; i++) { const y = 9 + i * 3.3 + rnd() * 2; x.beginPath(); x.moveTo(6, y); x.bezierCurveTo(50, y + rnd() * 4 - 2, 110, y + rnd() * 4 - 2, 166, y); x.stroke(); }
    for (let k = 104; k < 168; k += 7) {                               // kožená omotávka
      g = x.createLinearGradient(k, 0, k + 7, 0); g.addColorStop(0, "#3a2414"); g.addColorStop(0.5, "#6e4a2a"); g.addColorStop(1, "#24160b");
      x.fillStyle = g; x.beginPath(); x.moveTo(k, 3); x.lineTo(k + 7, 3); x.lineTo(k + 4, 41); x.lineTo(k - 3, 41); x.closePath(); x.fill();
    }
    nyt(x, 14, 22, 5);
    zrnit(x, c, 12);
    return c;
  }

  function texZar(S) {
    const [c, x] = platno(128, 128, S);
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.25, "rgba(255,255,255,.55)"); g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    return c;
  }

  // ------------------------------------------------------------------ scéna
  async function vytvor(host, o) {
    const PIXI = window.PIXI;
    const app = new PIXI.Application();
    await app.init({ resizeTo: host, backgroundAlpha: 0, antialias: true, resolution: Math.min(2, window.devicePixelRatio || 1), autoDensity: true, preference: "webgl" });
    host.appendChild(app.canvas);
    app.canvas.classList.add("zk-platno");
    const S = Math.min(2, (window.devicePixelRatio || 1) * (host.clientWidth < 700 ? 1.1 : 1));
    const T = (cnv) => PIXI.Texture.from(cnv);
    const tZar = T(texZar(1)), tStack = T(texKolik("stack", 2)), tRid = T(texKolik("ridici", 2)), tSpod = T(texKolik("spodni", 2));

    const kamera = new PIXI.Container(); app.stage.addChild(kamera);
    const svetlo = new PIXI.Sprite(tZar); svetlo.anchor.set(0.5); svetlo.blendMode = "add"; svetlo.tint = 0xffb366; svetlo.alpha = 0.16;
    const vrstvy = {};
    for (const k of ["telo", "zavora", "valec", "koliky", "zare", "pravitko", "napinak", "paklic", "jiskry"]) { vrstvy[k] = new PIXI.Container(); kamera.addChild(vrstvy[k]); }
    app.stage.addChild(svetlo);
    const prach = Array.from({ length: 26 }, () => {
      const s = new PIXI.Sprite(tZar); s.anchor.set(0.5); s.blendMode = "add"; s.tint = 0xffe2b0;
      s.scale.set(0.03 + rnd() * 0.05); s.alpha = 0.15 + rnd() * 0.25; app.stage.addChild(s);
      return { s, x: rnd(), y: rnd(), vx: (rnd() - 0.5) * 0.006, vy: -0.004 - rnd() * 0.006, f: rnd() * 6 };
    });

    const zavora = new PIXI.Sprite(T(texZavora(S))); zavora.position.set(612, 431); vrstvy.zavora.addChild(zavora);
    const napinak = new PIXI.Graphics();
    napinak.roundRect(-8, -6, 64, 12, 3).fill({ color: 0x4a4e55 }).stroke({ width: 1.2, color: 0xb9bec5, alpha: 0.6 });
    napinak.roundRect(-10, -6, 14, 128, 4).fill({ color: 0x3b3f45 }).stroke({ width: 1.2, color: 0xb9bec5, alpha: 0.5 });
    napinak.rect(-6, 100, 6, 18).fill({ color: 0x8a5a30 });
    napinak.position.set(152, KW1 - 8); vrstvy.napinak.addChild(napinak);
    const pakObal = new PIXI.Container(), pakDrik = new PIXI.Graphics(), rukojet = new PIXI.Sprite(T(texRukojet(S)));
    rukojet.anchor.set(1, 0.5); rukojet.position.set(-150, 0);
    pakObal.addChild(rukojet, pakDrik); pakObal.position.set(150, KW1 - 2); vrstvy.paklic.addChild(pakObal);
    const pravitko = new PIXI.Graphics(); vrstvy.pravitko.addChild(pravitko);
    const cisla = [];
    for (let k = 1; k <= 9; k++) {
      const t = new PIXI.Text({ text: String(k), style: { fontFamily: "Georgia, serif", fontSize: 15, fill: 0xf3e2b8, fontWeight: "700", dropShadow: { color: 0x000000, blur: 2, distance: 1, alpha: 0.9 } } });
      t.anchor.set(1, 0.5); t.resolution = 2; vrstvy.pravitko.addChild(t); cisla.push(t);
    }

    const st = {
      Z: null, piny: [], px: [], h: 5, hCil: 5, ten: 0, drzi: false, odeslano: false, ceka: 0, bend: 0, bendV: 0, otres: 0,
      vylet: 0, vyletCil: 0, kameraX: 500, otevreni: 0, otvira: false, tahY: null, zlomky: [], jiskry: [], zare: [], cas: 0, posledniN: 0,
    };

    function postavZamek(Z) {
      vrstvy.telo.removeChildren(); vrstvy.valec.removeChildren(); vrstvy.koliky.removeChildren();
      const n = Z.pins, x0 = n <= 3 ? 420 : 340, x1 = 820;
      st.px = Array.from({ length: n }, (_, i) => n === 1 ? 620 : Math.round(x0 + i * (x1 - x0) / (n - 1)));
      vrstvy.telo.addChild(new PIXI.Sprite(T(texTelo(st.px, S))));
      vrstvy.telo.children[0].scale.set(1 / S);
      const v = new PIXI.Sprite(T(texValec(st.px, S))); v.scale.set(1 / S); vrstvy.valec.addChild(v);
      st.piny = st.px.map((x) => {
        const pruzina = new PIXI.Graphics(), stack = new PIXI.Sprite(tStack), rid = new PIXI.Sprite(tRid), spod = new PIXI.Sprite(tSpod);
        for (const s of [stack, rid, spod]) { s.scale.set(0.5); s.anchor.set(0.5, 0); }
        vrstvy.koliky.addChild(pruzina, stack, rid, spod);
        const zar = new PIXI.Sprite(tZar); zar.anchor.set(0.5); zar.blendMode = "add"; zar.alpha = 0; zar.scale.set(0.9, 1.6); zar.position.set(x, SHEAR);
        vrstvy.zare.addChild(zar);
        return { x, pruzina, stack, rid, spod, zar, zdvih: 0, zdvihV: 0, sedi: false, sedT: 0, pad: 0 };
      });
      st.piny.forEach((p, k) => { if (k < Z.done.length) { p.sedi = true; p.sedT = 1; } });
      st.kameraX = st.px[Math.min(Z.done.length, n - 1)];
      st.tipX = st.kameraX;
    }

    const tried = () => Object.fromEntries((st.Z.tries || []).map((t) => [t.g, t.f]));
    const filtr = () => (st.Z.tries || []).length || st.Z.hint;
    const smi = (n) => n >= 1 && n <= 9 && !tried()[n] && (!filtr() || st.Z.cands.includes(n));
    function vybrane() {
      let best = null, d = 99;
      for (let n = 1; n <= 9; n++) if (smi(n) && Math.abs(n - st.h) < d) { d = Math.abs(n - st.h); best = n; }
      return best;
    }

    function kresliPravitko() {
      const Z = st.Z, i = Z.done.length, hotovo = i >= Z.pins;
      pravitko.clear(); cisla.forEach((t) => (t.visible = !hotovo));
      if (hotovo) return;
      const px = st.piny[i].x, tr = tried(), sel = vybrane();
      pravitko.roundRect(px - 48, PRAV_Y1 - 8 * PRAV_KROK - 12, 18, 8 * PRAV_KROK + 24, 4).fill({ color: 0x8f6b2c, alpha: 0.85 }).stroke({ width: 1, color: 0x2a1c08 });
      if (Z.hint) {
        const ya = PRAV_Y1 - (Z.hint[1] - 1) * PRAV_KROK - 6, yb = PRAV_Y1 - (Z.hint[0] - 1) * PRAV_KROK + 6;
        pravitko.roundRect(px - 52, ya, 26, yb - ya, 5).fill({ color: 0xffd36a, alpha: 0.22 }).stroke({ width: 1.5, color: 0xffd36a, alpha: 0.7 });
      }
      for (let k = 1; k <= 9; k++) {
        const y = PRAV_Y1 - (k - 1) * PRAV_KROK, f = tr[k], ok = smi(k);
        pravitko.moveTo(px - 46, y).lineTo(px - 32, y).stroke({ width: k === sel ? 3 : 1.6, color: k === sel ? 0xfff1c4 : ok ? 0x2a1c08 : 0x1a1a1a, alpha: ok || f ? 1 : 0.35 });
        if (f) pravitko.circle(px - 25, y, 4.5).fill({ color: BARVA[f] }).stroke({ width: 1, color: 0x000000, alpha: 0.6 });
        cisla[k - 1].position.set(px - 54, y); cisla[k - 1].alpha = ok ? (k === sel ? 1 : 0.75) : f ? 0.5 : 0.22;
        cisla[k - 1].style.fill = k === sel ? 0xfff6d8 : f ? BARVA[f] : 0xe9d6a6;
      }
      const yp = PRAV_Y1 - (st.h - 1) * PRAV_KROK;                        // ukazatel (plynulý)
      pravitko.poly([px - 31, yp, px - 22, yp - 5, px - 22, yp + 5]).fill({ color: 0xfff1c4 }).stroke({ width: 1, color: 0x000000, alpha: 0.5 });
    }

    function pruzina(g, x, yTop, yBot) {
      g.clear();
      const n = 8, sir = 11, d = (yBot - yTop) / n;
      for (let i = 0; i < n; i++) {                                         // zadní půlzávity tmavě, přední světle
        const a = yTop + i * d;
        g.moveTo(x + sir, a).lineTo(x - sir, a + d / 2).stroke({ width: 2.2, color: 0x41454b });
      }
      for (let i = 0; i < n; i++) {
        const a = yTop + i * d;
        g.moveTo(x - sir, a + d / 2).lineTo(x + sir, a + d).stroke({ width: 2.6, color: 0xcfd3d8 });
      }
    }

    function kresliPaklic(tipX, tipY) {
      const fx = 150, fy = KW1 - 2, dx = tipX - fx, dy = tipY - fy, d = Math.hypot(dx, dy);
      pakObal.rotation = Math.atan2(dy, dx);
      pakObal.x = fx - st.vylet * 420; pakObal.alpha = 1 - st.vylet * 0.7;
      const b = st.bend * 14;
      pakDrik.clear();
      pakDrik.moveTo(-152, 0).quadraticCurveTo(d * 0.45, b, d - 8, 0).stroke({ width: 6, color: 0x2b2e33, cap: "round" });
      pakDrik.moveTo(-152, -1).quadraticCurveTo(d * 0.45, b - 1, d - 8, -1).stroke({ width: 2, color: 0xd7dce2, alpha: 0.8, cap: "round" });
      if (!st.zlomeny) pakDrik.moveTo(d - 10, 0).quadraticCurveTo(d - 2, 0, d, -9).stroke({ width: 5, color: 0x9aa0a8, cap: "round" });
    }

    function jiskry(x, y, n, barva) {
      for (let i = 0; i < n; i++) {
        const s = new PIXI.Sprite(tZar); s.anchor.set(0.5); s.blendMode = "add"; s.tint = barva; s.scale.set(0.05 + rnd() * 0.06);
        s.position.set(x, y); vrstvy.jiskry.addChild(s);
        const a = -Math.PI / 2 + (rnd() - 0.5) * 2.4, v = 0.18 + rnd() * 0.35;
        st.jiskry.push({ s, vx: Math.cos(a) * v, vy: Math.sin(a) * v, zivot: 450 + rnd() * 400, t: 0 });
      }
    }
    function zablesk(x, y, barva, vel) {
      const s = new PIXI.Sprite(tZar); s.anchor.set(0.5); s.blendMode = "add"; s.tint = barva; s.position.set(x, y); s.scale.set(vel);
      vrstvy.jiskry.addChild(s); st.zare.push({ s, t: 0, zivot: 520, vel });
    }

    function rozmer() {
      const w = app.screen.width, h = app.screen.height, nasirku = w / h > 1.25;
      const VW = nasirku ? 1120 : 430, VH = nasirku ? 570 : 500;
      const sc = Math.min(w / VW, h / VH);
      return { w, h, sc, nasirku };
    }

    // ------------------------------------------------------------- smyčka
    app.ticker.add((tk) => {
      if (!st.Z) return;
      const dt = Math.min(50, tk.deltaMS), Z = st.Z, i = Math.min(Z.done.length, Z.pins - 1);
      st.cas += dt;
      const r = rozmer();
      const cil = r.nasirku ? 480 : clamp(st.piny[i].x - 40, 300, 700);
      st.kameraX += (cil - st.kameraX) * Math.min(1, dt / 260);
      const ot = st.otres * (rnd() - 0.5) * 2;
      st.otres = Math.max(0, st.otres - dt * 0.03);
      kamera.scale.set(r.sc);
      kamera.position.set(r.w / 2 - st.kameraX * r.sc + ot, r.h / 2 - (r.nasirku ? 280 : 300) * r.sc + ot * 0.6);
      svetlo.position.set(r.w * 0.2, r.h * 0.12); svetlo.scale.set(Math.max(r.w, r.h) / 70);
      svetlo.alpha = 0.13 + 0.035 * Math.sin(st.cas / 170) + 0.025 * Math.sin(st.cas / 67 + 1.3);
      for (const p of prach) {
        p.x += p.vx * dt / 16; p.y += p.vy * dt / 16; p.f += dt / 900;
        if (p.y < -0.05) { p.y = 1.05; p.x = rnd(); }
        p.s.position.set((p.x + Math.sin(p.f) * 0.02) * r.w, p.y * r.h);
      }
      // napětí a otočení napínákem
      if (st.drzi && !st.odeslano && !st.otvira) {
        st.ten = Math.min(1, st.ten + dt / 420);
        if (st.ten >= 1) { st.odeslano = true; st.ceka = performance.now(); const n = vybrane(); if (n) o.zkus(n); else pust(); }
      } else if (!st.odeslano && !st.otvira) st.ten = Math.max(0, st.ten - dt / 160);
      const zaklad = Z.done.length / Z.pins;
      const chveni = st.odeslano ? Math.sin(st.cas / 18) * 0.6 : 0;
      napinak.rotation = -((zaklad * 9 + st.ten * 7 + st.otevreni * 60 + chveni) * Math.PI / 180);
      vrstvy.valec.y = (zaklad * 1.5 + st.ten * 1.2 + st.otevreni * 3);
      zavora.x = 612 - st.otevreni * 150;
      // fyzika v pevných krocích po 16 ms (stabilní i při trhaném snímkování)
      for (let zbyva = dt; zbyva > 0; zbyva -= 16) {
        const h = Math.min(16, zbyva), q = h / 16;
        st.bendV += (-0.11 * st.bend - 0.09 * st.bendV) * q; st.bend += st.bendV * q;     // paklíč: pružné prohnutí
        st.h += (st.hCil - st.h) * (1 - Math.exp(-h / 60));
        st.piny.forEach((p, k) => {
          const aktivni = k === Z.done.length && !st.otvira;
          p.pad = Math.max(0, p.pad - h);
          const cilZ = p.sedi ? 0 : aktivni && !p.pad && st.vylet < 0.3 ? st.h * KROK_ZVEDU + st.ten * 2 : 0;
          p.zdvihV += ((cilZ - p.zdvih) * 0.18 - p.zdvihV * 0.32) * q;                      // kolík dopadne s malým odskokem
          p.zdvih += p.zdvihV * q;
        });
      }
      st.vylet += (st.vyletCil - st.vylet) * Math.min(1, dt / 180);
      st.piny.forEach((p) => {
        if (p.sedi) {
          p.sedT = Math.min(1, p.sedT + dt / 220);
          const skok = Math.sin(p.sedT * Math.PI) * 10;
          p.stack.visible = false; p.rid.visible = p.spod.visible = true;
          p.rid.position.set(p.x, SHEAR - 3 - 78 - skok); p.spod.position.set(p.x, REST_BOT - 64 + 2 * (1 - p.sedT));
          pruzina(p.pruzina, p.x, BORE_TOP, p.rid.y);
        } else {
          p.stack.visible = true; p.rid.visible = p.spod.visible = false;
          p.stack.position.set(p.x, REST_BOT - STACK - p.zdvih);
          pruzina(p.pruzina, p.x, BORE_TOP, p.stack.y);
        }
        p.zar.alpha = Math.max(0, p.zar.alpha - dt / 1400);
      });
      const pi = st.piny[Math.min(Z.done.length, Z.pins - 1)];
      st.tipX = (st.tipX ?? pi.x) + (pi.x - (st.tipX ?? pi.x)) * Math.min(1, dt / 220);
      kresliPaklic(st.tipX, REST_BOT - 2 - pi.zdvih);
      kresliPravitko();
      // částice
      st.jiskry = st.jiskry.filter((j) => {
        j.t += dt; j.vy += 0.0012 * dt; j.s.x += j.vx * dt; j.s.y += j.vy * dt; j.s.alpha = 1 - j.t / j.zivot;
        if (j.t >= j.zivot) { (j.s.removeFromParent(), j.s.destroy()); return false; } return true;
      });
      st.zare = st.zare.filter((z) => {
        z.t += dt; const q = z.t / z.zivot; z.s.alpha = (1 - q) * 0.9; z.s.scale.set(z.vel * (0.6 + q * 0.8));
        if (q >= 1) { (z.s.removeFromParent(), z.s.destroy()); return false; } return true;
      });
      st.zlomky = st.zlomky.filter((z) => {
        z.t += dt; z.vy += 0.0016 * dt; z.g.x += z.vx * dt; z.g.y += z.vy * dt; z.g.rotation += z.vr * dt; z.g.alpha = Math.max(0, 1 - z.t / 1300);
        if (z.t > 1300) { (z.g.removeFromParent(), z.g.destroy()); return false; } return true;
      });
      // server neodpověděl — povolit napětí
      if (st.odeslano && performance.now() - st.ceka > 8000) pust(true);
    });

    function pust(vynut) {
      st.drzi = false;
      if (vynut) { st.odeslano = false; }
    }

    // ------------------------------------------------------------- ovládání
    const cv = app.canvas;
    cv.style.touchAction = "none";
    cv.addEventListener("pointermove", (e) => {
      if (!st.Z) return;
      const b = cv.getBoundingClientRect();
      if (e.pointerType === "mouse") {
        const q = clamp(1 - (e.clientY - b.top - b.height * 0.18) / (b.height * 0.64), 0, 1);
        nastavH(1 + q * 8);
      } else if (st.tahY != null) {
        nastavH(st.hCil - (e.clientY - st.tahY) / 20); st.tahY = e.clientY;
      }
    });
    cv.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse") { if (e.button === 0) napni(); }
      else { st.tahY = e.clientY; cv.setPointerCapture(e.pointerId); }
    });
    const konecTahu = (e) => { if (e.pointerType === "mouse") povol(); else st.tahY = null; };
    cv.addEventListener("pointerup", konecTahu);
    cv.addEventListener("pointercancel", konecTahu);
    cv.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") povol(); });

    function nastavH(h) {
      if (st.odeslano || st.otvira) return;
      const pred = vybrane();
      st.hCil = clamp(h, 1, 9); st.h = st.h;
      const po = vybrane();
      if (po !== pred && po) { if (navigator.vibrate) navigator.vibrate(6); o.sfx && o.sfx("zamek-tik"); o.posun && o.posun(po); }
    }
    function napni() { if (!st.Z || st.odeslano || st.otvira || st.vylet > 0.3) return; if (!vybrane()) { o.nelze && o.nelze(); return; } st.drzi = true; o.sfx && o.sfx("zamek-napeti"); }
    function povol() { if (!st.odeslano) st.drzi = false; }

    // ------------------------------------------------------------- stav ze serveru
    function update(Z) {
      const P = st.Z;
      const novy = !P || P.pins !== Z.pins || Z.done.length < P.done.length || P.src !== Z.src;
      st.Z = Z;
      if (novy) { postavZamek(Z); st.hCil = st.h = 5; st.odeslano = st.drzi = false; st.ten = 0; return; }
      const zapadl = Z.done.length > P.done.length;
      const zlomil = Z.picks < P.picks || (Z.broke && !P.broke);
      const minul = (Z.tries || []).length > (P.tries || []).length;
      const zmena = zapadl || zlomil || minul;
      if (!zmena && !st.odeslano) return;
      st.odeslano = false; st.drzi = false;
      if (zapadl) {
        const p = st.piny[P.done.length];
        p.sedi = true; p.sedT = 0;
        zablesk(p.x, SHEAR, 0xffd27a, 1.5); jiskry(p.x, SHEAR, 18, 0xffc060);
        st.otres = 5; st.ten = 0.4; st.hCil = 5;
        if (navigator.vibrate) navigator.vibrate(45);
        o.sfx && o.sfx("zamek-cvak");
      } else if (minul) {
        const f = Z.tries[Z.tries.length - 1].f, p = st.piny[Z.done.length];
        p.zar.tint = BARVA[f]; p.zar.alpha = 1; p.pad = 380;
        st.bendV = 0.5 + (f === "cold" ? 0.35 : 0); st.otres = 3.5; st.ten = 0;
        const n = vybrane(); if (n) st.hCil = n;
        if (navigator.vibrate) navigator.vibrate([28, 40, 28]);
        if (!zlomil) o.sfx && o.sfx("zamek-skrip");
      }
      if (zlomil) {
        st.zlomeny = true; st.ten = 0; st.otres = 6;
        const g = new PIXI.Graphics();
        g.moveTo(0, 0).lineTo(34, 0).quadraticCurveTo(42, 0, 44, -9).stroke({ width: 5, color: 0x9aa0a8, cap: "round" });
        const pi = st.piny[Math.min(Z.done.length, Z.pins - 1)];
        g.position.set(pi.x - 40, REST_BOT - 4); vrstvy.jiskry.addChild(g);
        st.zlomky.push({ g, vx: 0.05, vy: -0.25, vr: 0.008, t: 0 });
        jiskry(pi.x - 40, REST_BOT - 4, 10, 0xdfe6ee);
        st.vyletCil = 1;
        setTimeout(() => { st.zlomeny = false; if (Z.picks > 0) st.vyletCil = 0; }, 900);
        if (navigator.vibrate) navigator.vibrate([60, 30, 90]);
        o.sfx && o.sfx("zamek-praskl");
      }
    }

    function otevri() {
      st.otvira = true; st.drzi = false;
      const t0 = performance.now();
      const krok = () => {
        const q = Math.min(1, (performance.now() - t0) / 700);
        st.otevreni = q < 1 ? 1 - Math.pow(1 - q, 3) : 1;
        if (q < 1) requestAnimationFrame(krok);
        else { zablesk(560, 455, 0xffe0a0, 2.4); jiskry(470, 455, 22, 0xffc060); st.otres = 7; if (navigator.vibrate) navigator.vibrate(80); }
      };
      o.sfx && o.sfx("zamek-otevrit");
      requestAnimationFrame(krok);
    }

    function znic() { const gl0 = app.renderer && app.renderer.gl; try { app.destroy(true, { children: true, texture: true }); } catch { /* už pryč */ } try { const ext = gl0 && gl0.getExtension("WEBGL_lose_context"); if (ext) ext.loseContext(); } catch { /* 1.0-3-64: kontext vrátit prohlížeči hned */ } }

    return {
      update, otevri, znic, napni, povol,
      posunH: (d) => nastavH(Math.round(st.hCil) + d),
      vybrane: () => (st.Z ? vybrane() : null),
      ceka: () => st.odeslano,
    };
  }

  window.KSZamek = { vytvor };
})();
