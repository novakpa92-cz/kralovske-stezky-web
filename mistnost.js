// 1.0-3-78 (Pavel): místnost domova a podniku — podlaha shora, nad ní zadní zeď zepředu (4 řady polí).
// Vybavení se rozmisťuje volně, smí se překrývat (navrchu je naposledy označený kus), zvětšuje se tažením za zlatý roh,
// otáčí (R), překlápí (F). Truhly, skříně, pec, krb a stojany mají pohled shora i zepředu. Okna a dveře jsou otvory ve zdi.
// Režim „Používat“: klik na kus = jeho akce. Režim „Upravit“: rozmisťování. Výstavka: stojany ukazují, co na ně hráč dá.
"use strict";
const Mistnost = (() => {
  const STENA_V = 4.3, PRESAH = 1.0;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  let VYST = null, TYPY = [];
  const nactiVyst = () => { if (!VYST) { const j = typeof VYSTAVKA === "object" ? VYSTAVKA : { vyst: {}, typy: [] }; VYST = j.vyst; TYPY = j.typy; } return Promise.resolve(VYST); };
  const slug = (n) => String(n).toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const typZbrane = (n) => { const s = slug(n); for (const [t, kl] of TYPY) if (kl.some((k) => s.includes(k))) return t; return "mec"; };
  const DELKY = [["kopi", 1], ["halapartna", 1], ["sudlice", 1], ["partyzana", 1], ["kosa", .95], ["vidle", .95], ["dvourucni", .8], ["obourucni", .78], ["bastard", .72],
    ["cep", .62], ["remdih", .55], ["mec", .66], ["savle", .62], ["cepel", .66], ["sekera", .55], ["kladivo", .55], ["palcat", .5], ["kropac", .55], ["cakan", .55],
    ["sekyrka", .42], ["tesak", .4], ["dyka", .33], ["rondel", .35], ["luk", 1], ["kuse", .6], ["arbalest", .62]];
  const delka = (n) => { const s = slug(n); const d = DELKY.find(([k]) => s.includes(k)); return d ? d[1] : .6; };
  const ZASTUPCE = { mec: "Dlouhý meč", dyka: "Dýka", tesak: "Tesák", sekera: "Sekera", palcat: "Palcát", kladivo: "Válečné kladivo", cep: "Řemdih", drevcova: "Kopí", luk: "Dlouhý luk", kuse: "Lehká kuše" };

  // ---------------------------------------------------------------- geometrie
  function geo(C) {
    const vyskaZdi = C.zed + C.ra, W = C.sl + 2 * PRESAH, H = STENA_V + C.ra, ZED_OD = 1 - C.zed / STENA_V;   // 1.0-3-84 (Pavel): co chce kam chce — zeď i podlaha pro všechno
    const nadPodlahou = STENA_V * (1 - ZED_OD);   // kus shora smí i nahoru na zeď (záporné y v políčkách podlahy)
    const jeDole = (k) => !!k.dvere;
    const rozmer = (k) => k.stena ? [k.w, k.d] : k.rot % 2 ? [k.d, k.w] : [k.w, k.d];
    const misto = (k, x, y, w, d) => {
      if (k.stena) { const rv = STENA_V * (1 - ZED_OD) / C.zed, t = STENA_V * ZED_OD + y * rv, v = jeDole(k) ? STENA_V - t : d * rv;
        return { l: (PRESAH + x) / W * 100, t: t / H * 100, s: w / W * 100, v: v / H * 100 }; }
      return { l: (PRESAH + x) / W * 100, t: (STENA_V + y) / H * 100, s: w / W * 100, v: d / H * 100 };
    };
    return { W, H, vyskaZdi, ZED_OD, nadPodlahou, jeDole, rozmer, misto };
  }

  // ---------------------------------------------------------------- kus z dat serveru
  function kusZDat(C, s) {
    const m = s.mist || {}, K = s.kat || {}, p = m.pohled === "zed" && K.zed ? "zed" : K.pod ? "pod" : "zed", P = K[p] || ["truhla", 1, 1, 0];
    const ohen = K.ohen ? (C.ohen[K.ohen] ? "-hori" : "-vyhasla") : "";
    const zaloha = C.img("domov/" + (p === "pod" ? "nab2/" : "zed/") + P[0] + ohen);
    return { klic: s.klic, n: s.name, kind: s.kind, popis: s.popis, kat: K, pohled: p, stena: p === "zed", dole: p === "zed" && !!K.dole, pata: p === "zed" ? (P[3] || 0) : 0,
      pl: !!K.plochy, ohen: K.ohen || "", hori: K.ohen ? !!C.ohen[K.ohen] : false, src: zaloha, nahrada: C.nahrada(s.name), vyst: p === "zed" ? K.vyst || "" : "",
      x: +m.x || 0, y: +m.y || 0, w: +m.w || P[1], d: +m.d || P[2], rot: +m.rot || 0, zrc: !!m.zrc, z: +m.z || 0, veci: m.veci || [], vlastni: m.vlastni || {} };
  }

  // ---------------------------------------------------------------- vykreslení
  function otevri(root, C) {
    const S = { kusy: C.kusy.map((s) => kusZDat(C, s)), otvory: (C.otvory || []).map((o, i) => ({ ...o, id: "o" + i, klic: "o" + i, stena: true, dvere: (C.otvoryKat[o.typ] || [])[1] === "dvere" })), vyber: C.vyber || "" };
    let poradi = Math.max(1, ...S.kusy.map((k) => k.z || 0)) + 1;
    const G = geo(C);
    const najdi = (id) => S.kusy.find((k) => k.klic === id) || S.otvory.find((o) => o.id === id);
    root.innerHTML = `<div class="ms-pokoj" style="aspect-ratio:${G.W}/${G.H};--r:${G.W / G.H}"></div><div class="ms-plovak" hidden></div><div class="ms-zprava"></div>`;
    document.querySelectorAll("body>.ms-zoom").forEach((z) => z.remove());   // okno výstavky přes celou obrazovku
    const zoom = document.createElement("div"); zoom.className = "ms-zoom"; zoom.hidden = true; document.body.appendChild(zoom);
    const pk = root.querySelector(".ms-pokoj"), plovak = root.querySelector(".ms-plovak");
    const zprava = (t) => { const z = root.querySelector(".ms-zprava"); z.textContent = t; clearTimeout(zprava.t); zprava.t = setTimeout(() => z.textContent = "", 2600); };
    const uloz = (k) => k.stena && k.id ? C.onOtvory(S.otvory.map(({ typ, x, y, w, d }) => ({ typ, x, y, w, d })))
      : C.onUloz(k.klic, { pohled: k.pohled, x: k.x, y: k.y, w: k.w, d: k.d, rot: k.rot, zrc: k.zrc ? 1 : 0, z: k.z });

    function kresli() {
      const P = PRESAH / G.W * 100, SH = STENA_V / G.H * 100;
      const masky = S.otvory.map((o) => { const m = G.misto(o, o.x, o.y, o.w, o.d), T = m.t / SH * 100, V = m.v / SH * 100;
        return `url('${C.img("domov/pudorys/" + o.typ + "-maska")}') ${(m.l / (100 - m.s) * 100).toFixed(3)}% ${(V >= 100 ? 0 : T / (100 - V) * 100).toFixed(3)}%/${m.s}% ${V}% no-repeat`; });
      const maska = ["linear-gradient(#000 0 0) 0 0/100% 100% no-repeat", ...masky].join(",");
      const vse = [...S.otvory.map((o) => ({ ...o, otvor: 1, src: C.img("domov/pudorys/" + o.typ), n: (C.otvoryKat[o.typ] || [o.typ])[0], klic: o.id })), ...S.kusy];
      pk.innerHTML = `<div class="ms-venku" style="height:${SH}%;--p:${P}%"></div>
        <div class="ms-stena" style="height:${SH}%;--p:${P}%;background-image:url('${C.stena}');-webkit-mask:${maska};mask:${maska};-webkit-mask-composite:xor;mask-composite:exclude"></div>
        <div class="ms-podlaha" style="left:${P}%;right:${P}%;top:${SH}%;bottom:0;background-image:url('${C.podlaha}');background-size:${400 / C.sl}% auto"></div>
        <div class="ms-cil" hidden></div>
        ${vse.map((k) => { const [w, d] = G.rozmer(k), m = G.misto(k, k.x, k.y, w, d);
          const pd = k.vyst && k.pad; let pataK = k.pata || 0;
          if (pd) { m.l -= pd.l * m.s; m.t -= pd.t * m.v; m.s *= 1 + pd.l + pd.r; m.v *= 1 + pd.t + (k.dole ? 0 : pd.b); pataK = (pataK + pd.b) / (1 + pd.t + pd.b); }
          const otoc = !k.stena && k.rot % 2 ? `max-width:${d / w * 100}%;max-height:${w / d * 100}%` : k.dole && pataK ? `max-height:${100 / (1 - pataK)}%;--pata:${pataK}` : "";
          const zi = k.otvor ? 3 : k.pl ? 1 : 10 + (k.z || 0);
          return `<div class="ms-kus${k.zrc ? " zrc" : ""}${k.dole ? " u-zdi" : ""}${k.otvor ? " vyrez" : ""}${k.pl ? " plochy" : ""}${S.vyber === k.klic && C.upravit ? " vybrany" : ""}" data-id="${esc(k.klic)}" title="${esc(k.n)}" style="z-index:${S.vyber === k.klic && C.upravit ? 9e5 : zi};left:${m.l}%;top:${m.t}%;width:${m.s}%;height:${m.v}%">
            ${S.vyber === k.klic && C.upravit ? `<i class="ms-uchop" title="Táhni pro zvětšení / zmenšení"></i>` : ""}<img class="r${k.stena ? 0 : k.rot % 4}" src="${esc(k.slozeno || k.src)}" alt="${esc(k.n)}" draggable="false" style="${otoc}"${k.nahrada ? ` data-nahrada="${esc(k.nahrada)}"` : ""}></div>`; }).join("")}`;
      pk.querySelectorAll("img[data-nahrada]").forEach((im) => im.addEventListener("error", () => { if (im.dataset.nahrada && im.src !== im.dataset.nahrada) { im.src = im.dataset.nahrada; im.dataset.nahrada = ""; } }, { once: false }));
      pk.querySelectorAll(".ms-kus").forEach(tahni);
      lista();
    }

    // ------------------------------------------------ plovoucí lišta nad vybraným kusem
    function lista() {
      const k = najdi(S.vyber);
      plovak.hidden = !(k && C.upravit); if (plovak.hidden) return;
      const dvoji = k.kat && k.kat.pod && k.kat.zed;
      plovak.innerHTML = `<div class="ms-pl-n"><b>${esc(k.n || (C.otvoryKat[k.typ] || [""])[0])}</b></div><div class="ms-pl-tl">
        ${!k.stena ? `<button data-t="otoc" title="Otočit o 90° (R)">⟳<small>Otočit</small></button>` : ""}
        ${!k.id ? `<button data-t="zrc" title="Překlopit (F)">⇋<small>Překlopit</small></button>` : ""}
        ${dvoji ? `<button data-t="prest" title="Přepnout obrázek: shora / zepředu">⇄<small>${k.pohled === "pod" ? "Zepředu" : "Shora"}</small></button>` : ""}
        ${k.ohen ? `<button data-t="ohen">${k.hori ? "💨<small>Uhasit</small>" : "🔥<small>Zapálit</small>"}</button>` : ""}
        ${(k.kat || {}).vyst ? `<button data-t="vyst">🛡<small>Vystavit</small></button>` : ""}
        ${k.id && !k.dvere ? `<button data-t="pryc" class="cerv">✕<small>Zazdít</small></button>` : ""}
        ${!k.id && C.onVynest ? `<button data-t="vynest" class="cerv">✕<small>Vynést</small></button>` : ""}</div>`;
      plovak.querySelectorAll("[data-t]").forEach((b) => b.onclick = (e) => { e.stopPropagation(); nastroj(b.dataset.t); });
      requestAnimationFrame(() => {
        const el = pk.querySelector(".ms-kus.vybrany>img") || pk.querySelector(".ms-kus.vybrany"); if (!el) { plovak.hidden = true; return; }
        const sc = root.getBoundingClientRect(), r = el.getBoundingClientRect(), p = plovak.getBoundingClientRect();
        let x = r.left + r.width / 2 - sc.left - p.width / 2, y = r.top - sc.top - p.height - 10;
        if (y < 4) y = r.bottom - sc.top + 22;
        plovak.style.left = Math.max(6, Math.min(sc.width - p.width - 6, x)) + "px"; plovak.style.top = y + "px";
      });
    }
    async function nastroj(t) {
      const k = najdi(S.vyber); if (!k) return;
      if (t === "otoc" && !k.stena) { k.rot = (k.rot + 1) % 4; const [w, d] = G.rozmer(k); k.x = Math.min(k.x, C.sl - w); k.y = Math.min(k.y, C.ra - d); }
      else if (t === "zrc") k.zrc = !k.zrc;
      else if (t === "prest") { const kam = k.pohled === "pod" ? "zed" : "pod", P = k.kat[kam];
        Object.assign(k, { pohled: kam, stena: kam === "zed", dole: kam === "zed" && !!k.kat.dole, pata: kam === "zed" ? P[3] || 0 : 0, w: P[1], d: P[2], rot: 0, x: 0,
          y: kam === "zed" && k.kat.dole ? C.zed - P[2] : 0, vyst: kam === "zed" ? k.kat.vyst || "" : "", slozeno: "", pad: null,
          src: C.img("domov/" + (kam === "pod" ? "nab2/" : "zed/") + P[0] + (k.ohen ? (k.hori ? "-hori" : "-vyhasla") : "")) });
        if (k.vyst) await slozit(k); }
      else if (t === "ohen") { await C.onOhen(k); return; }
      else if (t === "vyst") { vystavka(k); return; }
      else if (t === "pryc") { S.otvory = S.otvory.filter((o) => o !== k); S.vyber = ""; kresli(); await uloz({ stena: true, id: "x" }); return; }
      else if (t === "vynest") { await C.onVynest(k); return; }
      k.z = poradi++; kresli(); await uloz(k);
    }

    // ------------------------------------------------ tahání a velikost
    function roztahni(el, k) {
      const u = el.querySelector(".ms-uchop"); if (!u) return;
      u.addEventListener("pointerdown", (e) => {
        e.preventDefault(); e.stopPropagation();
        const bunka = pk.getBoundingClientRect().width / G.W, [w0, d0] = G.rozmer(k), sx = e.clientX, sy = e.clientY, pomer = d0 / w0;
        const maxW = k.stena ? Math.min(C.sl - k.x, (G.vyskaZdi - (G.jeDole(k) ? 0 : k.y)) / pomer) : Math.min(C.sl - k.x, (C.ra - k.y) / pomer, 8);
        const mv = (ev) => {
          const dx = (ev.clientX - sx) / bunka, dy = (ev.clientY - sy) / bunka;
          let nw = Math.max(0.3, Math.min(maxW, w0 + (Math.abs(dx) >= Math.abs(dy / pomer) ? dx : dy / pomer)));
          nw = Math.round(nw * 20) / 20; const nd = Math.round(nw * pomer * 100) / 100;
          if (k.stena || !(k.rot % 2)) { k.w = nw; k.d = nd; } else { k.d = nw; k.w = nd; }
          if (G.jeDole(k)) k.y = C.zed - k.d;
          kresli();
        };
        const up = () => { removeEventListener("pointermove", mv); removeEventListener("pointercancel", up); kresli(); uloz(k); };
        addEventListener("pointermove", mv); addEventListener("pointerup", up, { once: true }); addEventListener("pointercancel", up, { once: true });
      });
    }
    function tahni(el) {
      const k = najdi(el.dataset.id); if (!k) return;
      if (!C.upravit) { if (!k.otvor && !k.id) el.onclick = (e) => { e.stopPropagation(); C.onAkce(k, el); }; return; }
      roztahni(el, k);
      el.addEventListener("pointerdown", (e) => {
        if (e.button) return; e.preventDefault(); el.setPointerCapture(e.pointerId);
        const bunka = pk.getBoundingClientRect().width / G.W, [w, d] = G.rozmer(k), sx = e.clientX, sy = e.clientY, l0 = el.offsetLeft, t0 = el.offsetTop, cil = pk.querySelector(".ms-cil");
        let nx = k.x, ny = k.y, hnul = false;
        const mv = (ev) => {
          const dx = ev.clientX - sx, dy = ev.clientY - sy;
          if (!hnul && Math.abs(dx) + Math.abs(dy) < 5) return;
          if (!hnul) { hnul = true; el.classList.add("tahne"); cil.hidden = false; }
          el.style.left = l0 + dx + "px"; el.style.top = t0 + dy + "px";
          const kr = (v) => Math.round(v * 20) / 20;
          nx = Math.max(0, Math.min(C.sl - w, k.x + kr(dx / bunka)));
          const rv = k.stena ? bunka * STENA_V * (1 - G.ZED_OD) / C.zed : bunka;
          ny = G.jeDole(k) ? C.zed - d : Math.max(k.stena ? 0 : -G.nadPodlahou, Math.min((k.stena ? G.vyskaZdi : C.ra) - d, k.y + kr(dy / rv)));
          const m = G.misto(k, nx, ny, w, d); Object.assign(cil.style, { left: m.l + "%", top: m.t + "%", width: m.s + "%", height: m.v + "%" });
        };
        const up = () => {
          el.removeEventListener("pointermove", mv);
          if (!k.id) k.z = poradi++;
          if (!hnul) { S.vyber = S.vyber === k.klic ? "" : k.klic; kresli(); hlasVyber(); if (!k.id && S.vyber) uloz(k); return; }
          k.x = nx; k.y = ny; S.vyber = k.klic; kresli(); hlasVyber(); uloz(k);
        };
        el.addEventListener("pointermove", mv); el.addEventListener("pointerup", up, { once: true }); el.addEventListener("pointercancel", up, { once: true });
      });
    }
    const hlasVyber = () => C.onVyber && C.onVyber(S.vyber && !String(S.vyber).startsWith("o") ? S.vyber : "");
    pk.addEventListener("click", (e) => { if (C.upravit && !e.target.closest(".ms-kus") && S.vyber) { S.vyber = ""; kresli(); hlasVyber(); } });
    root.tabIndex = -1;
    root.addEventListener("keydown", (e) => { if (!C.upravit || !S.vyber || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
      if (e.key === "f" || e.key === "F") nastroj("zrc"); if (e.key === "r" || e.key === "R") nastroj("otoc"); });

    // ------------------------------------------------ výstavka: složení stojanu s předměty
    const nacti = (src) => new Promise((ok) => { const i = new Image(); i.crossOrigin = "anonymous"; i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
    const vecInfo = (n, dr) => { const t = typZbrane(n), z = ZASTUPCE[t]; return { n, s: C.vecSrc(n, dr), t, k: (dr === "zbrane" || dr === "luky") && z ? delka(n) / delka(z) : 1 }; };
    const typVeci = (V, v) => (V.typy[v && v.t] ? v.t : Object.keys(V.typy)[0]);
    function poloha(V, i, v, k) { const m = V.mista[i], T = V.typy[typVeci(V, v)]; if (!v) return { x: m.x, y: m.y != null ? m.y : 85, h: m.h != null ? Math.min(m.h, 60) : 40, r: 0, f: 1 };
      const p = { x: m.x + (T.dx || 0), y: m.y != null ? m.y : T.y, h: (m.h != null ? m.h : T.h) * (v.k || 1), r: T.r || 0, f: T.f ? -1 : 1 };   // police: každé místo má svou výšku
      const u = k && k.vlastni && k.vlastni[i];
      return u ? { x: p.x + (u.dx || 0), y: p.y + (u.dy || 0), h: p.h * (u.k || 1), r: p.r + (u.r || 0), f: u.f ? -p.f : p.f } : p; }
    async function slozit(k) {
      await nactiVyst(); const V = VYST[k.vyst]; if (!V) return;
      if (!(k.veci || []).some(Boolean)) { k.slozeno = ""; k.pad = null; return; }
      const zak = await nacti(k.src); if (!zak) return;
      const W = zak.naturalWidth, H = zak.naturalHeight, kusy = [];
      let x0 = 0, y0 = 0, x1 = W, y1 = H;
      for (let i = 0; i < V.mista.length; i++) { const n = k.veci[i]; if (!n) continue; const v = vecInfo(n, k.vyst);
        const im = await nacti(v.s); if (!im) continue; const m = poloha(V, i, v, k);
        const h = H * m.h / 100, w = h * im.naturalWidth / im.naturalHeight, cx = W * m.x / 100, cy = H * m.y / 100 - h / 2;
        const rr = Math.abs((m.r || 0) * Math.PI / 180), bw = Math.abs(w * Math.cos(rr)) + Math.abs(h * Math.sin(rr)), bh = Math.abs(w * Math.sin(rr)) + Math.abs(h * Math.cos(rr));
        x0 = Math.min(x0, cx - bw / 2); x1 = Math.max(x1, cx + bw / 2); y0 = Math.min(y0, cy - bh / 2); y1 = Math.max(y1, cy + bh / 2);
        kusy.push({ im, m, w, h, cx, cy, vr: (k.vlastni[i] || {}).vr || "" }); }
      const c = document.createElement("canvas"); c.width = Math.ceil(x1 - x0); c.height = Math.ceil(y1 - y0);
      const g = c.getContext("2d");
      const kk = (q) => { g.save(); g.translate(q.cx - x0, q.cy - y0); g.rotate((q.m.r || 0) * Math.PI / 180); g.shadowColor = "#0008"; g.shadowBlur = 6; g.shadowOffsetY = 3; g.scale(q.m.f || 1, 1); g.drawImage(q.im, -q.w / 2, -q.h / 2, q.w, q.h); g.restore(); };
      kusy.filter((q) => q.vr === "za").forEach(kk);
      g.drawImage(zak, -x0, -y0);
      kusy.filter((q) => !q.vr).forEach(kk);
      if (V.maska && kusy.some((q) => !q.vr)) { const mk = await nacti(C.img("domov/vyst/maska-" + k.vyst));
        if (mk) { const t = document.createElement("canvas"); t.width = W; t.height = H; const tg = t.getContext("2d"); tg.drawImage(zak, 0, 0); tg.globalCompositeOperation = "destination-in"; tg.drawImage(mk, 0, 0, W, H); g.drawImage(t, -x0, -y0); } }
      kusy.filter((q) => q.vr === "nad").forEach(kk);
      k.pad = { l: -x0 / W, t: -y0 / H, r: (x1 - W) / W, b: (y1 - H) / H };
      try { k.slozeno = c.toDataURL("image/webp", 0.9); } catch { k.slozeno = ""; k.pad = null; }
    }
    async function vystavka(k) {
      await nactiVyst(); const druh = k.vyst || (k.kat || {}).vyst, V = VYST[druh]; if (!V) return;
      const zsrc = k.vyst ? k.src : C.img("domov/zed/" + k.kat.zed[0]), kv = { ...k, vyst: druh };   // výstavka jde i u stojanu shora — ukáže se zepředu
      let vyb = Math.max(0, k.veci.findIndex((x) => !x)), uprava = false;
      while (k.veci.length < V.mista.length) k.veci.push(null);
      const zobraz = () => {
        const veci = k.veci.map((n) => n ? vecInfo(n, druh) : null);
        const pres = Math.max(0, ...V.mista.map((_, i) => poloha(V, i, veci[i], k).y / 100 - 1));
        const nad = Math.max(0, ...V.mista.map((_, i) => { const m = poloha(V, i, veci[i] || { k: 1 }, k); return (m.h - m.y) / 100; }));   // police: trofeje stojí nad deskou
        const hv = Math.round(Math.min(400 / (1 + pres + nad), 760 / Math.max(V.asp || 1, .4), innerHeight * .45));
        const u = k.vlastni[vyb], v = veci[vyb], mam = (C.vystavitelne()[druh] || []);
        zoom.hidden = false;
        zoom.innerHTML = `<div class="ms-zokno"><div class="ms-zhlava"><h3>${esc(k.n)} · ${k.veci.filter(Boolean).length} / ${V.mista.length}</h3>
            <span><button class="btn small${uprava ? " on" : ""}" data-z="upravit">✥ ${uprava ? "Hotovo" : "Upravit polohu"}</button> <button class="btn small" data-z="zavri">Zavřít</button></span></div>
          <div class="ms-vplocha" style="padding-bottom:${14 + pres * hv}px;padding-top:${14 + nad * hv}px"><div class="ms-vyst${uprava ? " uprava" : ""}" style="height:${hv}px"><img class="ms-vzak" src="${esc(zsrc)}" alt="" draggable="false">
            ${V.mista.map((_, i) => { const w = veci[i], m = poloha(V, i, w, k), vr = (k.vlastni[i] || {}).vr, zi = vr === "za" ? 1 : vr === "nad" ? 8 : 4;
              return `<div class="ms-vm${i === vyb ? " vyb" : ""}${w ? " plne" : ""}" data-i="${i}" style="z-index:${zi};left:${m.x}%;top:${m.y}%;height:${m.h}%;transform:translate(-50%,-100%) rotate(${m.r}deg)">${w ? `<img src="${esc(w.s)}" alt="${esc(w.n)}" title="${esc(w.n)}" draggable="false" style="transform:scaleX(${m.f})">` : `<em>${i + 1}</em>`}</div>`; }).join("")}
            ${V.maska ? `<img class="ms-vnad" src="${esc(zsrc)}" alt="" style="-webkit-mask-image:url('${C.img("domov/vyst/maska-" + druh)}');mask-image:url('${C.img("domov/vyst/maska-" + druh)}')">` : ""}</div></div>
          ${uprava ? `<div class="ms-vnastroje"><b>${esc(v ? v.n : "Vyber předmět")}</b>
              <button class="btn small" data-u="h-">− Menší</button><button class="btn small" data-u="h+">+ Větší</button><button class="btn small" data-u="r-">⟲</button><button class="btn small" data-u="r+">⟳</button>
              <button class="btn small" data-u="r180">↕ 180°</button><button class="btn small" data-u="f">⇋ Převrátit</button><button class="btn small" data-u="zpet" ${u ? "" : "disabled"}>↺ Výchozí</button>
              <span class="ms-vrstvy">Vrstva: <button class="btn small${u && u.vr === "za" ? " on" : ""}" data-u="v-za">Za stojanem</button><button class="btn small${!u || !u.vr ? " on" : ""}" data-u="v-">Normálně</button><button class="btn small${u && u.vr === "nad" ? " on" : ""}" data-u="v-nad">Přes stojan</button></span></div>
            <p class="muted small">Předmět posuneš tažením. Úprava platí jen pro tenhle předmět na tomhle stojanu.</p>`
          : `<p class="muted small">Vyber místo a pak předmět ze svého batohu. Klikem na plné místo předmět sundáš zpátky do batohu.</p>
            <div class="ms-vveci">${mam.map((n) => `<button class="opt" data-v="${esc(n)}"><img src="${esc(C.vecSrc(n, druh))}" alt=""><small>${esc(n)}</small></button>`).join("") || `<p class="muted">U sebe nemáš nic, co by sem patřilo.</p>`}</div>`}</div>`;
        const hot = async () => { zoom.hidden = true; if (k.vyst) await slozit(k); kresli(); };
        zoom.querySelector("[data-z=zavri]").onclick = hot;
        zoom.querySelector("[data-z=upravit]").onclick = () => { uprava = !uprava; if (uprava && !k.veci[vyb]) { const p = k.veci.findIndex(Boolean); if (p >= 0) vyb = p; } zobraz(); };
        zoom.querySelectorAll("[data-v]").forEach((b) => b.onclick = async () => { b.disabled = true;
          const r = await C.onVystav(k, vyb, b.dataset.v); if (!r) { b.disabled = false; return; }
          k.veci = r.veci; k.vlastni = r.vlastni || {}; while (k.veci.length < V.mista.length) k.veci.push(null);
          const dal = k.veci.findIndex((x) => !x); if (dal >= 0) vyb = dal; zobraz(); });
        let cekej = null;
        const uprav = (fn) => { if (!k.veci[vyb]) return; const x = k.vlastni[vyb] = { ...(k.vlastni[vyb] || {}) }; fn(x); zobraz();
          clearTimeout(cekej); const i = vyb; cekej = setTimeout(() => C.onVlastni(k, i, k.vlastni[i] || null), 500); };
        zoom.querySelectorAll("[data-u]").forEach((b) => b.onclick = () => { const c = b.dataset.u;
          if (c === "zpet") { delete k.vlastni[vyb]; zobraz(); C.onVlastni(k, vyb, null); return; }
          uprav((x) => { if (c === "h-") x.k = (x.k || 1) * 0.95; if (c === "h+") x.k = (x.k || 1) * 1.05; if (c === "r-") x.r = (x.r || 0) - 5; if (c === "r+") x.r = (x.r || 0) + 5;
            if (c === "r180") x.r = (x.r || 0) + 180; if (c === "f") x.f = x.f ? 0 : 1; if (c.startsWith("v-")) x.vr = c.slice(2); }); });
        const plocha = zoom.querySelector(".ms-vyst");
        plocha.querySelectorAll(".ms-vm").forEach((el) => { const i = +el.dataset.i;
          if (!uprava) { el.onclick = async () => { if (k.veci[i] && i === vyb) { const r = await C.onVystav(k, i, ""); if (r) { k.veci = r.veci; k.vlastni = r.vlastni || {}; while (k.veci.length < V.mista.length) k.veci.push(null); } } vyb = i; zobraz(); }; return; }
          el.onpointerdown = (e) => { e.preventDefault(); if (vyb !== i) { vyb = i; zobraz(); return; } if (!k.veci[i]) return;
            el.setPointerCapture(e.pointerId); const r = plocha.getBoundingClientRect(), sx = e.clientX, sy = e.clientY, x = k.vlastni[i] = { ...(k.vlastni[i] || {}) }, dx0 = x.dx || 0, dy0 = x.dy || 0;
            el.onpointermove = (ev) => { x.dx = Math.round((dx0 + (ev.clientX - sx) / r.width * 100) * 10) / 10; x.dy = Math.round((dy0 + (ev.clientY - sy) / r.height * 100) * 10) / 10;
              const m = poloha(V, i, vecInfo(k.veci[i], druh), k); el.style.left = m.x + "%"; el.style.top = m.y + "%"; };
            el.onpointerup = () => { el.onpointermove = null; zobraz(); C.onVlastni(k, i, k.vlastni[i]); }; };
          el.onwheel = (e) => { if (!k.veci[i]) return; e.preventDefault(); vyb = i; uprav((x) => { if (e.shiftKey) x.r = (x.r || 0) + (e.deltaY > 0 ? 2 : -2); else x.k = (x.k || 1) * (e.deltaY > 0 ? 0.97 : 1.03); }); };
        });
      };
      zobraz();
    }

    kresli();
    Promise.all(S.kusy.filter((k) => k.vyst && k.veci.some(Boolean)).map(slozit)).then(() => { if (S.kusy.some((k) => k.slozeno)) kresli(); });
    return { vystavka: (klic) => { const k = najdi(klic); if (k && (k.kat || {}).vyst) vystavka(k); }, pridejOtvor: (typ) => {
      const dv = (C.otvoryKat[typ] || [])[1] === "dvere";
      if (dv) { const st = S.otvory.find((o) => o.dvere); if (st) { st.typ = typ; S.vyber = st.id; kresli(); uloz({ stena: true, id: "x" }); return; } }
      const o = { typ, x: 0, y: dv ? C.zed - 3 : 0.5, w: 2, d: dv ? 3 : 2, stena: true, dvere: dv, id: "o" + Date.now() }; o.klic = o.id;
      S.otvory.push(o); S.vyber = o.id; kresli(); uloz({ stena: true, id: "x" }); } };
  }
  return { otevri, nactiVyst, slug };
})();
