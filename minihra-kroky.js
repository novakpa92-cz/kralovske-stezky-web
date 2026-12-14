// Královské stezky 1.1-31 — řemeslné a pracovní minihry jako kroky (Pavel 14. 12.: „předělej všechny minihry, ať jsou nápadité a zábavné“).
// Kroky a jejich čísla posílá server (kroky.py); prohlížeč je přehraje na plátně a pošle zpět jen záznam vstupů.
// Pásmo a nalévání počítají v pevných krocích 0,05 s stejně jako server. Typy: pasmo, rytmus, terce, okamzik, naleva, steh, poradi, trideni.
(() => {
  "use strict";
  const W = 960, H = 600, DT = 0.05;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // malované předměty (img/mini/prop-*.webp) podle vzhledu kroku
  const PROP = {
    latka: "platno", plech: "plech", drevo: "prkno", poleno: "spalek-poleno", hmozdir: "hmozdir-shora", banka: "banka", odvar: "hrnec-shora",
    michani: "hrnec-shora", korbel: "korbel", pivo: "korbel", vedro: "vedro", tac: "tac", trakar: "vozik", vozik: "vozik", sud: "sud-cep",
    dzban: "dzban", kuze: "kuze", prkno: "prkno", sekera: "sekera", rumpal: "vedro", zehlicka: "platno", testo: "hrnec-shora", plotna: "hrnec-shora",
    pec: "chleb", peceni: "chleb", kolo: "pilnik", cepel: "pilnik", zamek: "klika", vidle: "spalek-poleno", podlaha: "prkno", figurina: "spalek-poleno",
    klasy: "", vuz: "vozik", povrislo: "", mech: "", para: "", plamen: "hrnec-shora", napeti: "", vaha: "", terc: "", kryt: "", telo: "", hreben: "",
    zpev: "", plenta: "", hlidka: "lucerna", plizeni: "lucerna", byliny: "", suroviny: "", zelenina: "", obsluha: "tac",
  };
  const NASTROJ = { latka: "jehla", zehlicka: "nuzky", plech: "kladivo", poleno: "sekera", drevo: "nuz", hmozdir: "palicka", michani: "varecka", odvar: "varecka",
    korbel: "kartac", prkno: "nuz", cepel: "pilnik", kuze: "jehla", testo: "varecka" };
  const OHEN = new Set(["mech", "plotna", "pec", "plamen", "para"]);
  // zvuk zásahu podle vzhledu (nahrávky z repa grafiky, viz zvuk.js FILE_SFX)
  const ZVUK = { latka: "latka", zehlicka: "latka", kuze: "kuze", plech: "plech", cepel: "kov", zamek: "cvak", poleno: "drevo", sekera: "drevo", vidle: "pisek",
    drevo: "drevo", figurina: "drevo", prkno: "nuz", zelenina: "nuz", korbel: "sklo", pivo: "nalevani", banka: "nalevani", dzban: "voda", vedro: "voda",
    hmozdir: "kameni", klasy: "kosa", telo: "voda", napeti: "tetiva", podlaha: "pisek", byliny: "latka", zpev: "zvon", hlidka: "krok", plizeni: "krok" };
  // zvuk držení v pásmu (opakuje se, dokud hráč drží)
  const DRZ_ZVUK = { mech: "ohen", plotna: "ohen", pec: "ohen", plamen: "ohen", para: "voda", michani: "latka", hmozdir: "kameni", kolo: "vrceni", rumpal: "retez",
    testo: "latka", sud: "tezky", vedro: "voda", tac: "krok", trakar: "vrzani", dzban: "voda", povrislo: "latka", plizeni: "krok", napeti: "tetiva", vaha: "dech", kryt: "svih" };
  const TOCENI = new Set(["michani", "hmozdir", "kolo", "rumpal", "testo"]);

  function hraj(host, o) {
    // o: { kroky, en, sfx(n), img(nazev) → url, ikona(nazev) → url, konec(data) }
    const L = (x) => (Array.isArray(x) ? (o.en ? x[1] : x[0]) : x || "");
    const cv = document.createElement("canvas");
    cv.className = "kr-platno";
    host.appendChild(cv);
    const lista = document.createElement("div");
    lista.className = "kr-lista";
    host.appendChild(lista);
    const g = cv.getContext("2d");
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
    const obr = {};
    const img = (src) => { if (!src) return null; if (!obr[src]) { const i = new Image(); i.src = src; obr[src] = i; } const i = obr[src]; return i.complete && i.naturalWidth ? i : null; };
    const prop = (n) => (n ? img(o.img(n)) : null);
    const sfx = (n) => { try { o.sfx && o.sfx(n); } catch { /* bez zvuku */ } };

    const vysledky = [];
    let i = -1, K = null, bezi = true, cas = 0, posl = performance.now();
    const fx = { jiskry: [], kruhy: [], texty: [], para: [] };
    const PARA = new Set(["michani", "odvar", "plotna", "testo", "pec", "peceni", "dzban", "telo", "para"]);
    function jiskry(x, y, barva, n = 12) { for (let k = 0; k < n; k++) fx.jiskry.push({ x, y, vx: (Math.random() - 0.5) * 380, vy: -60 - Math.random() * 260, z: 1, b: barva }); }
    function kruh(x, y, b = "255,230,150") { fx.kruhy.push({ x, y, r: 8, z: 1, b }); }
    function napis(t, x, y, b = "#ffd890") { fx.texty.push({ t, x, y, z: 1, b }); }

    // ---------------------------------------------------------------- ovládání (společné)
    const IN = { drz: false, dolu: null, nahoru: null, klik: null, y: 50, klavesa: null };
    const kd = (e) => {
      if (e.target.closest && e.target.closest("input,textarea")) return;
      if (e.code === "Space" || e.code === "Enter") { e.preventDefault(); if (!e.repeat) { IN.drz = true; IN.dolu && IN.dolu(); } }
      else if (e.code === "ArrowLeft" || e.code === "KeyA") { e.preventDefault(); IN.klavesa && IN.klavesa(0); }
      else if (e.code === "ArrowRight" || e.code === "KeyD") { e.preventDefault(); IN.klavesa && IN.klavesa(1); }
      else if (e.code === "ArrowUp" || e.code === "KeyW") { e.preventDefault(); IN.y = clamp(IN.y - 4, 0, 100); }
      else if (e.code === "ArrowDown" || e.code === "KeyS") { e.preventDefault(); IN.y = clamp(IN.y + 4, 0, 100); }
    };
    const ku = (e) => { if (e.code === "Space" || e.code === "Enter") { IN.drz = false; IN.nahoru && IN.nahoru(); } };
    window.addEventListener("keydown", kd); window.addEventListener("keyup", ku);
    const bod = (e) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; };
    cv.addEventListener("pointerdown", (e) => { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch { /* starší */ } const p = bod(e); IN.y = clamp((p.y - 90) / (H - 180) * 100, 0, 100); IN.klik && IN.klik(p); });
    cv.addEventListener("pointermove", (e) => { const p = bod(e); IN.y = clamp((p.y - 90) / (H - 180) * 100, 0, 100); });
    cv.addEventListener("contextmenu", (e) => e.preventDefault());
    function tlacitka(list) {   // list: [{t, drz?, cb, cls}]
      lista.innerHTML = "";
      for (const b of list) {
        const el = document.createElement("button"); el.type = "button"; el.className = "btn " + (b.cls || "primary"); el.textContent = b.t;
        if (b.drz) {
          el.addEventListener("pointerdown", (e) => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch { /* starší */ } IN.drz = true; el.classList.add("on"); b.cb && b.cb(true); });
          ["pointerup", "pointercancel", "pointerleave"].forEach((n) => el.addEventListener(n, () => { if (!IN.drz) return; IN.drz = false; el.classList.remove("on"); b.cb && b.cb(false); }));
          el.addEventListener("contextmenu", (e) => e.preventDefault());
        } else el.addEventListener("pointerdown", (e) => { e.preventDefault(); b.cb && b.cb(); });
        lista.appendChild(el);
      }
    }

    // ---------------------------------------------------------------- kroky
    const TYPY = {
      pasmo(k) {
        const p = k.par, kroku = Math.round(p.dur / DT);
        const s = { k: 0, v: p.start, drzi: false, fronta: [], log: [], uvnitr: 0, ok: false, uhel: 0 };
        const zmena = (ano) => { if (s.k >= kroku) return; s.fronta.push(ano); };
        IN.dolu = () => zmena(true); IN.nahoru = () => zmena(false); IN.klik = () => {};
        tlacitka([{ t: "✋ " + L(k.b || ["Drž", "Hold"]), drz: true, cb: (a) => zmena(a) }]);
        cv.addEventListener("pointerup", s.pu = () => zmena(false));
        const stred = (tt) => p.stred + p.amp * Math.sin(2 * Math.PI * tt / p.perioda + p.faze);
        return {
          krok() {
            const kk = s.k;
            for (const x of s.fronta) { if (x !== s.drzi) s.log.push([Math.round(kk * DT * 100) / 100, x ? 1 : 0]); s.drzi = x; }
            s.fronta = [];
            const tt = kk * DT;
            s.v += (s.drzi ? p.nahoru : -p.dolu) * DT;
            if (p.drift) s.v += p.drift * (Math.sin(2 * Math.PI * tt / p.p1 + p.f1) + 0.6 * Math.sin(2 * Math.PI * tt / p.p2 + p.f2)) * DT;
            s.v = clamp(s.v, 0, 100);
            s.ok = Math.abs(s.v - stred(tt)) <= p.sirka / 2;
            if (s.ok) s.uvnitr++;
            if (s.drzi && DRZ_ZVUK[k.vzhled] && kk % 18 === 0) sfx(DRZ_ZVUK[k.vzhled]);
            s.k = kk + 1;
            return s.k >= kroku;
          },
          kresli() {
            const tt = s.k * DT, c = stred(tt), rov = !!p.drift;
            const pr = prop(PROP[k.vzhled]);
            // scéna podle vzhledu
            if (OHEN.has(k.vzhled)) {
              const z = s.v / 100;
              const gl = g.createRadialGradient(W / 2 - 60, 420, 10, W / 2 - 60, 420, 120 + z * 260);
              gl.addColorStop(0, `rgba(255,${100 + z * 120},40,${0.3 + z * 0.55})`); gl.addColorStop(1, "rgba(255,80,20,0)");
              g.fillStyle = gl; g.fillRect(0, 0, W, H);
              ohen(W / 2 - 60, 470, 0.4 + z * 1.4, k.vzhled === "para");
              if (pr) g.drawImage(pr, W / 2 - 160, 210, 200, 200 * pr.naturalHeight / pr.naturalWidth);
            } else if (rov) {
              const uh = (s.v - 50) / 50 * 0.5;
              g.save(); g.translate(W / 2 - 60, 360); g.rotate(uh);
              if (pr) { const w = 280, h = w * pr.naturalHeight / pr.naturalWidth; g.drawImage(pr, -w / 2, -h / 2, w, h); }
              else { g.fillStyle = "#7a5230"; g.fillRect(-150, -12, 300, 24); }
              g.restore();
              g.strokeStyle = "rgba(255,255,255,0.25)"; g.lineWidth = 2; g.beginPath(); g.arc(W / 2 - 60, 360, 190, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
              if (Math.abs(s.v - 50) > p.sirka / 2) { g.fillStyle = "rgba(160,200,255,0.8)"; for (let q = 0; q < 3; q++) g.fillRect(W / 2 - 60 + (s.v > 50 ? 130 : -140) + Math.random() * 10, 380 + Math.random() * 40, 3, 6); }
            } else {
              s.uhel += (s.v / 100) * 14 * DT * 2;
              g.save(); g.translate(W / 2 - 60, 340);
              if (pr) { const w = 300, h = w * pr.naturalHeight / pr.naturalWidth; g.drawImage(pr, -w / 2, -h / 2, w, h); }
              else { g.fillStyle = "#5a4a3a"; g.beginPath(); g.arc(0, 0, 130, 0, 6.283); g.fill(); }
              const nt = prop(NASTROJ[k.vzhled]);
              g.rotate(s.uhel);
              if (nt) { const w = 170, h = w * nt.naturalHeight / nt.naturalWidth; g.drawImage(nt, 40, -h / 2, w, h); }
              else { g.strokeStyle = "#c8a070"; g.lineWidth = 12; g.beginPath(); g.moveTo(20, 0); g.lineTo(140, 0); g.stroke(); }
              g.restore();
            }
            // ukazatel s pásmem
            const x = W - 250, y0 = 110, hh = 380;
            const ram = g.createLinearGradient(x - 14, 0, x + 62, 0); ram.addColorStop(0, "#6a4e22"); ram.addColorStop(0.5, "#c99a4a"); ram.addColorStop(1, "#6a4e22");
            g.fillStyle = ram; g.fillRect(x - 14, y0 - 14, 76, hh + 28);
            g.fillStyle = "#1e1814"; g.fillRect(x, y0, 48, hh);
            g.fillStyle = "rgba(255,230,170,0.35)"; for (let q = 0; q <= 10; q++) g.fillRect(x + 36, y0 + q * hh / 10 - 1, 12, 2);
            const yy = (v) => y0 + hh - v / 100 * hh;
            g.fillStyle = s.ok ? "rgba(120,230,140,0.55)" : "rgba(235,190,70,0.5)"; g.fillRect(x, yy(c + p.sirka / 2), 48, p.sirka / 100 * hh);
            g.fillStyle = s.ok ? "#9ff0a8" : "#fff"; g.fillRect(x - 8, yy(s.v) - 3, 64, 6);
            casomira(s.k / kroku);
            if (s.ok && Math.random() < 0.1) jiskry(x + 24, yy(s.v), "255,240,160", 2);
          },
          vysledek() { cv.removeEventListener("pointerup", s.pu); return { log: s.log, delka: Math.round(s.k * DT * 100) / 100, podil: Math.min(1, s.uvnitr / kroku * 1.25) }; },
        };
      },
      rytmus(k) {
        const p = k.par;
        const s = { t: 0, log: [], body: 0, pouzite: new Set(), konec: p.casy[p.casy.length - 1] + 0.6 };
        const stisk = () => {
          const t = Math.round(s.t * 1000) / 1000; s.log.push([t]);
          let best = 9, bi = -1;
          p.casy.forEach((c, j) => { if (!s.pouzite.has(j) && Math.abs(c - t) < best) { best = Math.abs(c - t); bi = j; } });
          if (best <= p.ok) {
            s.pouzite.add(bi);
            const v = best <= p.presne ? 1 : best <= p.dobre ? 0.6 : 0.3; s.body += v;
            jiskry(W / 2 - 60, 330, v === 1 ? "255,230,120" : "255,255,255", v === 1 ? 26 : 12); kruh(W / 2 - 60, 330);
            napis(v === 1 ? L(["Přesně!", "Perfect!"]) : v >= 0.6 ? L(["Dobře", "Good"]) : L(["Těsně", "Close"]), W / 2 - 60, 200);
            sfx(ZVUK[k.vzhled] || "kladivo");
          } else { napis(L(["Mimo rytmus", "Off beat"]), W / 2 - 60, 200, "#ff9a8a"); sfx("mimo"); }
        };
        IN.dolu = stisk; IN.nahoru = null; IN.klik = stisk;
        tlacitka([{ t: "🔨 " + L(k.b || ["Teď!", "Now!"]), cb: stisk }]);
        return {
          krok(dt) { s.t += dt; return s.t >= s.konec; },
          kresli() {
            const pr = prop(PROP[k.vzhled]), cx = W / 2 - 60, cy = 330;
            if (pr) { const w = 360, h = w * pr.naturalHeight / pr.naturalWidth; g.drawImage(pr, cx - w / 2, cy - h / 2, w, h); }
            else { g.fillStyle = "#4a3a2a"; g.beginPath(); g.ellipse(cx, cy, 170, 110, 0, 0, 6.283); g.fill(); }
            const nt = prop(NASTROJ[k.vzhled]);
            const dalsi = p.casy.find((c, j) => !s.pouzite.has(j) && c > s.t - p.ok);
            const zdvih = dalsi !== undefined ? clamp((dalsi - s.t) / p.nabeh, 0, 1) : 1;
            if (nt) { g.save(); g.translate(cx + 120, cy - 40 - zdvih * 90); g.rotate(-0.4 - zdvih * 0.6); const w = 200, h = w * nt.naturalHeight / nt.naturalWidth; g.drawImage(nt, -w, -h / 2, w, h); g.restore(); }
            g.strokeStyle = "rgba(255,245,210,0.9)"; g.lineWidth = 4; g.beginPath(); g.arc(cx, cy, 22, 0, 6.283); g.stroke();
            for (const [j, c] of p.casy.entries()) {
              if (s.pouzite.has(j)) continue;
              const d = c - s.t;
              if (d < -p.ok || d > p.nabeh) continue;
              const r = 22 + Math.max(0, d) / p.nabeh * 150;
              g.strokeStyle = Math.abs(d) <= p.dobre ? "rgba(140,255,190,0.95)" : "rgba(110,200,255,0.85)"; g.lineWidth = 4;
              g.beginPath(); g.arc(cx, cy, Math.max(4, r), 0, 6.283); g.stroke();
            }
            g.fillStyle = "#f3e6d0"; g.font = "600 18px Georgia, serif"; g.textAlign = "left";
            g.fillText(L(["Úder ", "Beat "]) + Math.min(p.casy.length, s.pouzite.size + 1) + " / " + p.casy.length, 24, 112);
            casomira(s.t / s.konec);
          },
          vysledek() { return { log: s.log, delka: Math.round(s.t * 100) / 100, podil: Math.max(0, (s.body - 0.1 * Math.max(0, s.log.length - s.pouzite.size)) / p.casy.length) }; },
        };
      },
      terce(k) {
        const p = k.par;
        const s = { t: 0, log: [], i: 0, spawn: p.prvni, tref: 0, vedle: 0, hotovo: false };
        const plocha = { x: 140, y: 120, w: 560, h: 400 };
        const poz = (j) => ({ x: plocha.x + p.mista[j][0] * plocha.w, y: plocha.y + p.mista[j][1] * plocha.h });
        const dalsi = (tt) => { s.i++; s.spawn = tt + p.mezera; if (s.i >= p.n) s.hotovo = true; };
        IN.klik = (b) => {
          if (s.hotovo) return;
          const t = Math.round(s.t * 1000) / 1000;
          const zive = s.t >= s.spawn && s.t <= s.spawn + p.ttl;
          if (zive) { const q = poz(s.i); if (Math.hypot(b.x - q.x, b.y - q.y) < 46) { s.log.push([t, s.i]); s.tref++; jiskry(q.x, q.y, "255,230,150", 16); kruh(q.x, q.y); sfx(ZVUK[k.vzhled] || "trefa"); dalsi(t); return; } }
          s.log.push([t, -1]); s.vedle++; napis(L(["Vedle", "Miss"]), b.x, b.y, "#ff9a8a");
        };
        IN.dolu = null; IN.nahoru = null;
        tlacitka([]);
        return {
          krok(dt) { s.t += dt; if (!s.hotovo && s.t > s.spawn + p.ttl) dalsi(s.spawn + p.ttl); return s.hotovo && s.t > s.spawn - p.mezera + 0.3; },
          kresli() {
            const pr = prop(PROP[k.vzhled]);
            if (k.vzhled === "telo") { telo(); }
            else if (k.vzhled === "klasy") { klasy(); }
            else if (pr) { const w = plocha.w, h = Math.min(plocha.h, w * pr.naturalHeight / pr.naturalWidth); g.drawImage(pr, plocha.x, plocha.y + (plocha.h - h) / 2, w, h); }
            else { g.fillStyle = "#4a3a2a"; g.fillRect(plocha.x, plocha.y, plocha.w, plocha.h); }
            if (!s.hotovo && s.t >= s.spawn) {
              const q = poz(s.i), zb = 1 - (s.t - s.spawn) / p.ttl;
              const tw = 0.6 + 0.4 * Math.sin(cas * 12);
              g.fillStyle = k.vzhled === "telo" || k.vzhled === "korbel" || k.vzhled === "podlaha" ? `rgba(90,70,40,${0.75})` : `rgba(255,220,120,${0.55 + 0.35 * tw})`;
              g.beginPath(); g.arc(q.x, q.y, 22, 0, 6.283); g.fill();
              g.strokeStyle = "rgba(255,255,255,0.9)"; g.lineWidth = 3; g.beginPath(); g.arc(q.x, q.y, 30, -Math.PI / 2, -Math.PI / 2 + zb * 6.283); g.stroke();
            }
            g.fillStyle = "#f3e6d0"; g.font = "600 18px Georgia, serif"; g.textAlign = "left";
            g.fillText(L(["Zásahy ", "Hits "]) + s.tref + " / " + p.n, 24, 112);
          },
          vysledek() { return { log: s.log, delka: Math.round(s.t * 100) / 100, podil: Math.max(0, (s.tref - 0.5 * s.vedle) / p.n) }; },
        };
      },
      okamzik(k) {
        const p = k.par;
        const s = { t: 0, log: [], hotovo: false, cekani: 0 };
        const hod = (tt) => 50 + 48 * Math.sin(2 * Math.PI * tt / p.perioda + p.faze);
        const stisk = () => {
          if (s.hotovo) return; const t = Math.round(s.t * 1000) / 1000; s.log.push([t]); s.hotovo = true;
          const d = Math.abs(hod(t) - p.cil);
          const v = d <= p.zona / 2 ? 1 - 0.3 * d / (p.zona / 2) : Math.max(0, 1 - (d - p.zona / 2) / 30) * 0.5;
          s.v = v; napis(v >= 0.85 ? L(["Přesně včas!", "Spot on!"]) : v >= 0.5 ? L(["Skoro", "Nearly"]) : L(["Vedle", "Missed"]), W / 2 - 60, 200, v >= 0.5 ? "#ffd890" : "#ff9a8a");
          jiskry(W / 2 - 60, 340, "255,230,150", v >= 0.85 ? 24 : 6); sfx(v >= 0.5 ? "mince" : "mimo");
        };
        IN.dolu = stisk; IN.nahoru = null; IN.klik = stisk;
        tlacitka([{ t: "⚡ " + L(k.b || ["Teď!", "Now!"]), cb: stisk }]);
        return {
          krok(dt) { s.t += dt; if (s.hotovo) s.cekani += dt; return (s.hotovo && s.cekani > 0.7) || s.t >= p.dur; },
          kresli() {
            const gg = s.hotovo ? hod(s.log[0][0]) : hod(s.t);
            const pr = prop(PROP[k.vzhled]), cx = W / 2 - 60, cy = 330;
            if (k.vzhled === "odvar" || k.vzhled === "peceni" || k.vzhled === "zehlicka") {   // barva podle stavu
              const c = gg / 100;
              g.fillStyle = `rgb(${Math.round(60 + 160 * c)},${Math.round(120 + 60 * Math.sin(c * 3))},${Math.round(60 + 40 * (1 - c))})`;
              g.beginPath(); g.ellipse(cx, cy, 150, 110, 0, 0, 6.283); g.fill();
              if (pr) { const w = 360, h = w * pr.naturalHeight / pr.naturalWidth; g.globalAlpha = 0.85; g.drawImage(pr, cx - w / 2, cy - h / 2, w, h); g.globalAlpha = 1; }
            } else if (k.vzhled === "sekera" || k.vzhled === "napeti" || k.vzhled === "zamek" || k.vzhled === "hreben") {
              const uh = (gg - 50) / 50 * 1.1;
              g.save(); g.translate(cx, cy + 80); g.rotate(uh);
              if (pr) { const w = 240, h = w * pr.naturalHeight / pr.naturalWidth; g.drawImage(pr, -w / 2, -h - 20, w, h); } else { g.fillStyle = "#9a8a7a"; g.fillRect(-10, -220, 20, 220); }
              g.restore();
            } else if (pr) { const w = 340, h = w * pr.naturalHeight / pr.naturalWidth; g.drawImage(pr, cx - w / 2, cy - h / 2 + Math.sin(gg / 16) * 10, w, h); }
            // vodorovný ukazatel
            const x = 120, y = 500, w = 560;
            g.fillStyle = "rgba(0,0,0,0.55)"; g.fillRect(x - 10, y - 14, w + 20, 40);
            g.fillStyle = "#2a2420"; g.fillRect(x, y, w, 12);
            g.fillStyle = "rgba(120,230,140,0.6)"; g.fillRect(x + (p.cil - p.zona / 2) / 100 * w, y, p.zona / 100 * w, 12);
            g.fillStyle = "#fff"; g.fillRect(x + gg / 100 * w - 3, y - 6, 6, 24);
            casomira(s.t / p.dur);
          },
          vysledek() { return { log: s.log, delka: Math.round(s.t * 100) / 100, podil: s.v || 0 }; },
        };
      },
      naleva(k) {
        const p = k.par, kroku = Math.round(p.dur / DT);
        const s = { k: 0, hlad: 0, drzi: false, fronta: [], log: [], lil: false, hotovo: false, dobeh: 0, cekani: 0 };
        const zmena = (ano) => { if (!s.hotovo) s.fronta.push(ano); };
        IN.dolu = () => zmena(true); IN.nahoru = () => zmena(false); IN.klik = () => {};
        tlacitka([{ t: "🫗 " + L(k.b || ["Lít (drž)", "Pour (hold)"]), drz: true, cb: (a) => zmena(a) }]);
        return {
          krok() {
            if (s.hotovo) { s.dobeh = Math.min(p.dobeh, s.dobeh + p.dobeh * DT * 1.4); s.cekani += DT; return s.cekani > 1.2; }
            const kk = s.k;
            for (const x of s.fronta) {
              if (x !== s.drzi) s.log.push([Math.round(kk * DT * 100) / 100, x ? 1 : 0]);
              if (s.drzi && !x && s.lil) { s.hotovo = true; s.drzi = false; vyhodnot(); s.fronta = []; return false; }
              s.drzi = x;
            }
            s.fronta = [];
            if (s.drzi) { s.hlad += p.rychlost * DT; s.lil = true; }
            s.k = kk + 1;
            if (s.k >= kroku) { s.hotovo = true; vyhodnot(); }
            return false;
          },
          kresli() {
            const cx = W / 2 - 60, dno = 470, vys = 300, sir = 170;
            const lvl = s.hlad + s.dobeh;
            g.fillStyle = "rgba(255,255,255,0.08)"; g.fillRect(cx - sir / 2, dno - vys, sir, vys);
            const pivo = k.vzhled === "pivo";
            g.fillStyle = pivo ? "#d8962c" : k.vzhled === "banka" ? "#5fb06a" : "#7aa8c8";
            g.fillRect(cx - sir / 2 + 6, dno - clamp(s.hlad, 0, 110) / 100 * vys, sir - 12, clamp(s.hlad, 0, 110) / 100 * vys);
            if (s.dobeh > 0) { g.fillStyle = pivo ? "#fff4dc" : "rgba(220,240,255,0.8)"; g.fillRect(cx - sir / 2 + 6, dno - clamp(lvl, 0, 112) / 100 * vys, sir - 12, (clamp(lvl, 0, 112) - clamp(s.hlad, 0, 110)) / 100 * vys); }
            g.strokeStyle = "#e8d8b8"; g.lineWidth = 5; g.strokeRect(cx - sir / 2, dno - vys, sir, vys);
            const ry = dno - p.ryska / 100 * vys;
            g.strokeStyle = "#ff5a3a"; g.lineWidth = 3; g.beginPath(); g.moveTo(cx - sir / 2 - 20, ry); g.lineTo(cx + sir / 2 + 20, ry); g.stroke();
            if (s.drzi) { g.fillStyle = pivo ? "#d8962c" : "#7aa8c8"; g.fillRect(cx - 6, 90, 12, dno - clamp(s.hlad, 0, 110) / 100 * vys - 90); }
            const pr = prop(PROP[k.vzhled]); if (pr) { const w = 150, h = w * pr.naturalHeight / pr.naturalWidth; g.drawImage(pr, cx + 130, 90, w, h); }
            if (s.hotovo && s.v !== undefined) napisStat(s.v);
          },
          vysledek() { return { log: s.log, delka: Math.round(s.k * DT * 100) / 100, podil: s.v || 0 }; },
        };
        function vyhodnot() { s.v = Math.max(0, 1 - Math.abs(s.hlad + (s.lil ? p.dobeh : 0) - p.ryska) / p.tol); sfx(s.v >= 0.6 ? "mince" : "mimo"); }
      },
      steh(k) {
        const p = k.par;
        const s = { t: 0, log: [], body: 0, n: 0, posl: -1 };
        const cara = (x) => 50 + p.a1 * Math.sin(2 * Math.PI * x / p.l1 + p.f1) + p.a2 * Math.sin(2 * Math.PI * x / p.l2 + p.f2);
        IN.dolu = null; IN.nahoru = null; IN.klik = () => {};
        tlacitka([]);
        return {
          krok(dt) {
            s.t += dt;
            if (s.t - s.posl >= 0.1 && s.t <= p.dur) { s.posl = s.t; const y = Math.round(IN.y * 10) / 10; s.log.push([Math.round(s.t * 100) / 100, y]);
              const v = Math.max(0, 1 - Math.abs(y - cara(s.t / p.dur)) / p.tol); s.body += v; s.n++; if (v > 0.6 && Math.random() < 0.3) jiskry(260, 90 + y / 100 * (H - 180), "255,240,190", 2); }
            return s.t >= p.dur;
          },
          kresli() {
            const pr = prop(PROP[k.vzhled]);
            if (pr) { g.globalAlpha = 0.9; g.drawImage(pr, 60, 80, W - 300, H - 160); g.globalAlpha = 1; }
            else { g.fillStyle = "#5a4636"; g.fillRect(60, 80, W - 300, H - 160); }
            const yy = (v) => 90 + v / 100 * (H - 180), x0 = 260;
            // čára: posouvá se zprava doleva, hráč je na x0
            g.strokeStyle = "rgba(255,255,255,0.85)"; g.lineWidth = 4; g.setLineDash([12, 8]); g.beginPath();
            for (let px = 70; px <= W - 250; px += 6) { const x = (s.t + (px - x0) / 120) / p.dur; if (x < 0 || x > 1) continue; const y = yy(cara(x)); px === 70 ? g.moveTo(px, y) : g.lineTo(px, y); }
            g.stroke(); g.setLineDash([]);
            // tolerance kolem bodu
            const ted = cara(Math.min(1, s.t / p.dur));
            g.fillStyle = "rgba(120,230,140,0.25)"; g.fillRect(x0 - 10, yy(ted - p.tol), 20, p.tol / 100 * (H - 180) * 2);
            const nt = prop(NASTROJ[k.vzhled]);
            if (nt) { const w = 130, h = w * nt.naturalHeight / nt.naturalWidth; g.drawImage(nt, x0 - 10, yy(IN.y) - h / 2, w, h); }
            g.fillStyle = "#fff"; g.beginPath(); g.arc(x0, yy(IN.y), 9, 0, 6.283); g.fill();
            g.fillStyle = "#f3e6d0"; g.font = "15px Georgia, serif"; g.textAlign = "left";
            g.fillText(L(["Veď prstem nebo myší (šipky ↑↓) po čáře", "Follow the line with finger or mouse (↑↓)"]), 24, H - 24);
            casomira(s.t / p.dur);
          },
          vysledek() { return { log: s.log, delka: Math.round(s.t * 100) / 100, podil: s.body / Math.max(s.n, p.dur / 0.2 * 0.6) }; },
        };
      },
      poradi(k) {
        const p = k.par, n = p.rada.length;
        const s = { t: 0, faze: "ukaz", volby: [], hotovo: false, cekani: 0 };
        const ukazDelka = n * p.ukaz + 0.5;
        IN.dolu = null; IN.nahoru = null; IN.klik = (b) => {
          if (s.faze !== "volba" || s.hotovo) return;
          const j = mriz().findIndex((q) => b.x > q.x && b.x < q.x + q.w && b.y > q.y && b.y < q.y + q.h);
          if (j < 0) return;
          const jm = p.nabidka[j]; const sp = jm === p.rada[s.volby.length];
          s.volby.push(jm); sfx(sp ? "klik" : "mimo"); const q = mriz()[j]; jiskry(q.x + q.w / 2, q.y + q.h / 2, sp ? "160,255,170" : "255,120,100", 10);
          if (s.volby.length >= n) s.hotovo = true;
        };
        tlacitka([]);
        function mriz() { const sl = 5, w = 150, h = 110, x0 = W / 2 - 60 - (sl * w + (sl - 1) * 12) / 2;
          return p.nabidka.map((_, j) => ({ x: x0 + (j % sl) * (w + 12), y: 170 + Math.floor(j / sl) * (h + 12), w, h })); }
        return {
          krok(dt) { s.t += dt; if (s.faze === "ukaz" && s.t >= ukazDelka) s.faze = "volba"; if (s.hotovo) s.cekani += dt; return s.hotovo && s.cekani > 0.8; },
          kresli() {
            g.textAlign = "center"; g.fillStyle = "#f3e6d0";
            if (s.faze === "ukaz") {
              const j = Math.min(n - 1, Math.floor(s.t / p.ukaz)), jm = p.rada[j];
              g.font = "600 22px Georgia, serif"; g.fillText(L(["Zapamatuj si pořadí: ", "Remember: "]) + (j + 1) + " / " + n, W / 2 - 60, 120);
              const ik = img(o.ikona(jm)); if (ik) g.drawImage(ik, W / 2 - 60 - 90, 180, 180, 180);
              g.font = "700 30px Georgia, serif"; g.fillText(jm, W / 2 - 60, 410);
            } else {
              g.font = "600 20px Georgia, serif"; g.fillText(L(["Přidej v pořadí: ", "Add in order: "]) + (s.volby.length + (s.hotovo ? 0 : 1)) + " / " + n, W / 2 - 60, 130);
              mriz().forEach((q, j) => {
                const jm = p.nabidka[j];
                g.fillStyle = "rgba(40,30,22,0.85)"; g.fillRect(q.x, q.y, q.w, q.h); g.strokeStyle = "#8a6a3c"; g.lineWidth = 2; g.strokeRect(q.x, q.y, q.w, q.h);
                const ik = img(o.ikona(jm)); if (ik) g.drawImage(ik, q.x + q.w / 2 - 30, q.y + 10, 60, 60);
                g.fillStyle = "#f3e6d0"; g.font = "15px Georgia, serif"; g.fillText(jm, q.x + q.w / 2, q.y + q.h - 14);
              });
              g.font = "15px Georgia, serif"; g.fillStyle = "#cfc2a8"; g.fillText(s.volby.join(" → "), W / 2 - 60, H - 40);
            }
          },
          vysledek() { return { log: s.volby, delka: Math.round(s.t * 100) / 100, podil: s.volby.filter((x, j) => x === p.rada[j]).length / n }; },
        };
      },
      trideni(k) {
        const p = k.par, druhy = k.druhy || [[["Vlevo", "Left"], []], [["Vpravo", "Right"], []]];
        const s = { t: 0, log: [], hotove: new Set(), spravne: 0, spatne: 0, anim: {} };
        const aktivni = () => p.polozky.findIndex((po, j) => !s.hotove.has(j) && s.t >= po.t && s.t <= po.t + p.ttl);
        const vyber = (strana) => {
          const j = aktivni(); if (j < 0) return;
          const t = Math.round(s.t * 1000) / 1000; s.log.push([t, j, strana]); s.hotove.add(j);
          const ok = strana === p.polozky[j].s; ok ? s.spravne++ : s.spatne++;
          s.anim[j] = { strana, t: s.t, ok }; sfx(ok ? "klik" : "mimo");
        };
        IN.klavesa = vyber; IN.dolu = null; IN.nahoru = null;
        IN.klik = (b) => vyber(b.x < W / 2 - 60 ? 0 : 1);
        tlacitka([{ t: "◀ " + L(druhy[0][0]), cls: "", cb: () => vyber(0) }, { t: L(druhy[1][0]) + " ▶", cls: "", cb: () => vyber(1) }]);
        const konec = p.polozky[p.polozky.length - 1].t + p.ttl + 0.4;
        return {
          krok(dt) { s.t += dt; return s.t >= konec; },
          kresli() {
            const cx = W / 2 - 60;
            [0, 1].forEach((st) => { const x = st ? cx + 150 : 70; g.fillStyle = st ? "rgba(140,60,40,0.35)" : "rgba(60,120,60,0.35)"; g.fillRect(x, 140, cx - 220, 360);
              g.fillStyle = "#f3e6d0"; g.font = "700 22px Georgia, serif"; g.textAlign = "center"; g.fillText(L(druhy[st][0]), x + (cx - 220) / 2, 175); });
            p.polozky.forEach((po, j) => {
              const a = s.anim[j];
              let x = cx, y;
              if (a) { const q = Math.min(1, (s.t - a.t) * 4); x = cx + (a.strana ? 1 : -1) * q * 220; y = 330 + q * 60; if (q >= 1) return; }
              else { if (s.t < po.t || s.t > po.t + p.ttl) return; y = 150 + (s.t - po.t) / p.ttl * 330; }
              const ik = img(o.ikona(po.jm)); g.globalAlpha = a ? 1 - Math.min(1, (s.t - a.t) * 4) : 1;
              g.fillStyle = "rgba(30,22,16,0.9)"; g.beginPath(); g.arc(x, y, 52, 0, 6.283); g.fill();
              g.strokeStyle = a ? (a.ok ? "#7ee08a" : "#ff7a6a") : "#d8b878"; g.lineWidth = 3; g.stroke();
              if (ik) g.drawImage(ik, x - 36, y - 40, 72, 72);
              else {   // bez ikony: nakreslený kus — čerstvý zelený / shnilý hnědý (třídí se podle vzhledu)
                g.fillStyle = po.s ? "#6b5a3a" : "#5aa04a"; g.beginPath(); g.ellipse(x, y - 4, 20, 34, 0.6, 0, 6.283); g.fill();
                g.strokeStyle = po.s ? "#3a2e1e" : "#2f6a2a"; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 16, y + 18); g.lineTo(x + 14, y - 26); g.stroke();
                if (po.s) { g.fillStyle = "rgba(40,30,20,0.7)"; g.beginPath(); g.arc(x + 6, y - 2, 6, 0, 6.283); g.arc(x - 6, y + 10, 4, 0, 6.283); g.fill(); }
              }
              g.fillStyle = "#f3e6d0"; g.font = "14px Georgia, serif"; g.textAlign = "center"; g.fillText(po.jm, x, y + 70);
              g.globalAlpha = 1;
            });
            g.fillStyle = "#f3e6d0"; g.font = "600 18px Georgia, serif"; g.textAlign = "left";
            g.fillText("✔ " + s.spravne + "   ✘ " + s.spatne, 24, 112);
            casomira(s.t / konec);
          },
          vysledek() { return { log: s.log, delka: Math.round(s.t * 100) / 100, podil: Math.max(0, (s.spravne - 0.5 * s.spatne) / p.polozky.length) }; },
        };
      },
    };

    // ---------------------------------------------------------------- pomocné kreslení
    function hlavicka(nadpis, pokyn) {
      const F = clamp(640 / Math.max(1, cv.clientWidth), 1, 1.8);   // na úzkém telefonu větší písmo, ať se dá číst
      const f1 = Math.round(22 * F), f2 = Math.round(15 * F);
      g.font = `700 ${f1}px Georgia, serif`; const w1 = g.measureText(nadpis).width; g.font = `${f2}px Georgia, serif`;
      const radky = []; let r_ = "";
      for (const sl of pokyn.split(" ")) { if (g.measureText(r_ + sl).width > W - 220 && r_) { radky.push(r_.trim()); r_ = ""; } r_ += sl + " "; }
      if (r_.trim()) radky.push(r_.trim());
      const w2 = Math.max(0, ...radky.map((x) => g.measureText(x).width));
      const w = Math.min(W - 150, Math.max(w1, w2) + 40), h = 26 + f1 + radky.length * (f2 + 6);
      const gr = g.createLinearGradient(0, 14, 0, 14 + h); gr.addColorStop(0, "rgba(58,42,26,0.92)"); gr.addColorStop(1, "rgba(30,20,12,0.92)");
      g.fillStyle = gr; g.fillRect(12, 14, w, h);
      g.strokeStyle = "#a07a3c"; g.lineWidth = 2; g.strokeRect(12, 14, w, h); g.strokeStyle = "rgba(240,200,120,0.25)"; g.strokeRect(17, 19, w - 10, h - 10);
      g.textAlign = "left"; g.fillStyle = "#f2c46d"; g.font = `700 ${f1}px Georgia, serif`; g.fillText(nadpis, 28, 20 + f1);
      g.fillStyle = "#e3d6bc"; g.font = `${f2}px Georgia, serif`; radky.forEach((x, j) => g.fillText(x, 28, 30 + f1 + (j + 1) * (f2 + 6) - 6));
    }
    function casomira(x) { g.fillStyle = "rgba(255,255,255,0.12)"; g.fillRect(0, H - 6, W, 6); g.fillStyle = "#e8b04a"; g.fillRect(0, H - 6, W * clamp(x, 0, 1), 6); }
    function ohen(x, y, sila, para) {
      g.save(); g.globalCompositeOperation = "lighter";
      for (let q = 0; q < 12; q++) {
        const fx_ = x - 110 + q * 20, h = (20 + 70 * sila) * (0.7 + 0.3 * Math.sin(cas * 9 + q * 1.7));
        g.fillStyle = para ? "rgba(220,230,240,0.18)" : "rgba(255,130,40,0.32)";
        g.beginPath(); g.moveTo(fx_ - 12, y); g.quadraticCurveTo(fx_ + Math.sin(cas * 5 + q) * 8, y - h, fx_ + 12, y); g.fill();
      }
      g.restore();
    }
    function telo() {
      const cx = W / 2 - 60;
      g.fillStyle = "#4a3426"; g.fillRect(120, 380, 560, 160);           // škopek
      g.fillStyle = "#d9a88a"; g.beginPath(); g.ellipse(cx, 300, 170, 120, 0, Math.PI, 0); g.fill();   // ramena
      g.beginPath(); g.ellipse(cx, 200, 60, 70, 0, 0, 6.283); g.fill();     // hlava
      g.fillStyle = "#6a4a2a"; g.beginPath(); g.ellipse(cx, 170, 64, 46, 0, Math.PI, 0); g.fill();   // vlasy
      g.fillStyle = "rgba(200,230,255,0.25)"; g.fillRect(120, 370, 560, 20);
    }
    function klasy() {
      for (let q = 0; q < 60; q++) { const x = 140 + (q * 37) % 560, y = 160 + ((q * 53) % 340); const k_ = Math.sin(cas * 2 + q) * 4;
        g.strokeStyle = "#b8963c"; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y + 60); g.quadraticCurveTo(x + k_, y + 30, x + k_ * 1.5, y); g.stroke();
        g.fillStyle = "#e0b850"; g.beginPath(); g.ellipse(x + k_ * 1.5, y - 8, 5, 14, 0.1, 0, 6.283); g.fill(); }
    }
    function napisStat(v) { g.textAlign = "center"; g.font = "700 26px Georgia, serif"; g.fillStyle = v >= 0.6 ? "#ffd890" : "#ff9a8a";
      g.fillText(v >= 0.85 ? L(["Přesně po rysku!", "Right on the mark!"]) : v >= 0.5 ? L(["Skoro", "Nearly"]) : L(["Vedle", "Off"]), W / 2 - 60, 80); }
    let pozadiC = null;
    function pozadi() {
      const bg = o.pozadi ? img(o.pozadi) : null;
      if (bg && !pozadiC) {   // malba místa: jednou rozmazaná a ztmavená do zásobníku, aby předměty vynikly
        pozadiC = document.createElement("canvas"); pozadiC.width = W; pozadiC.height = H; const cg = pozadiC.getContext("2d");
        cg.filter = "blur(4px) brightness(0.5) saturate(1.1)";
        const sc = Math.max(W / bg.naturalWidth, H / bg.naturalHeight); cg.drawImage(bg, W / 2 - bg.naturalWidth * sc / 2, H / 2 - bg.naturalHeight * sc / 2, bg.naturalWidth * sc, bg.naturalHeight * sc);
        cg.filter = "none";
        const v = cg.createRadialGradient(W / 2 - 60, H / 2, H * 0.25, W / 2 - 60, H / 2, H * 0.95); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,0.75)");
        cg.fillStyle = v; cg.fillRect(0, 0, W, H);
      }
      if (pozadiC) g.drawImage(pozadiC, 0, 0);
      else { const gr = g.createRadialGradient(W / 2, H / 2, 60, W / 2, H / 2, W * 0.7); gr.addColorStop(0, "#3a2c20"); gr.addColorStop(1, "#120d09"); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
      // pracovní deska pod předměty, ať nevisí ve vzduchu
      const d = g.createLinearGradient(0, 430, 0, H); d.addColorStop(0, "rgba(70,48,30,0)"); d.addColorStop(0.25, "rgba(70,48,30,0.55)"); d.addColorStop(1, "rgba(40,26,16,0.8)");
      g.fillStyle = d; g.fillRect(0, 430, W, H - 430);
    }
    function boky() {   // seznam kroků vpravo
      const x = W - 96;
      o.kroky.forEach((k, j) => {
        const y = 120 + j * 60, hot = j < vysledky.length, ted = j === i;
        g.fillStyle = hot ? (vysledky[j].podil >= 0.6 ? "#4e8a4e" : vysledky[j].podil >= 0.3 ? "#9a7a2e" : "#8a3a2e") : ted ? "#c8963c" : "#3a2e24";
        g.beginPath(); g.arc(x, y, 18, 0, 6.283); g.fill();
        g.fillStyle = "#fff"; g.font = "700 15px Georgia, serif"; g.textAlign = "center"; g.fillText(String(j + 1), x, y + 5);
      });
    }
    function efekty(dt) {
      for (const j of fx.jiskry) { j.x += j.vx * dt; j.y += j.vy * dt; j.vy += 700 * dt; j.z -= dt * 1.5; }
      for (const k of fx.kruhy) { k.r += 160 * dt; k.z -= dt * 2; }
      for (const t of fx.texty) { t.y -= 30 * dt; t.z -= dt * 1.1; }
      for (const q of fx.para) { q.x += q.vx * dt; q.y += q.vy * dt; q.r += 14 * dt; q.z -= dt * 0.45; }
      fx.jiskry = fx.jiskry.filter((j) => j.z > 0); fx.kruhy = fx.kruhy.filter((k) => k.z > 0); fx.texty = fx.texty.filter((t) => t.z > 0); fx.para = fx.para.filter((q) => q.z > 0);
      for (const q of fx.para) { g.fillStyle = `rgba(235,235,240,${q.z * 0.22})`; g.beginPath(); g.arc(q.x, q.y, q.r, 0, 6.283); g.fill(); }
      g.save(); g.globalCompositeOperation = "lighter";
      for (const j of fx.jiskry) { g.fillStyle = `rgba(${j.b},${clamp(j.z, 0, 1)})`; g.fillRect(j.x, j.y, 3, 3); }
      g.restore();
      for (const k of fx.kruhy) { g.strokeStyle = `rgba(${k.b},${k.z})`; g.lineWidth = 3; g.beginPath(); g.arc(k.x, k.y, k.r, 0, 6.283); g.stroke(); }
      for (const t of fx.texty) { g.globalAlpha = clamp(t.z, 0, 1); g.fillStyle = t.b; g.font = "700 26px Georgia, serif"; g.textAlign = "center"; g.fillText(t.t, t.x, t.y); }
      g.globalAlpha = 1;
    }

    // ---------------------------------------------------------------- průběh
    let uvod = 0, cekaKonec = false, celk = null;
    function dalsiKrok() {
      i++;
      if (i >= o.kroky.length) { konec(); return; }
      K = null; uvod = 1;   // čeká na „Začít“ (tlačítko, mezerník nebo klik do obrazu)
      IN.drz = false; IN.nahoru = IN.klavesa = null;
      const start = () => { if (uvod > 0) { uvod = 0; sfx("klik"); } };
      IN.dolu = start; IN.klik = start;
      tlacitka([{ t: L(["Začít", "Start"]) + " ▶", cb: start }]);
      sfx("stranka");
    }
    function konec() {
      cekaKonec = true; tlacitka([]);
      const pod = vysledky.map((v) => v.podil);
      celk = Math.round(5 * pod.reduce((a, b) => a + b, 0) / Math.max(1, pod.length));
      o.konec && o.konec(vysledky.map((v) => ({ log: v.log, delka: v.delka })), celk, pod);
    }
    function smycka(now) {
      if (!bezi) return;
      const dt = Math.min(0.25, (now - posl) / 1000); posl = now; cas += dt;
      g.setTransform(meritko, 0, 0, meritko, 0, 0);
      pozadi();
      const k = o.kroky[i];
      if (!cekaKonec && k) {
        if (uvod > 0) {
          g.fillStyle = "rgba(20,14,8,0.72)"; g.fillRect(70, H / 2 - 100, W - 260, 190); g.strokeStyle = "#a07a3c"; g.lineWidth = 2; g.strokeRect(70, H / 2 - 100, W - 260, 190);
          g.textAlign = "center"; g.fillStyle = "#f2c46d"; g.font = "700 38px Georgia, serif"; g.fillText((i + 1) + ". " + L(k.n), W / 2 - 60, H / 2 - 40);
          g.fillStyle = "#f3e6d0"; g.font = "20px Georgia, serif"; g.fillText(L(k.p), W / 2 - 60, H / 2 + 10);
          g.fillStyle = "#cfc2a8"; g.font = "16px Georgia, serif"; g.fillText(L(["Začni tlačítkem, mezerníkem nebo klepnutím", "Start with the button, space or a tap"]), W / 2 - 60, H / 2 + 50);
        } else if (!K) { K = TYPY[k.typ](k); K.akum = 0; }
        else {
          let hotovo = false;
          if (k.typ === "pasmo" || k.typ === "naleva") { K.akum += dt; while (K.akum >= DT && !hotovo) { K.akum -= DT; hotovo = K.krok(); } }
          else hotovo = K.krok(dt);
          g.save(); g.shadowColor = "rgba(0,0,0,0.6)"; g.shadowBlur = 22; g.shadowOffsetY = 10;
          K.kresli();
          g.restore();
          if (PARA.has(k.vzhled) && Math.random() < dt * 9) fx.para.push({ x: W / 2 - 60 + (Math.random() - 0.5) * 160, y: 250, vx: (Math.random() - 0.5) * 20, vy: -30 - Math.random() * 30, r: 10 + Math.random() * 12, z: 1 });
          hlavicka((i + 1) + ". " + L(k.n), L(k.p));
          if (hotovo) { vysledky.push(K.vysledek()); K = null; dalsiKrok(); }
        }
      } else if (cekaKonec) {
        g.textAlign = "center"; g.fillStyle = "#f2c46d"; g.font = "700 34px Georgia, serif"; g.fillText(L(["Hotovo", "Done"]), W / 2 - 60, H / 2 - 50);
        g.font = "40px serif"; g.fillStyle = "#ffcc55"; g.fillText("★".repeat(celk) + "☆".repeat(5 - celk), W / 2 - 60, H / 2 + 10);
        g.fillStyle = "#cfc2a8"; g.font = "16px Georgia, serif";
        g.fillText(o.kroky.map((x, j) => L(x.n) + " " + Math.round((vysledky[j] || { podil: 0 }).podil * 100) + " %").join(" · "), W / 2 - 60, H / 2 + 60);
      }
      boky(); efekty(dt);
      requestAnimationFrame(smycka);
    }
    dalsiKrok();
    requestAnimationFrame(smycka);
    return { stav: () => ({ i, uvod, hraje: !!K, konec: cekaKonec }), znic() { bezi = false; window.removeEventListener("keydown", kd); window.removeEventListener("keyup", ku); if (ro) ro.disconnect(); cv.remove(); lista.remove(); } };
  }
  window.KSKroky = { hraj };
})();
