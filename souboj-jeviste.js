/* Královské stezky — souboj na jevišti (1.0-3-76, koncept claude/13-koncept-souboj.md, návrh „Souboj na jevišti“).
   Jeviště z boku jako v Swords & Sandals: družina vlevo, nepřátelé vpravo, pole na jedné čáře.
   Pravidla počítá server — scéna jen přehrává kroky, které server poslal (m.anim.ev), a ukazuje ovládání u postavy na tahu.
   Postavy se nepřekreslují z boku: posouvají se po jevišti, nakloní se, skočí, a každá akce má vlastní efekt a zvuk.
   Zvuky: skutečné nahrávky CC0 (freesound.org, Kenney, OpenGameArt) v repu grafiky, složka zvuk/boj (autoři v AUTORI.md). */
"use strict";
(() => {
  const W = 1280;
  const IKON = {
    utok: '<path d="M19 5 9 15M15 5h4v4M7 13l4 4M5 19l3-3"/>',
    silny: '<path d="M6 21 16 8"/><path d="M12.5 4.5c3-1.5 6.5-.5 8 2.5l-5.5 3z"/><path d="M3 10l2 1M3 14h2.5"/>',
    vypad: '<path d="M8 12h13M17 8l4 4-4 4"/><path d="M3 8h3M2 12h3M3 16h3"/>',
    vystrel: '<path d="M6 3c7 3 7 15 0 18M6 3v18"/><path d="M4 12h16M17 9l3 3-3 3"/>',
    mirena: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="1.5"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>',
    kryti: '<path d="M12 3 5 6v6c0 4 3 7 7 9 4-2 7-5 7-9V6z"/>',
    uhyb: '<path d="M4 19c5 0 6-12 15-12"/><path d="M15 3.5 19 7l-4 3.5"/>',
    proti: '<path d="M10 4 4 6v5c0 3 2 6 6 8"/><path d="M13 12h8M18 9l3 3-3 3"/>',
    provokace: '<path d="M4 5h16v10H10l-5 4v-4H4z"/><path d="M12 7.5V11M12 13v.3"/>',
    zastraseni: '<path d="M6 9c0-3 2.7-5 6-5s6 2 6 5v3c0 1.5-1 2.5-2 3l-1 3H9l-1-3c-1-.5-2-1.5-2-3z"/><path d="M9.5 11.5h1.5M13 11.5h1.5M10 15.5h4"/>',
    odpocinek: '<path d="M3 9h11a3 3 0 1 0-3-3M3 13h15a3 3 0 1 1-3 3M3 17h6"/>',
    obvaz: '<rect x="3" y="8" width="18" height="8" rx="4" transform="rotate(-35 12 12)"/><path d="M10 12h4M12 10v4"/>',
    hrubost: '<path d="M12 21c-4 0-6-3-6-6 0-4 4-6 4-10 2 2 3 4 3 6 1-1 2-2 2-3 2 2 3 4 3 7 0 3-2 6-6 6z"/>',
    trefa: '<circle cx="11" cy="13" r="8"/><circle cx="11" cy="13" r="3.5"/><path d="M11 13 21 3M17 3h4v4"/>',
    noha: '<path d="M8 3v10l-3 4v3h13c0-2-2-3-4-3l-3-1V3"/><path d="M2 8h14M13 5l3 3-3 3"/>',
    koren: '<path d="M12 21v-8M12 13c-3 0-6-2-6-5a6 6 0 0 1 12 0c0 3-3 5-6 5z"/><path d="M12 21l-4 .5M12 21l4 .5M12 19l-3-1.5"/>',
    zastit: '<path d="M9 4 4 6v5c0 3 2 6 5 7 3-1 5-4 5-7V6z"/><circle cx="18.5" cy="8" r="2"/><path d="M15.5 20c0-3 1.5-5 3-5s3 2 3 5"/>',
    odvar: '<path d="M10 3h4M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3"/><path d="M7 15h10"/>',
    bylina: '<path d="M5 19C5 9 11 4 20 4c0 9-5 15-15 15z"/><path d="M5 19 14 10"/>',
    zaloha: '<path d="M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10z"/>',
    trik: '<path d="M8 14V7a1.5 1.5 0 0 1 3 0v4M11 11V5a1.5 1.5 0 0 1 3 0v6M14 11V7a1.5 1.5 0 0 1 3 0v7a6 6 0 0 1-6 6h-1a5 5 0 0 1-4-2l-3-4a1.5 1.5 0 0 1 2.5-1.5L8 15"/><path d="M20 3v.3M22 6v.3M18 2v.3"/>',
    krokL: '<path d="M15 5 8 12l7 7"/>', krokP: '<path d="M9 5l7 7-7 7"/>', swap: '<path d="M4 8h15l-3-3M20 16H5l3 3"/>',
    nuz: '<path d="M3 21 15 9l3 3L6 24"/><path d="M15 9l4-6 2 2-6 4"/>',
    drtivy: '<path d="M12 2v5M12 17v5M2 12h5M17 12h5M5 5l3.5 3.5M15.5 15.5 19 19M19 5l-3.5 3.5M8.5 15.5 5 19"/><circle cx="12" cy="12" r="2.5"/>',
    rev: '<path d="M4 9h3l5-4v14l-5-4H4z"/><path d="M15 9a4 4 0 0 1 0 6M17.5 6.5a8 8 0 0 1 0 11M20 4a12 12 0 0 1 0 16"/>',
    kousnuti: '<path d="M3 8c3-3 15-3 18 0l-2 3H5z"/><path d="M5 11l2 3 2-3 2 3 2-3 2 3 2-3 2 3"/><path d="M3 16c3 3 15 3 18 0"/>',
    ruka: '<path d="M7 11V6a1.5 1.5 0 0 1 3 0v5M10 10V4.5a1.5 1.5 0 0 1 3 0V10M13 10V5.5a1.5 1.5 0 0 1 3 0V12M16 11a1.5 1.5 0 0 1 3 0v3a7 7 0 0 1-7 7h-1a6 6 0 0 1-5-3l-2.5-4a1.5 1.5 0 0 1 2.6-1.5L7 14"/>',
    lektvar: '<path d="M9 2h6M10 2v4a6 6 0 1 0 4 0V2"/><path d="M7 14h10"/>',
    zpomalen: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>', odkryt: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
    skokL: '<path d="M20 19c-2-9-8-12-14-9"/><path d="M9 6 5 10l4 3"/><path d="M14 21h8"/>', skokP: '<path d="M4 19c2-9 8-12 14-9"/><path d="M15 6l4 4-4 3"/><path d="M2 21h8"/>',
    hvezda: '<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>',
    // 1.1-12: útoky původů
    stit: '<path d="M12 3 5 6v6c0 4 3 7 7 9 4-2 7-5 7-9V6z"/><path d="M19 9l3-1M19 12h3M19 15l3 1"/>',
    nerv: '<path d="M4 20 14 10"/><path d="M14 10l4-4 2 2-4 4z"/><path d="M6 6c2 0 2 2 4 2M3 10c2 0 2 2 4 2M14 17c0 2 2 2 2 4M18 14c0 2 2 2 2 4"/>',
    finta: '<path d="M7 4c-2 3-2 6 0 9M12 4c-2 3-2 6 0 9"/><path d="M15 6l5 5-5 5"/><path d="M9 20h6"/>',
    posmesek: '<path d="M9 18V6l10-2v12"/><circle cx="7" cy="18" r="2.5"/><circle cx="17" cy="16" r="2.5"/><path d="M3 4 7 8"/>',
    zvukZap: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>', zvukVyp: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9l5 6M21 9l-5 6"/>',
    utek: '<path d="M13 4a2 2 0 1 0 0 .1M10 21l3-6-3-3 2-4 4 3h3M7 12l2-4 3 1M6 21l3-6"/>', brasna: '<path d="M4 8h16v12H4zM9 8V5h6v3M4 13h16"/>',
    znacka: '<circle cx="12" cy="12" r="8"/><path d="M12 4v16M4 12h16"/>', ruka2: '<path d="M8 13V5a1.5 1.5 0 0 1 3 0v6"/>',
  };
  const svg = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true">${IKON[k] || IKON.hvezda}</svg>`;
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

  // ------------------------------------------------------------------ zvuk ----
  const ZV = { svih: ["svih-1", "svih-2", "svih-3", "svih-4"], rez: ["rez-1"], uder: ["uder-1", "uder-2"], tezky: ["tezky-1", "tezky-2"], zem: ["zem-1", "zem-2"],
    kameni: ["kameni"], kov: ["kov-1", "kov-2", "kov-3", "kov-4", "mec-1", "mec-2", "mec-3", "mec-4"], plat: ["plat"], vedle: ["vedle-1", "vedle-2"], tetiva: ["tetiva-1"],
    sipDrevo: ["sip-drevo"], sipTelo: ["sip-telo"], nuz: ["nuz-1", "nuz-2"], vrceni: ["vrceni-1", "vrceni-2", "vrceni-3", "vrceni-4"], vyti: ["vyti"], rev: ["rev"],
    smich: ["smich-1", "smich-2"], pad: ["pad", "pad-2"], kuze: ["kuze"], krok: ["krok-1", "krok-2", "krok-3", "krok-4"], rytir: ["rytir-1", "rytir-2"], vlkutok: ["vlkutok-1", "vlkutok-2", "vlkutok-3", "vlkutok-4", "vlkutok-5"],
    cvak: ["cvak-1", "cvak-2", "cvak-3"], trhani: ["trhani"], tlapy: ["tlapy-1", "tlapy-2"], funeni: ["funeni"], stit: ["stit"],
    dech: ["dech"], zatka: ["zatka"], latka: ["latka-1", "latka-2"], tasit: ["tasit"], retez: ["retez"], praska: ["drevo-praska"], vrzani: ["vrzani"], stin: ["stin"],
    muzbol: ["muzbol-1", "muzbol-2", "muzbol-3", "muzbol-4", "muzbol-5"], zenabol: ["zenabol-1", "zenabol-2"], vlkbol: ["vlkbol-1", "vlkbol-2", "vlkbol-3", "vlkbol-4"],
    muzsmrt: ["muzsmrt"], zenasmrt: ["zenasmrt"], vlksmrt: ["vlksmrt"], piti: ["piti"], sklo2: ["sklo2"], listi: ["listi"], stitdrevo: ["stitdrevo-1", "stitdrevo-2"],
    roh: ["roh"], ohen2: ["ohen"], uhyb: ["uhyb-1", "uhyb-2"], vitez: ["vitez"], pisek2: ["pisek"],
    // 1.1-8 (Pavel: „nahraď umělé zvuky skutečnými, krytí ať je bouchání do štítu“): nahrávky Kenney RPG Audio a Impact Sounds (CC0)
    chuze: ["chuze-1", "chuze-2", "chuze-3", "chuze-4"], chuzetezka: ["chuzetezka-1", "chuzetezka-2"], stitbuch: ["stitbuch-1", "stitbuch-2", "stitbuch-3"],
    stitzasah: ["stitzasah-1", "stitzasah-2", "stitzasah-3", "stitzasah-4"], plech: ["plech-1", "plech-2", "plech-3", "plech-4"], rana: ["rana-1", "rana-2", "rana-3", "rana-4"] };
  // 1.0-3-79 (Pavel: „kanec štěká a vrčí jak pes“): každé zvíře má svůj hlas – útok, bolest, smrt, bojový pokřik
  const ZVSADY = { kanecutok: 5, kanecbol: 4, kanecsmrt: 1, medvedutok: 3, medvedbol: 2, medvedsmrt: 1, medvedrev: 1, krysa: 4, krysabol: 1, netopyr: 3,
    pesutok: 4, kocka: 4, kockasmrt: 1, liska: 4, sokol: 4, havran: 3, sova: 3, sovakrik: 1, jelen: 1, muflon: 1, bazant: 1 };
  Object.entries(ZVSADY).forEach(([k, n]) => { ZV[k] = Array.from({ length: n }, (_, i) => k + "-" + (i + 1)); });
  const DRUHY = {
    vlk: { utok: "vlkutok", bol: "vlkbol", smrt: "vlksmrt", rev: "vyti", krik: "AÚÚÚ!" },
    kanec: { utok: "kanecutok", bol: "kanecbol", smrt: "kanecsmrt", rev: "kanecutok", krik: "CHRÓÓ!" },
    medved: { utok: "medvedutok", bol: "medvedbol", smrt: "medvedsmrt", rev: "medvedrev", krik: "RRRAAA!" },
    krysa: { utok: "krysa", bol: "krysabol", smrt: "krysa", rev: "krysa", krik: "PÍÍÍ!" },
    netopyr: { utok: "netopyr", bol: "netopyr", smrt: "netopyr", rev: "netopyr", krik: "ÍÍÍ!" },
    pes: { utok: "pesutok", bol: "vlkbol", smrt: "vlksmrt", rev: "pesutok", krik: "HAF!" },
    kocka: { utok: "kocka", bol: "kocka", smrt: "kockasmrt", rev: "kocka", krik: "SSSS!" },
    fretka: { utok: "kocka", bol: "krysabol", smrt: "krysa", rev: "krysa", krik: "SSSS!", rate: 1.35 },
    liska: { utok: "liska", bol: "liska", smrt: "liska", rev: "liska", krik: "AÁÁ!" },
    sokol: { utok: "sokol", bol: "sokol", smrt: "sokol", rev: "sokol", krik: "KÍÍ!" },
    havran: { utok: "havran", bol: "havran", smrt: "havran", rev: "havran", krik: "KRÁ!" },
    sova: { utok: "sova", bol: "sovakrik", smrt: "sovakrik", rev: "sovakrik", krik: "HÚ!" },
    // výpravy kraje (Pavel: „ať zas muflonovi neříkáme medvěde“) – každá zvěř svůj hlas a pokřik
    jelen: { utok: "jelen", bol: "jelen", smrt: "jelen", rev: "jelen", krik: "BÖÖÖ!", rate: 1 },
    srnec: { utok: "jelen", bol: "jelen", smrt: "jelen", rev: "jelen", krik: "BÄ! BÄ!", rate: 1.3 },
    muflon: { utok: "muflon", bol: "muflon", smrt: "muflon", rev: "muflon", krik: "MÉÉÉ!" },
    zajic: { utok: "krysa", bol: "krysabol", smrt: "krysa", rev: "krysa", krik: "(piští)", rate: .8 },
    bazant: { utok: "bazant", bol: "bazant", smrt: "bazant", rev: "bazant", krik: "KÓK-KÓK!" } };
  const druhJmena = (n) => /divoč|kanec|kanc/i.test(n) ? "kanec" : /medvěd/i.test(n) ? "medved" : /krys/i.test(n) ? "krysa" : /netopýr/i.test(n) ? "netopyr"
    : /pes\b|psi|psisk/i.test(n) ? "pes" : /lišk/i.test(n) ? "liska" : /koč/i.test(n) ? "kocka" : /fretk/i.test(n) ? "fretka" : /sokol/i.test(n) ? "sokol"
    : /havran/i.test(n) ? "havran" : /sov/i.test(n) ? "sova" : /jelen/i.test(n) ? "jelen" : /srn/i.test(n) ? "srnec" : /muflon/i.test(n) ? "muflon"
    : /zají|zajíc/i.test(n) ? "zajic" : /bažant/i.test(n) ? "bazant" : "vlk";
  // 1.1-47 (Pavel: „zvuk divočáka je zkreslenej a robotickej“): jeden útok spouštěl hlas zvířete dvakrát naráz (výmach i vrčení) –
  // dvě kopie téhož vzorku s malinko jinou rychlostí zněly jako robot (fázování). Stejné zvíře teď v jednu chvíli zazní jen jednou.
  const HLAS_PAUZA = 650, hlasNaposled = {};
  const hlas = (u, co, o = {}) => {
    const druh = (u && u.druh) || "vlk", d = DRUHY[druh] || DRUHY.vlk, klic = druh + ":" + (u && (u.id || u.jm) || "");
    const ted = performance.now() + (o.za || 0);
    if (co !== "smrt" && ted - (hlasNaposled[klic] || -1e9) < HLAS_PAUZA) return;
    hlasNaposled[klic] = ted;
    hraj(d[co], { ...o, rate: (o.rate || 1) * (d.rate || 1) });
  };
  let AC = null, MG = null, BASE = "zvuk/boj/"; const BUF = {};
  const hlasitost = () => { const V = (window.Zvuk && window.Zvuk.V) || {}; return (V.on === false ? 0 : V.master ?? .8) * (V.off_boj ? 0 : V.boj ?? .8); };
  function zvukInit() {
    if (AC) { if (AC.state === "suspended") AC.resume(); return; }
    try { AC = new (window.AudioContext || window.webkitAudioContext)(); MG = AC.createGain(); MG.gain.value = hlasitost(); MG.connect(AC.destination); } catch { return; }
    new Set(Object.values(ZV).flat()).forEach((n) => fetch(BASE + n + ".mp3").then((r) => r.arrayBuffer()).then((b) => AC.decodeAudioData(b)).then((d) => { BUF[n] = d; }).catch(() => {}));
  }
  function hraj(k, o = {}) {
    if (!AC) return; MG.gain.value = hlasitost(); if (!MG.gain.value) return;
    const v = ZV[k]; if (!v) return; const b = BUF[v[Math.floor(Math.random() * v.length)]]; if (!b) return;
    if (AC.state === "suspended") AC.resume();
    const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = b; s.playbackRate.value = (o.rate || 1) * (.95 + Math.random() * .1); g.gain.value = o.vol ?? .8;
    s.connect(g); g.connect(MG); s.start(AC.currentTime + (o.za || 0) / 1000);
  }
  let ZDROJ = null, ZDROJ_CIL = null;   // kdo právě jedná – zvíře útočí zvířecími zvuky, ne zbraní
  const VLK_ZVUK = { svist: "vlkUtok", tezky: "vlkUtok", zasah: "kousnuti", uder: "kousnutiTezke", kov: "kousnuti", vedle: "cvak", kameni: "zem", krok: "tlapy" };
  function zvuk(druh) {
    if (ZDROJ && ZDROJ.druh && VLK_ZVUK[druh]) druh = VLK_ZVUK[druh];
    ({ bolest: () => { const t = ZDROJ_CIL; if (t && t.druh) hlas(t, "bol", { vol: .75 }); else hraj(t && t.zena ? "zenabol" : "muzbol", { vol: .75 }); },
      smrt: () => { const t = ZDROJ_CIL; if (t && t.druh) hlas(t, "smrt", { vol: .85 }); else hraj(t && t.zena ? "zenasmrt" : "muzsmrt", { vol: .85 }); },
      piti: () => hraj("piti"), sklo: () => hraj("sklo2", { vol: .7 }), listi: () => hraj("listi", { vol: .7 }), stitdrevo: () => { hraj("stitzasah"); hraj("stitdrevo", { vol: .4 }); },
      roh: () => hraj("roh", { vol: .9 }), ohen: () => hraj("ohen2"), uhyb: () => hraj("uhyb"), tasit: () => hraj("tasit", { vol: .8 }), vitez: () => hraj("vitez", { vol: .8 }),
      pisek: () => { hraj("pisek2"); hraj("vedle", { vol: .4 }); },
      svist: () => hraj("svih"), tezky: () => hraj("svih", { rate: .72, vol: 1 }), zasah: () => { hraj("rez", { vol: .7 }); hraj("uder", { za: 20 }); },
      kov: () => { hraj("kov"); hraj("plech", { vol: .55, za: 15 }); }, uder: () => { hraj("rana"); hraj("tezky", { vol: .6 }); hraj("zem", { za: 40, vol: .7 }); }, vedle: () => hraj("vedle", { vol: .6 }),
      tetiva: () => hraj("tetiva"), sipTelo: () => hraj("sipTelo"), sipVedle: () => hraj("sipDrevo"),
      hod: () => hraj("nuz"), vrcet: () => (ZDROJ && ZDROJ.druh && ZDROJ.druh !== "vlk" ? hlas(ZDROJ, "utok", { vol: .7 }) : hraj("vrceni", { vol: .9 })), vyti: () => hlas(ZDROJ, "rev", { vol: .9 }), rev: () => hraj("rev", { vol: 1 }),
      posmech: () => hraj("smich"), pad: () => { hraj("pad"); hraj("kuze", { za: 120 }); },
      krok: () => hraj("chuze", { vol: .85 }), krokTezky: () => hraj("chuzetezka", { vol: .9 }),
      tlapy: () => { if (ZDROJ && ZDROJ.letec) { hraj("latka", { vol: .6, rate: 1.6 }); return; } hraj("tlapy", { vol: .9 }); if (Math.random() < .5) hraj("funeni", { vol: .5, za: 150 }); },
      vlkUtok: () => hlas(ZDROJ, "utok"), cvak: () => hraj("cvak", { vol: .9 }), zem: () => hraj("zem"),
      kousnuti: () => { hraj("cvak"); hraj("trhani", { za: 40, vol: .7 }); }, kousnutiTezke: () => { hraj("cvak"); hraj("trhani", { za: 30 }); hraj("zem", { za: 60, vol: .6 }); },
      stit: () => hraj("stitbuch", { vol: .95 }), dech: () => hraj("dech"), leceni: () => hraj("zatka", { vol: .6 }), latka: () => hraj("latka"),
      retez: () => hraj("retez"), koren: () => { hraj("praska"); hraj("vrzani", { za: 150 }); }, kameni: () => hraj("kameni"),
      stin: () => { hraj("stin"); hraj("tasit", { za: 250, vol: .6 }); } })[druh]?.();
  }

  // 1.1-12: pěvcovy posměšky; nástroj na scéně hraje přes window.Hudba (hudba.js), když je načtená
  const POSMESKY = ["Tancuj, medvěde, tancuj!", "Na tebe složím písničku – smutnou!", "Hraješ jak kulhavá kobyla!", "Ha! Mineš i stodolu!", "Mám pro tebe šlágr: Utíkej!"];
  const hrajNastroj = (k) => { try { window.Hudba && window.Hudba.akord && window.Hudba.akord(k); } catch { /* bez hudby */ } };
  const NADAVKY = ["Pojď blíž, ty smradlavej kozle!", "Moje bába tluče líp!", "To je všecko, co umíš?", "Utíkej domů za mámou!", "Ani prase bys nezapích!", "Šlapeš jak stará kobyla!"];
  // 1.0-3-113 (Pavel: „na krysu postava volá pojď sem vlčku, zvířata dělají pchá“): provokace podle druhu zvířete
  const NADAVKY_ZVIRE = {
    vlk: ["Hej, prašivče! Ke mně!", "Pojď sem, vlčku!", "Kušnu, ty šedivá bestie!"],
    pes: ["Hej, psisko! Ke mně!", "Kušnu, ty hladovej oříšku!", "Pojď sem, ty vořechu!"],
    kanec: ["Pojď, ty čuníku!", "Hej, štětináči! Tady!", "Na mě, ty divoká svině!"],
    medved: ["Pojď sem, ty chlupatej pecho!", "Hej, brumle! Tady jsem!", "Na mě, ty líná kožešino!"],
    krysa: ["Pojď sem, ty potkane!", "Hej, ocasatá havěti!", "Ke mně, ty sklepní myšáku!"],
    netopyr: ["Slez sem, ty kožená mucho!", "Hej, ty noční pištivče!"],
    kocka: ["Čiči… tady, ty mrcho!", "Pojď, ty prskavá kočko!"],
    fretka: ["Pojď sem, ty smradlavá lasice!", "Hej, ty kunovitej zloději!"],
    liska: ["Pojď, ty zrzavá potvoro!", "Hej, lišáku! Tady jsem!"],
    sokol: ["Slétni sem, ty pernatej zloději!", "Hej, ptáku! Tady!"],
    havran: ["Pojď sem, ty černej krákoro!", "Hej, ty šibeniční ptáku!"],
    sova: ["Slétni sem, ty houkalko!", "Hej, ty kulatá hlavo!"],
    jelen: ["Pojď, ty paroháči!", "Hej, korunáči! Tady jsem!", "Sklop ty větve, jeleně!"],
    srnec: ["Hej, ty skokane! Ke mně!", "Pojď sem, ty srnčí kůzle!"],
    muflon: ["Pojď sem, ty kudrnatej berane!", "Hej, ty zatočenej rohu!", "Na mě, ty skalní ovce!"],
    zajic: ["Hej, ušáku! Tady!", "Pojď, ty utíkavej zajíci!"],
    bazant: ["Pojď sem, ty pestrej kohoute!", "Hej, pernatá pečínko!"] };
  // výpravy kraje: lidé podle řemesla – posměšek i odpověď sedí k tomu, kdo to je
  const NADAVKY_LIDE = [
    [/pytlák/i, ["Hej, pytláku! Ukradenej zajíc ti tě nespasí!", "Šibenice už má pro tebe smyčku, pytláku!", "Ty bys netrefil ani kozu v chlévě!"], ["Tebe stáhnu jak srnu!", "Pán les nehlídá — já jo!"], "(dál napíná tětivu)"],
    [/hajn|(?<!vrchní )lovčí/i, ["Hajnej, co nehlídá les, jen kapsu!", "Pojď, ty panskej psíku!", "Jdi radši počítat šišky!"], ["Za tohle tě pověsím na buk!", "V mém lese se štěkat nebude!"], "Les má čas. Já taky."],
    [/žoldnéř|hejtman/i, ["Za kolik grošů umíráš, žoldáku?", "Prodaná duše, pojď blíž!", "Tvůj hejtman tě prodá za soudek piva!"], ["Za tvou hlavu mi zaplatí dvakrát!", "Platí mi za to, abych tě zabil!"], "Zaplať, a budu tě poslouchat."],
    [/vykradač|hrobník/i, ["Hrabeš v hrobech, hyeno? Pojď hrabat sem!", "Mrtví tě proklejou, zloději!", "Tobě už jámu nikdo kopat nebude!"], ["Vykopu jámu i pro tebe!", "Další do kostnice!"], "(dál hrabe)"],
    [/honák/i, ["Hej, voláku! Ztratil jsi stádo?", "Jdi honit krávy, ne mě!", "Smrdíš jak chlív, honáku!"], ["Seřežu tě jak telátko!", "Bič na tebe!"], "(práskne bičem do vzduchu)"],
    [/hastrman/i, ["Hastrmane falešnej, kde máš zelenej kabát?", "Hrnečky s dušičkama? Spíš s groši!", "Pojď z vody, ty mokrá žábo!"], ["Do bahna s tebou!", "Tvou duši do hrnečku!"], "(jen pleskne vodou)"],
    [/kameník/i, ["Máš hlavu tvrdší než tvý šutry!", "Kameníku, vytesej si náhrobek!"], ["Rozdrtím tě jak štěrk!", "Kámen na kámen!"], "(dál tluče do kamene)"],
    [/převozník/i, ["Kolik bereš za převoz do pekla?", "Pojď, ty říční kryso!"], ["Na druhej břeh už nedojdeš!", "Utopím tě u brodu!"], "Převážím jen za groš."],
    [/rybí|šupina/i, ["Kolik kaprů jsi dneska ukradl, šupino?", "Smrdíš rybinou až sem!", "Pojď, ty rybničná pijavice!"], ["Vykuchám tě jak kapra!", "Do sítě s tebou!"], "(dál zašívá síť)"],
    [/biřic|vrchní lovčí/i, ["Biřici, kolik ti platí za ohnutá záda?", "Jdi hlídat šatlavu, ne mě!"], ["Ve jménu pána — stůj!", "Půjdeš se mnou do šatlavy!"], "Zákon má čas. Počká na tebe."],
    [/pašerák|zloděj|výběrčí/i, ["Kolik jsi dneska komu ukradl?", "Pověsí tě se vším, co jsi nakradl!", "Tvý groše smrdí, zloději!"], ["Tvůj měšec bude můj!", "Ještě slovo a máš nůž v žebrech!"], "Mluv si. Mě zajímá jen tvůj měšec."],
    [/stříbrník|rudn|hledač|havíř/i, ["Hrabeš rudu jak krtek!", "Pojď, ty podzemní myšáku!", "Ze stříbra se nenajíš, hlupáku!"], ["Zasypu tě v šachtě!", "Kdo kope, ten se nebojí!"], "(dál přebírá rudu)"],
    [/kastelán|žalářník|sklepmistr/i, ["Klíče máš, rozum ne!", "Pán tě drží na řetězu jak psa!", "Vězníky hlídáš, sebe neuhlídáš!"], ["Do hladomorny s tebou!", "Do želez tě dám!"], "Ve sklepě je dost místa i pro tebe."],
    [/lapk|zbojník|ničema/i, ["Lapko, tvoje kumpány už věšej!", "Pojď blíž, ty lesní vši!"], ["Tebe oberu do košile!", "Kudla tě naučí!"], "Pchá."],
  ];
  const lide = (t) => { const n = (t && (t.cele || t.jm)) || ""; return NADAVKY_LIDE.find(([re]) => re.test(n)); };
  const jeZvire = (t) => !!(t && (t.vlk || t.letec));
  const NEVSIMA = { krysa: "(čmuchá dál)", netopyr: "(krouží dál)", kocka: "(olizuje si tlapu)", liska: "(ani neotočí čenich)", sokol: "(ignoruje tě)",
    havran: "(ignoruje tě)", sova: "(ignoruje tě)", medved: "(ani se neotočí)", kanec: "(rýpe dál)",
    jelen: "(troubí do lesa)", srnec: "(stříhá ušima)", muflon: "(škrábe kopytem)", zajic: "(hryže dál)", bazant: "(zobe dál)" };
  const LETCI = /netopýr|havran|vrán|sov[ay]?\b|sokol|jestřáb|orel|supí|výr\b/i;   // 1.0-3-118: nepřátelé, kteří létají
  const CTYRNOZEC = /vlk|vlč|divoč|kanec|medvěd|krys|netopýr|pes\b|psi|lišk|smečk|jelen|rys|kůň|býk|kanc|kočk|muflon|srn|zají|bažant/i;   // vlákno A: divoká kočka
  const TEZKY = /žoldnéř|rytíř|zbrojnoš|biřic|strážn|pán|hejtman|kapitán/i;
  // Obrázky nepřátel, které hledí doprava (ven z bojiště) — otočí se, aby hleděly na družinu. Zvěř je kreslená z boku hlavou vlevo.
  const HLEDI_VPRAVO = /zbojník|zbojnik|lapka|uhersk|žoldnéř|zoldner/i;

  // ------------------------------------------------------------------ scéna ----
  function vytvor(host, opt) {
    // Pavel: na mobilu na výšku je jeviště vyšší a postavy větší (vyplní displej) – výška plátna a zem se mění, šířka zůstává
    let H = 720, ZEM = 640, PMER = 1.35, PMER_R = null;   // Pavel 8. 12.: „souboj permoníků“ – na PC postavy větší vůči pozadí
    const root = document.createElement("div"); root.className = "jev";
    root.innerHTML = `<canvas width="${W}" height="${H}"></canvas><div class="jev-menu"></div>
      <div class="jev-ovl"><button type="button" class="jev-ib" data-zvuk title="Hlasitost boje" aria-label="Hlasitost boje"></button>
      <div class="jev-zv" hidden><b>Zvuk boje</b><label>Hlasitost <span></span></label><input type="range" min="0" max="100" step="5" aria-label="Hlasitost boje"><button type="button" class="jev-ztlum"></button></div></div>`;
    host.append(root);
    const cv = root.querySelector("canvas"), c = cv.getContext("2d"), menuEl = root.querySelector(".jev-menu");
    BASE = opt.zvukBase || BASE;
    let U = [], POLI = 9, poradi = [], tah = -1, kolo = 0, vybrano = null, hrac = false, anim = false, zivy = true, ST = null, ja = null, seq = null;
    const FX = [], CAST = [], TW = [], cam = { shake: 0, zoom: 1, zx: 640, zy: 400 };
    let hover = null, UIS = 1, PASKA = 0, ZMRAZ = 0, BLESK = 0, pozadi = null, posl = performance.now();
    const slotX = (s) => 98 + s * (1084 / (POLI - 1));
    const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
    const r = (n) => 1 + Math.floor(Math.random() * n);
    const IMGS = new Map();
    const obr = (u) => {
      if (u.strana === "d" && !u.pet) {   // 1.0-3-85 (Pavel: „místo postavy černý ovál“): než se složí nový obrázek (změna výbavy), drží se ten předchozí
        const im = opt.obrazHrdiny ? opt.obrazHrdiny(u.uid) : null;
        if (im) u.posl = im;
        return im || u.posl || null;
      }
      if (!u.src) return null;
      if (typeof u.src !== "string") return u.src.width ? u.src : null;       // kolbiště: soupeř je složená postava (plátno)
      let im = IMGS.get(u.src); if (!im) { im = new Image(); im.crossOrigin = "anonymous"; im.src = u.src; IMGS.set(u.src, im); }
      return im.complete && im.naturalWidth ? im : null;
    };
    const rozmer = (im) => [im.naturalWidth || im.width, im.naturalHeight || im.height];

    // ---------------- tweeny a efekty (z návrhu) ----------------
    const tween = (ms, fn) => new Promise((ok) => TW.push({ t0: performance.now(), d: ms, fn, ok }));
    const ease = (t) => 1 - Math.pow(1 - t, 3), easeIn = (t) => t * t;
    const cast = (o) => CAST.push({ zivot: 0, max: 600, vx: 0, vy: 0, g: 0, vel: 4, barva: "#fff", typ: "kruh", rot: 0, vr: 0, a: 1, ...o });
    function vybuch(x, y, n, barva, sila = 1, typ = "jiskra") {
      for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = (2 + Math.random() * 6) * sila;
        cast({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, g: .25, barva, typ, vel: 2 + Math.random() * 3, max: 350 + Math.random() * 300 }); }
    }
    const prach = (x, n = 14, barva = "#b79a72") => { for (let i = 0; i < n; i++) cast({ x: x + (Math.random() - .5) * 60, y: ZEM - 4, vx: (Math.random() - .5) * 5, vy: -Math.random() * 2.5, g: -.01, barva, typ: "mrak", vel: 10 + Math.random() * 16, max: 700 + Math.random() * 400, a: .5 }); };
    const hlava = (u) => ZEM - u.vys * u.sy + u.yo - (u.letec ? 150 : 0);   // 1.0-3-118: letci (netopýr, pták) jsou ve vzduchu – zásahy míří k nim
    const stred = (u) => ZEM - u.vys * .55 + u.yo - (u.letec ? 150 : 0);
    const smer = (u) => u.dir || (u.strana === "d" ? 1 : -1);
    const cislo = (t, text, barva, vel = 46) => FX.push({ typ: "cislo", x: t.x + (Math.random() - .5) * 30, y: hlava(t) - 10, text, barva, vel, zivot: 0, max: 1300 });
    const bublina = (u, text, barva = "#f3e7cc", max = 1800) => FX.push({ typ: "bublina", u, text, barva, zivot: 0, max: Math.max(max + 1200, 2600 + String(text).length * 85) });
    const vlna = (x, y, barva, rr = 160, sirka = 10, max = 600) => FX.push({ typ: "vlna", x, y, r: rr, barva, sirka, zivot: 0, max });
    const seknuti = (t, barva, vel = 1) => FX.push({ typ: "sek", x: t.x, y: stred(t) - 20, r: 95 * vel, smer: -smer(t), barva, sirka: 14 * vel, zivot: 0, max: 380 });
    const kousnuti = (t) => FX.push({ typ: "drapy", x: t.x, y: stred(t) - 10, zivot: 0, max: 600 });
    // 1.1-0 (Pavel: „ať má všechno pěkný propracovaný efekt“): smrštění a natažení postavy, stopa duchů, dopad s pérováním
    const zpetE = (t) => { const k = 1.7; return 1 + (k + 1) * Math.pow(t - 1, 3) + k * Math.pow(t - 1, 2); };
    function stopa(u, modry = false) {   // duch = snímek postavy v daném okamžiku (poloha, náklon, smrštění)
      const ted = performance.now(); if (ted - (u.stopaT || 0) < 30) return; u.stopaT = ted;
      FX.push({ typ: "duch2", u, x: u.x, yo: u.yo, lean: u.lean, sx: u.sx, sy: u.sy, modry, zivot: 0, max: 320 });
    }
    async function pruzina(u, sila = 1, ms = 260) {   // dopad: přikrčit a vypružit
      await tween(ms, (p) => { const k = Math.sin(p * Math.PI) * (1 - p * .4); u.sy = 1 - .1 * sila * k; u.sx = 1 + .08 * sila * k; }); u.sy = 1; u.sx = 1;
    }
    async function presun(u, slot, ms = 420, skok = 0) {
      if (slot == null || slot === u.slot) return;
      const x0 = u.x, x1 = slotX(slot), kam = Math.sign(x1 - x0); u.slot = slot; ZDROJ = u; zvuk(u.vlk ? "tlapy" : u.tezky ? "krokTezky" : "krok");
      if (skok > 40) await tween(150, (p) => { u.sy = 1 - .12 * ease(p); u.sx = 1 + .08 * ease(p); });   // odraz
      let kr = 0; await tween(ms, (p) => { const e = ease(p); u.x = x0 + (x1 - x0) * e; if (p - kr > .25 && !skok) { kr = p; prach(u.x, 3); }
        u.yo = -Math.sin(p * Math.PI) * (skok || 14);
        if (skok > 40) { u.sy = .9 + .22 * Math.sin(p * Math.PI) ; u.sx = 1.06 - .14 * Math.sin(p * Math.PI); u.lean = .18 * kam * Math.cos(p * Math.PI); stopa(u); }
        else { u.lean = .1 * kam * Math.sin(p * Math.PI); u.sy = 1 + .03 * Math.sin(p * Math.PI * 4); } });
      u.lean = 0; u.yo = 0; u.x = slotX(u.slot); prach(u.x, skok > 40 ? 14 : 6);
      await pruzina(u, skok > 40 ? 1.3 : .5, skok > 40 ? 260 : 160);
    }
    const napriahni = (u, ms = 220, uhel = -.18) => { const k = Math.abs(uhel) / .18, x0 = slotX(u.slot);
      return tween(ms, (p) => { const e = ease(p); u.lean = uhel * smer(u) * e; u.sy = 1 - .07 * k * e; u.sx = 1 + .05 * k * e; u.x = x0 - smer(u) * 12 * k * e; }); };
    async function vypadK(u, t, dx = 40, ms = 120) { const x0 = slotX(u.slot), xs = u.x, sy0 = u.sy, sx0 = u.sx;
      await tween(ms, (p) => { const e = ease(p); u.x = xs + (x0 + dx * smer(u) - xs) * e; u.lean = .24 * smer(u) * e; u.sy = sy0 + (1.07 - sy0) * e; u.sx = sx0 + (.93 - sx0) * e; stopa(u); }); return x0; }
    async function zpet(u, x0, ms = 260) { const x1 = u.x, l0 = u.lean, sy0 = u.sy, sx0 = u.sx;
      await tween(ms, (p) => { const e = ease(p), z = zpetE(p); u.x = x1 + (x0 - x1) * e; u.lean = l0 * (1 - e); u.sy = sy0 + (1 - sy0) * z; u.sx = sx0 + (1 - sx0) * z; });
      u.lean = 0; u.sy = 1; u.sx = 1; u.x = slotX(u.slot); }
    const ikona = (u, k, barva = "#f3e7cc", text = "", pozadi = "#1a120bd8") => FX.push({ typ: "ikona", u, k, barva, pozadi, text, zivot: 0, max: text ? 1700 : 1100 });
    function krev(t, sila = 1) {
      const zbroj = t.tezky, x = t.x, y = stred(t) - 10;
      for (let i = 0; i < (zbroj ? 10 : 14) * sila; i++) { const a = -Math.PI / 2 + (Math.random() - .5) * 2.4, v = 3 + Math.random() * 5;
        cast(zbroj ? { x, y, vx: Math.cos(a) * v * -smer(t), vy: Math.sin(a) * v, g: .3, barva: "#ffd27a", typ: "jiskra", vel: 2.5, max: 380 }
          : { x, y, vx: Math.cos(a) * v * -smer(t) * .7, vy: Math.sin(a) * v, g: .35, barva: Math.random() < .5 ? "#8e1a14" : "#b8261c", typ: "krev", vel: 2.5 + Math.random() * 3, max: 900 }); }
    }
    function zasazen(t, sila = 1) {   // bílý záblesk, zmáčknutí, odhození a vypružení zpět
      t.flash = 1; const x0 = slotX(t.slot), skok = sila >= 1.8 && !t.letec;
      tween(300 + 80 * sila, (p) => { const k = Math.sin(p * Math.PI) * (1 - p * .35); t.x = x0 - smer(t) * 22 * sila * k; t.lean = -.13 * Math.min(1.6, sila) * smer(t) * k;
        t.sx = 1 - .09 * Math.min(2, sila) * k; t.sy = 1 + .05 * Math.min(2, sila) * k; if (skok) t.yo = -Math.sin(p * Math.PI) * 18 * sila; })
        .then(() => { t.x = slotX(t.slot); t.lean = 0; t.sx = 1; t.sy = 1; t.yo = 0; if (skok) prach(t.x, 10); });
    }
    async function strela(u, t, o) {
      const x0 = u.x + smer(u) * 50, y0 = ZEM - u.vys * .62, x1 = t.x - smer(u) * (o.vedle ? -170 : 10), y1 = o.vedle ? ZEM - 6 : stred(t) - 10 + (o.dy || 0);
      const d = Math.abs(x1 - x0), oblouk = o.plocha ? d * .03 : d * .22, ms = o.plocha ? 160 + d * .25 : 330 + d * .45;
      const s = { typ: o.typ || "sip", x: x0, y: y0, uhel: 0, barva: o.barva || "#e2b54a", stopa: [], zivot: 0, max: 1e9, zare: o.zare };
      FX.push(s); zvuk(o.typ === "nuz" ? "hod" : "sip");
      if (o.vedle) setTimeout(() => zvuk("sipVedle"), ms * .95);
      await tween(ms, (p) => { const px = x0 + (x1 - x0) * p, py = y0 + (y1 - y0) * p - Math.sin(p * Math.PI) * oblouk;
        s.uhel = Math.atan2(py - s.y, px - s.x); s.x = px; s.y = py; s.stopa.push([px, py]); if (s.stopa.length > 14) s.stopa.shift(); if (o.typ === "nuz") s.rot = (s.rot || 0) + .5; });
      if (o.vedle) { s.zivot = 0; s.max = 1400; s.trci = true; prach(x1, 5); } else s.max = 0;
    }

    // ---------------- výsledek zásahu (čísla podle serveru) ----------------
    async function vysledek(u, t, v) {
      const txt = { krit: "KRITICKÝ", zasah: "", klouz: "klouzavá", vedle: "vedle" }[v.vys];
      if (v.vys !== "vedle") {
        ZDROJ_CIL = t; if (v.hpPo > 0 && Math.random() < .6) zvuk("bolest"); if (t.st.kryti && t.tezky) zvuk("stitdrevo");
        ZMRAZ = performance.now() + (v.vys === "krit" ? 140 : 70); if (v.dmg > 0) krev(t, v.vys === "krit" ? 2 : 1);
        if (v.vys === "krit") { cam.zoom = 1.1; cam.zx = t.x; cam.zy = stred(t); BLESK = 1; }
        if (v.dmg > 0) cislo(t, (v.vys === "krit" ? "✦ " : "") + v.dmg, v.vys === "krit" ? "#ffd75e" : u.strana === "n" ? "#ff6a5a" : "#fff3d6", v.vys === "krit" ? 60 : v.vys === "klouz" ? 34 : 46);
        if (v.vys === "krit") { vlna(t.x, stred(t), "#ffd75e", 130, 6, 500); cam.shake = Math.max(cam.shake, 12); }
      }
      if (v.hpPo != null) t.hp = Math.max(0, v.hpPo);
      if (txt) FX.push({ typ: "cislo", x: t.x, y: hlava(t) - 60, text: txt, barva: v.vys === "vedle" ? "#cfc2a8" : "#ffd75e", vel: 26, zivot: 0, max: 1000 });
      if (v.k) FX.push({ typ: "hod", u: t, text: `${v.k}${v.mod >= 0 ? "+" : ""}${v.mod} = ${v.k + v.mod} / OČ ${v.cil}`, zivot: 0, max: 1700 });
      await sleep(380);
      if (t.hp <= 0 && !t.mrtvy) await padni(t);
    }
    async function padni(u) {
      u.mrtvy = true; ZDROJ_CIL = u; zvuk("smrt"); zvuk("pad"); prach(u.x, 20);
      await tween(180, (p) => { u.sy = 1 - .06 * Math.sin(p * Math.PI); u.lean = .08 * smer(u) * Math.sin(p * Math.PI); });   // zavrávorá
      await tween(600, (p) => { u.lean = smer(u) * -1.45 * easeIn(p); u.yo = p * 10; u.sx = 1; if (u.strana === "n") u.alpha = 1 - p * .4; });
      prach(u.x - smer(u) * u.vys * .6, 18); cam.shake = Math.max(cam.shake, 7);
      await tween(220, (p) => { u.lean = smer(u) * -(1.45 - .07 * Math.sin(p * Math.PI)); });
      if (u.strana === "n") tween(900, (p) => { u.alpha = .6 * (1 - p); });
    }

    // ---------------- animace akcí (z návrhu) ----------------
    const ANIM = {
      async utok(u, t, v) {
        const vlk = u.vlk; await napriahni(u, 180); zvuk("svist"); const x0 = await vypadK(u, t, 50);
        if (v.vys !== "vedle") { vlk ? kousnuti(t) : seknuti(t, "#f6f1e4", 1); zvuk(vlk ? "uder" : t.tezky ? "kov" : "zasah"); vybuch(t.x, stred(t), 12, vlk ? "#c23b2a" : "#ffe9b0"); vlna(t.x, stred(t) - 10, "#fff6e0", 70, 4, 300); cam.shake = Math.max(cam.shake, 6); zasazen(t); }
        else { zvuk("vedle"); FX.push({ typ: "sek", x: t.x + smer(u) * 40, y: stred(t) - 40, r: 80, smer: -smer(t), barva: "#ffffff55", sirka: 6, zivot: 0, max: 300 }); }
        await vysledek(u, t, v); await zpet(u, x0);
      },
      async silny(u, t, v) {
        for (let i = 0; i < 16; i++) cast({ x: u.x + (Math.random() - .5) * 180, y: stred(u) + (Math.random() - .5) * 180, cil: u, typ: "jiskra", barva: "#ff9a3c", vel: 3, max: 420 });
        ikona(u, "silny", "#ff9a3c", "Silný úder"); u.zare = 1; await napriahni(u, 420, -.32); zvuk("tezky"); const x0 = await vypadK(u, t, 70, 110); u.zare = 0;
        if (v.vys !== "vedle") { FX.push({ typ: "sek", x: t.x, y: stred(t) - 30, r: 150, smer: -smer(t), barva: "#ffb35c", sirka: 26, zivot: 0, max: 460, shora: true });
          vlna(t.x, ZEM - 4, "#ffcf8a", 220, 12, 650); prach(t.x, 26); cam.shake = 18; zvuk("kameni"); vybuch(t.x, stred(t), 26, "#ffb35c", 1.5); zasazen(t, 2); zvuk("uder");
          ZMRAZ = performance.now() + 130; cam.zoom = Math.max(cam.zoom, 1.06); cam.zx = t.x; cam.zy = stred(t); FX.push({ typ: "praskliny", x: t.x - smer(u) * 30, y: ZEM - 6, zivot: 0, max: 900 }); }
        else { zvuk("vedle"); prach(t.x - smer(u) * 60, 18); cam.shake = 6; }
        await vysledek(u, t, v); await zpet(u, x0, 380);
      },
      // 1.1-12 (Pavel 10. 12.): útoky původů
      async stit(u, t, v) {                                      // sedlák – úder štítem / ráz ramenem
        ikona(u, "stit", "#9fd0ff", "Úder štítem"); FX.push({ typ: "stit", u, zivot: 0, max: 700 });
        await tween(260, (p) => { const e = ease(p); u.lean = -.14 * smer(u) * e; u.sx = 1 - .05 * e; });   // přikrčí se za štítem
        zvuk("svist"); const x0 = await vypadK(u, t, 55, 120); u.lean = .18 * smer(u);
        if (v.vys !== "vedle") {
          zvuk("stit"); zvuk("uder"); cam.shake = 14; ZMRAZ = performance.now() + 90;
          vlna(t.x - smer(u) * 20, stred(t) - 10, "#9fd0ff", 130, 12, 520); vybuch(t.x, stred(t) - 10, 16, "#cfe6ff", 1.1); zasazen(t, 1.6);
          const tx0 = t.x; tween(300, (p) => { t.x = tx0 + smer(u) * 26 * Math.sin(p * Math.PI); t.lean = -.22 * smer(t) * Math.sin(p * Math.PI); }).then(() => { t.x = tx0; t.lean = 0; });
          FX.push({ typ: "otres", t, zivot: 0, max: 1500 });
          vlna(u.x, stred(u) - 10, "#9fd0ff", 70, 5, 900);       // +2 obrana
        } else { zvuk("vedle"); prach(t.x - smer(u) * 50, 12); }
        await vysledek(u, t, v); u.lean = 0; await zpet(u, x0, 300);
      },
      async nerv(u, t, v) {                                      // ranhojič – rána do nervu
        ikona(u, "nerv", "#8be39a", "Rána do nervu"); await sleep(150);
        await tween(220, (p) => { u.lean = -.06 * smer(u) * ease(p); });
        const x0 = await vypadK(u, t, 40, 80);
        FX.push({ typ: "jehla", x: u.x + smer(u) * 50, y: stred(t) - 30, d: (Math.abs(t.x - u.x) - 40) * smer(u), zivot: 0, max: 420 });
        if (v.vys !== "vedle") {
          zvuk("zasah"); zvuk("dech"); zasazen(t, .8);
          for (let i = 0; i < 26; i++) cast({ x: t.x + (Math.random() - .5) * 50, y: stred(t) - 20 + (Math.random() - .5) * 60, vx: (Math.random() - .5) * 1.2, vy: -.4 - Math.random(), barva: Math.random() < .5 ? "#6fdc8c" : "#b6f5c3", typ: "kruh", vel: 4 + Math.random() * 6, max: 1400, a: .7 });
          const tx0 = t.x; tween(900, (p) => { t.x = tx0 + Math.sin(p * 60) * 3 * (1 - p); }).then(() => { t.x = tx0; });   // třese se mu ruka
          FX.push({ typ: "slabost", t, zivot: 0, max: 1800 });
        } else zvuk("vedle");
        await vysledek(u, t, v); u.lean = 0; await zpet(u, x0, 240);
      },
      async finta(u, t, v) {                                     // lapka – finta
        ikona(u, "finta", "#d8a8ff", "Finta");
        await tween(200, (p) => { u.lean = .22 * smer(u) * Math.sin(p * Math.PI); u.x += -smer(u) * 1.5; });   // naznačí výpad jinam
        zvuk("uhyb");
        for (let i = 0; i < 5; i++) FX.push({ typ: "duch2", u, x: u.x, yo: 0, lean: .2 * smer(u), sx: 1, sy: 1, modry: true, zivot: -i * 50, max: 420 });
        zvuk("svist"); const x0 = await vypadK(u, t, 70, 70);
        FX.push({ typ: "sek", x: t.x, y: stred(t) - 20, r: 70, smer: -smer(t), barva: "#e9d2ff", sirka: 8, zivot: 0, max: 300 });
        if (v.vys !== "vedle") {
          zvuk("zasah"); zasazen(t, .6);
          tween(520, (p) => { t.lean = .35 * Math.sin(p * Math.PI * 2) * (1 - p); }).then(() => { t.lean = 0; });   // zmateně se otočí
          ikona(t, "odkryt", "#ffd75e", "Odkrytý"); FX.push({ typ: "otazniky", t, zivot: 0, max: 1300 });
        } else zvuk("vedle");
        await vysledek(u, t, v); await zpet(u, x0, 180); u.lean = 0;
      },
      async posmesek(u, t, v) {                                  // pěvec – posměšek a vržený nůž
        ikona(u, "posmesek", "#ffb0d0", "Posměšek"); zvuk("posmech"); hrajNastroj("loutna");
        bublina(u, POSMESKY[Math.floor(Math.random() * POSMESKY.length)], "#a0306a", 1500);
        FX.push({ typ: "noty", u, zivot: 0, max: 1600 }); await sleep(450);
        await tween(200, (p) => { u.lean = -.12 * smer(u) * ease(p); });
        zvuk("hod"); await strela(u, t, { typ: "nuz", vedle: v.vys === "vedle", barva: "#ffd0e4" }); u.lean = 0;
        if (v.vys !== "vedle") { zvuk("zasah"); vybuch(t.x, stred(t) - 10, 8, "#ffb0d0", .8); zasazen(t, .7); FX.push({ typ: "vztek", t, zivot: 0, max: 1400 }); bublina(t, "Grrr!", "#c23b2a", 900); }
        else zvuk("vedle");
        await vysledek(u, t, v);
      },
      async vypad(u, t, v) {
        ikona(u, "vypad", "#ffe0a0", "Výpad");
        for (let i = 0; i < 6; i++) FX.push({ typ: "duch", u, x: u.x, zivot: -i * 40, max: 320 });
        const x0 = await vypadK(u, t, 60, 90);
        FX.push({ typ: "bodnuti", x: u.x + smer(u) * 60, y: stred(t) - 20, d: 200 * smer(u), zivot: 0, max: 300 });
        if (v.vys !== "vedle") { zvuk("zasah"); vybuch(t.x, stred(t) - 20, 14, "#ffe0a0"); zasazen(t, 1.3); } else zvuk("vedle");
        await vysledek(u, t, v); await zpet(u, x0, 200); u.lean = 0;
      },
      async vystrel(u, t, v, druh = "vystrel") {
        await tween(340, (p) => { const e = ease(p); u.lean = -.08 * smer(u) * e; u.sy = 1 - .05 * e; u.sx = 1 + .04 * e; });
        if (!u.nuz) { FX.push({ typ: "napnuti", u, zivot: 0, max: 320 }); zvuk("tetiva"); }
        { const x0 = slotX(u.slot); vlna(u.x + smer(u) * 50, ZEM - u.vys * .62, "#fff4c8", 44, 3, 260);
          tween(240, (p) => { const k = Math.sin(p * Math.PI); u.x = x0 - smer(u) * 12 * k; u.lean = -.08 * smer(u) * (1 - p) + .06 * smer(u) * k; u.sy = .95 + .05 * p + .03 * k; u.sx = 1.04 - .04 * p; })
            .then(() => { u.x = slotX(u.slot); u.sx = 1; u.sy = 1; }); }
        await strela(u, t, { typ: u.nuz || druh === "nuz" ? "nuz" : "sip", vedle: v.vys === "vedle", barva: druh === "mirena" ? "#ff6a4a" : "#e2b54a", plocha: druh === "mirena" });
        u.lean = 0;
        if (v.vys !== "vedle") { zvuk("sipTelo"); vybuch(t.x, stred(t) - 10, 8, "#e2b54a", .8); FX.push({ typ: "trci", t, zivot: 0, max: 1600, dy: Math.random() * 40 }); zasazen(t, .7); } else zvuk("vedle");
        await vysledek(u, t, v);
      },
      async mirena(u, t, v) { ikona(u, "mirena", "#ff6a4a", "Mířená střela"); FX.push({ typ: "hledi", t, zivot: 0, max: 700, barva: "#ff6a4a" }); await sleep(650); await ANIM.vystrel(u, t, v, "mirena"); },
      async hrubost(u, t, v) {
        zvuk("ohen"); for (let i = 0; i < 30; i++) cast({ x: u.x + (Math.random() - .5) * 70, y: ZEM - Math.random() * u.vys, vx: 0, vy: -1.5 - Math.random() * 2, barva: Math.random() < .5 ? "#ff5a1f" : "#ffc23c", typ: "plamen", vel: 6 + Math.random() * 8, max: 700 });
        u.zare = 1; await napriahni(u, 500, -.35); zvuk("tezky"); const x0 = await vypadK(u, t, 70, 100); u.zare = 0;
        if (v.vys !== "vedle") { FX.push({ typ: "sek", x: t.x, y: stred(t) - 30, r: 150, smer: -smer(t), barva: "#ff4a1f", sirka: 30, zivot: 0, max: 520, shora: true });
          FX.push({ typ: "praskliny", x: t.x - smer(u) * 20, y: stred(t), zivot: 0, max: 900 }); vybuch(t.x, stred(t), 30, "#ff7a2c", 1.6); cam.shake = 20; zasazen(t, 2.2); zvuk("kov"); zvuk("uder"); } else zvuk("vedle");
        await vysledek(u, t, v); await zpet(u, x0, 380);
      },
      async trefa(u, t, v) {
        FX.push({ typ: "hledi", t, zivot: 0, max: 900, barva: "#ffd75e", dvoji: true }); ikona(u, "trefa", "#ffd75e", "Přesná trefa");
        await tween(800, (p) => { const e = ease(p); u.lean = -.08 * smer(u) * e; u.sy = 1 - .05 * e; cam.zoom = 1 + .06 * e; cam.zx = (u.x + t.x) / 2; cam.zy = stred(t); });
        FX.push({ typ: "napnuti", u, zivot: 0, max: 320 }); zvuk("tetiva");
        await strela(u, t, { typ: "sip", vedle: v.vys === "vedle", barva: "#ffe27a", plocha: true, zare: true });
        if (v.vys !== "vedle") { vlna(t.x, stred(t) - 10, "#ffe27a", 90, 6, 500); vybuch(t.x, stred(t) - 10, 16, "#ffe27a"); zasazen(t); zvuk("zasah"); FX.push({ typ: "trci", t, zivot: 0, max: 1600, dy: 10 }); }
        await vysledek(u, t, v);
      },
      async noha(u, t, v) {
        FX.push({ typ: "napnuti", u, zivot: 0, max: 320 }); zvuk("tetiva");
        await strela(u, t, { typ: "sip", vedle: v.vys === "vedle", barva: "#8fc6ff", plocha: true });
        if (v.vys !== "vedle") { FX.push({ typ: "okovy", t, zivot: 0, max: 1500 }); zvuk("sipTelo"); zvuk("retez"); zasazen(t, .5); }
        await vysledek(u, t, v);
      },
      async zaloha(u, t, v) {
        ikona(u, "zaloha", "#c79aff", "Ze zálohy");
        zvuk("stin"); await tween(300, (p) => { u.alpha = 1 - p * .9; u.tmavy = p; });
        for (let i = 0; i < 20; i++) cast({ x: u.x + (Math.random() - .5) * 60, y: ZEM - Math.random() * u.vys, vx: (Math.random() - .5), vy: -1, barva: "#3a2550", typ: "mrak", vel: 16, max: 700, a: .7 });
        const x0 = slotX(u.slot), za = t.x + Math.sign(t.x - x0 || 1) * 95, d0 = u.dir; u.x = za; u.dir = -Math.sign(t.x - x0 || 1);   // vynoří se za zády cíle
        for (let i = 0; i < 14; i++) cast({ x: za + (Math.random() - .5) * 50, y: ZEM - Math.random() * u.vys, vx: (Math.random() - .5), vy: -1, barva: "#3a2550", typ: "mrak", vel: 14, max: 600, a: .7 });
        await tween(200, (p) => { u.alpha = .1 + p * .9; u.tmavy = 1 - p * .6; u.lean = .2 * smer(u) * p; });
        FX.push({ typ: "krizem", x: t.x, y: stred(t) - 20, zivot: 0, max: 500 });
        if (v.vys !== "vedle") { zvuk("zasah"); setTimeout(() => zvuk("zasah"), 120); vybuch(t.x, stred(t), 18, "#b07ae0"); t.flash = 1; ZMRAZ = performance.now() + 110; krev(t, 1.3);
          tween(300, (p) => { const k = Math.sin(p * Math.PI); t.x = slotX(t.slot) + smer(u) * 20 * k; t.sy = 1 - .06 * k; }).then(() => { t.x = slotX(t.slot); t.sy = 1; }); } else zvuk("vedle");
        await vysledek(u, t, v);
        await tween(200, (p) => { u.alpha = 1 - p * .9; u.tmavy = .4 + p * .6; }); u.x = x0; u.dir = d0; u.lean = 0;
        await tween(220, (p) => { u.alpha = .1 + p * .9; u.tmavy = 1 - p; }); u.tmavy = 0; u.alpha = 1;
      },
      async rozmach(u, t, v) {   // Široký rozmach: obouruční zbraň opíše velký oblouk přes cíl i jeho sousedy
        ikona(u, "silny", "#ffd27a", "Široký rozmach"); u.zare = 1; u.zareB = "#ffd27a";
        await tween(460, (p) => { const e = ease(p); u.lean = -.34 * smer(u) * e; u.sy = 1 - .1 * e; u.sx = 1 + .08 * e; u.x = slotX(u.slot) - smer(u) * 18 * e; });
        zvuk("tezky"); const x0 = await vypadK(u, t, 66, 140); u.zare = 0; u.zareB = null;
        const vedle = U.filter((n) => n.strana !== u.strana && !n.mrtvy && n !== t && Math.abs(n.slot - t.slot) <= 1);
        const xs = [t, ...vedle].map((n) => n.x), xa = Math.min(...xs), xb = Math.max(...xs);
        FX.push({ typ: "rozmach", x: (xa + xb) / 2, y: stred(t) - 20, w: (xb - xa) / 2 + 150, smer: smer(u), zivot: 0, max: 520 });
        if (v.vys !== "vedle") { ZMRAZ = performance.now() + 140; cam.shake = 16; zvuk(t.tezky ? "kov" : "zasah"); zvuk("uder"); vybuch(t.x, stred(t), 18, "#ffe9b0", 1.3); zasazen(t, 1.6);
          vedle.forEach((n, i) => setTimeout(() => { zvuk("zasah"); vybuch(n.x, stred(n), 10, "#ffe9b0"); krev(n, .7); zasazen(n, 1); }, 70 + i * 70)); }
        else { zvuk("vedle"); prach(t.x, 14); }
        await vysledek(u, t, v); await zpet(u, x0, 400);
      },
      async boure(u, t, v) {   // Bouře úderů: tři rychlé seky střídavě, poslední zlatý
        ikona(u, "utok", "#ffd75e", "Bouře úderů"); await napriahni(u, 200, -.22); const x0 = slotX(u.slot); zvuk("svist");
        for (let i = 0; i < 3; i++) {
          await vypadK(u, t, 44 + i * 14, 80);
          FX.push({ typ: "sek", x: t.x, y: stred(t) - 40 + i * 24, r: 100 + i * 14, smer: (i % 2 ? 1 : -1) * -smer(t), barva: i === 2 ? "#ffd75e" : "#f6f1e4", sirka: 16 + i * 5, zivot: 0, max: 320 });
          if (v.vys !== "vedle" || i < 2) { zvuk(t.tezky ? "kov" : "zasah"); vybuch(t.x, stred(t) - 30 + i * 20, 8, "#ffe9b0"); if (v.vys !== "vedle") { zasazen(t, .6 + i * .35); krev(t, .5); } cam.shake = Math.max(cam.shake, 5 + i * 4); }
          if (i === 2 && v.vys !== "vedle") { ZMRAZ = performance.now() + 120; vlna(t.x, stred(t), "#ffd75e", 120, 6, 420); }
          await tween(90, (p) => { u.lean = .24 * smer(u) * (1 - p * .7); u.sx = .93 + .07 * p; });
        }
        if (v.vys === "vedle") zvuk("vedle");
        await vysledek(u, t, v); await zpet(u, x0, 320);
      },
      async tisic(u, t, v) {   // Tisíc ran: smršť bodnutí, postava se rozmaže
        ikona(u, "vypad", "#ffd75e", "Tisíc ran"); const x0 = slotX(u.slot); await napriahni(u, 160, -.14); await vypadK(u, t, 70, 90);
        for (let i = 0; i < 7; i++) {
          stopa(u); FX.push({ typ: "bodnuti", x: u.x + smer(u) * 50, y: stred(t) - 70 + Math.random() * 100, d: (170 + Math.random() * 70) * smer(u), zivot: 0, max: 220 }); zvuk(i % 2 ? "svist" : "zasah");
          if (v.vys !== "vedle") { t.flash = .9; vybuch(t.x, stred(t) - 40 + Math.random() * 70, 5, "#ffe0a0"); }
          await tween(65, (p) => { u.x = x0 + (70 + (i % 2 ? 14 : -4)) * smer(u); u.sx = i % 2 ? .93 : 1.02; u.lean = (i % 2 ? .26 : .16) * smer(u); });
        }
        if (v.vys !== "vedle") { zasazen(t, 1.5); krev(t, 1.2); vlna(t.x, stred(t), "#ffe0a0", 120, 6, 420); cam.shake = 12; ZMRAZ = performance.now() + 100; } else zvuk("vedle");
        await vysledek(u, t, v); await zpet(u, x0, 260);
      },
      async rozbit(u, t, v) {   // Rozbít zbroj: těžký úder, odlétají střepy plechu
        ikona(u, "silny", "#c9d2dc", "Rozbít štít"); u.zare = 1; u.zareB = "#c9d2dc"; await napriahni(u, 420, -.32); zvuk("tezky"); const x0 = await vypadK(u, t, 72, 110); u.zare = 0; u.zareB = null;
        if (v.vys !== "vedle") { FX.push({ typ: "sek", x: t.x, y: stred(t) - 30, r: 150, smer: -smer(t), barva: "#e6eef6", sirka: 26, zivot: 0, max: 460, shora: true });
          zvuk("kov"); zvuk("uder"); ZMRAZ = performance.now() + 140; cam.shake = 16; zasazen(t, 1.8);
          for (let i = 0; i < 22; i++) { const a = -Math.PI / 2 + (Math.random() - .5) * 2.6, w = 4 + Math.random() * 7;
            cast({ x: t.x, y: stred(t) - 20, vx: Math.cos(a) * w * smer(u), vy: Math.sin(a) * w, g: .35, barva: Math.random() < .5 ? "#b9c2cc" : "#8a939c", typ: "list", vel: 5 + Math.random() * 6, rot: Math.random() * 6, vr: (Math.random() - .5) * .6, max: 900 }); }
          vybuch(t.x, stred(t) - 10, 20, "#ffe9b0", 1.2); FX.push({ typ: "praskliny", x: t.x, y: stred(t) - 10, zivot: 0, max: 900 }); }
        else { zvuk("vedle"); prach(t.x - smer(u) * 60, 16); cam.shake = 6; }
        await vysledek(u, t, v); await zpet(u, x0, 380);
      },
      async drtivyH(u, t, v) {   // Drtivý úder hrdiny: skok a dopad do země, rázová vlna
        ikona(u, "silny", "#ff9a3c", "Drtivý úder"); u.zare = 1; await napriahni(u, 320, -.26); const x0 = slotX(u.slot), xs = u.x, xc = t.x - smer(u) * 120;
        zvuk("svist"); await tween(400, (p) => { u.x = xs + (xc - xs) * p; u.yo = -Math.sin(p * Math.PI) * 130; u.lean = (-.26 + .62 * p) * smer(u); u.sy = .92 + .16 * Math.sin(p * Math.PI); u.sx = 1.05 - .1 * Math.sin(p * Math.PI); stopa(u); });
        u.yo = 0; u.zare = 0; zvuk("tezky");
        if (v.vys !== "vedle") { ZMRAZ = performance.now() + 170; FX.push({ typ: "sek", x: t.x, y: stred(t) - 30, r: 170, smer: -smer(t), barva: "#ff8a3c", sirka: 32, zivot: 0, max: 520, shora: true });
          FX.push({ typ: "praskliny", x: (u.x + t.x) / 2, y: ZEM - 4, zivot: 0, max: 1100 }); vlna(t.x, ZEM - 4, "#ffcf8a", 300, 14, 800); vlna(u.x, ZEM - 4, "#ffcf8a", 200, 10, 600);
          prach(t.x, 34); prach(u.x, 20); cam.shake = 24; cam.zoom = 1.08; cam.zx = t.x; cam.zy = stred(t); BLESK = .6; zasazen(t, 2.4); zvuk("uder"); zvuk("kameni"); }
        else { prach(u.x, 26); cam.shake = 12; zvuk("kameni"); vlna(u.x, ZEM - 4, "#ffcf8a", 180, 8, 600); }
        await pruzina(u, 1.4, 240); await vysledek(u, t, v); await zpet(u, x0, 420);
      },
      async vicesip(u, t, v, n = 2, barva = "#e2b54a", ik = "vystrel") {   // dvojitý / trojitý výstřel
        ikona(u, ik, barva, n > 2 ? "Trojí výstřel" : "Dvojitý výstřel");
        await tween(300, (p) => { const e = ease(p); u.lean = -.08 * smer(u) * e; u.sy = 1 - .05 * e; u.sx = 1 + .04 * e; });
        const ps = []; const x0 = slotX(u.slot);
        for (let i = 0; i < n; i++) ps.push(sleep(i * 130).then(() => {
          FX.push({ typ: "napnuti", u, zivot: 0, max: 200 }); zvuk("tetiva"); vlna(u.x + smer(u) * 50, ZEM - u.vys * .62, barva, 40, 3, 240);
          tween(120, (p) => { u.x = x0 - smer(u) * 10 * Math.sin(p * Math.PI); });
          return strela(u, t, { typ: "sip", vedle: v.vys === "vedle", barva, dy: (i - (n - 1) / 2) * 26, zare: n > 2 }).then(() => {
            if (v.vys !== "vedle") { zvuk("sipTelo"); FX.push({ typ: "trci", t, zivot: 0, max: 1600, dy: (i - (n - 1) / 2) * 26 }); zasazen(t, .55); vybuch(t.x, stred(t) - 10, 6, barva, .7); } }); }));
        await Promise.all(ps); u.x = x0; u.lean = 0; u.sx = 1; u.sy = 1; if (v.vys === "vedle") zvuk("vedle");
        await vysledek(u, t, v);
      },
      async dvojity(u, t, v) { return ANIM.vicesip(u, t, v, 2, "#e2b54a"); },
      async troji(u, t, v) { return ANIM.vicesip(u, t, v, 3, "#ffd27a"); },
      async dest(u, t, v) {   // Déšť šípů: salva do nebe, šípy padají kolem cíle
        ikona(u, "vystrel", "#e2b54a", "Déšť šípů");
        await tween(320, (p) => { const e = ease(p); u.lean = -.22 * smer(u) * e; u.sy = 1 - .05 * e; });
        for (let i = 0; i < 6; i++) { cast({ x: u.x + smer(u) * 40, y: ZEM - u.vys * .8, vx: smer(u) * (1.5 + Math.random() * 2), vy: -15 - Math.random() * 4, g: 0, barva: "#e2b54a", typ: "jiskra", vel: 3, max: 520 }); }
        zvuk("tetiva"); zvuk("sip"); vlna(u.x + smer(u) * 30, ZEM - u.vys * .85, "#fff4c8", 50, 3, 300);
        await tween(500, (p) => { u.lean = -.22 * smer(u) * (1 - ease(p)); u.sy = .95 + .05 * p; }); u.lean = 0; u.sy = 1;
        const pad = [];
        for (let i = 0; i < 11; i++) pad.push(sleep(i * 60).then(() => {
          const x = t.x + (Math.random() - .5) * 190, y1 = i % 3 === 0 && v.vys !== "vedle" ? stred(t) - 30 + Math.random() * 40 : ZEM - 4 - Math.random() * 10;
          const s = { typ: "sip", x: x - smer(u) * 60, y: -40, uhel: Math.PI / 2 - .3 * smer(u), barva: "#e2b54a", stopa: [], zivot: 0, max: 1e9 }; FX.push(s);
          return tween(240, (p) => { s.x = x - smer(u) * 60 * (1 - p); s.y = -40 + (y1 + 40) * p; s.stopa.push([s.x, s.y]); if (s.stopa.length > 8) s.stopa.shift(); })
            .then(() => { s.trci = true; s.zivot = 0; s.max = 1400; s.stopa = []; if (y1 > ZEM - 20) prach(x, 3); zvuk(i % 3 ? "sipVedle" : "sipTelo"); });
        }));
        await Promise.all(pad);
        if (v.vys !== "vedle") { zasazen(t, 1.2); krev(t, 1); cam.shake = 8; }
        await vysledek(u, t, v);
      },
      async sipka(u, t, v) {   // otrávená šipka: zelená stopa a mráček jedu
        await ANIM.vystrel(u, t, { ...v, hpPo: null, dmg: 0, vys: v.vys === "vedle" ? "vedle" : "klouz", k: 0 }, "sipka").catch(() => {});
        if (v.vys !== "vedle") { for (let i = 0; i < 18; i++) cast({ x: t.x + (Math.random() - .5) * 60, y: stred(t) - 20 + (Math.random() - .5) * 60, vx: (Math.random() - .5) * 1.2, vy: -.6 - Math.random(), barva: "#7fe07a", typ: "mrak", vel: 10 + Math.random() * 12, max: 1100, a: .6 });
          FX.push({ typ: "vlna", x: t.x, y: stred(t) - 10, r: 90, barva: "#7fe07a", sirka: 5, zivot: 0, max: 600 }); t.tmavy = 0; }
        await vysledek(u, t, { ...v, k: 0 });
      },
      async srdce(u, t, v, barva, ik, text) {   // Šíp do srdce / Smrtící střela: zaměření, zpomalení, rudý zásah
        FX.push({ typ: "hledi", t, zivot: 0, max: 1000, barva, dvoji: true }); ikona(u, ik, barva, text);
        await tween(850, (p) => { const e = ease(p); u.lean = -.09 * smer(u) * e; u.sy = 1 - .06 * e; u.sx = 1 + .04 * e; cam.zoom = 1 + .1 * e; cam.zx = (u.x + t.x) / 2; cam.zy = stred(t); u.zare = e; u.zareB = barva; });
        FX.push({ typ: "napnuti", u, zivot: 0, max: 320 }); zvuk("tetiva"); u.zare = 0; u.zareB = null;
        tween(260, (p) => { const k = Math.sin(p * Math.PI); u.x = slotX(u.slot) - smer(u) * 14 * k; u.sy = .94 + .06 * p; u.sx = 1.04 - .04 * p; u.lean = -.09 * smer(u) * (1 - p); }).then(() => { u.x = slotX(u.slot); u.lean = 0; u.sx = 1; u.sy = 1; });
        await strela(u, t, { typ: "sip", vedle: v.vys === "vedle", barva, plocha: true, zare: true });
        if (v.vys !== "vedle") { ZMRAZ = performance.now() + 220; BLESK = .9; cam.shake = 16; cam.zoom = 1.14; cam.zx = t.x; cam.zy = stred(t) - 10;
          for (let i = 0; i < 3; i++) setTimeout(() => vlna(t.x, stred(t) - 10, barva, 80 + i * 50, 7 - i * 2, 520), i * 90);
          krev(t, 2); vybuch(t.x, stred(t) - 10, 22, barva, 1.3); zasazen(t, 1.3); zvuk("sipTelo"); zvuk("uder"); FX.push({ typ: "trci", t, zivot: 0, max: 1800, dy: 0 }); }
        else zvuk("vedle");
        await vysledek(u, t, v);
      },
      async sipsrdce(u, t, v) { return ANIM.srdce(u, t, v, "#ff4a4a", "trefa", "Šíp do srdce"); },
      async smrtici(u, t, v) { return ANIM.srdce(u, t, v, "#c79aff", "trefa", "Smrtící šíp"); },
      async trik(u, t) {
        zvuk("pisek"); await vypadK(u, t, 20, 120);
        for (let i = 0; i < 40; i++) cast({ x: u.x + smer(u) * 40, y: stred(u) - 20, vx: smer(u) * (6 + Math.random() * 8), vy: (Math.random() - .7) * 2, g: .04, barva: "#d9c08a", typ: "zrnko", vel: 2.5, max: 600 + Math.random() * 300 });
        await sleep(450); bublina(t, "Oči! Nevidím!", "#d9c08a", 1400); u.x = slotX(u.slot); u.lean = 0; await sleep(300);
      },
      async kouzlo(u, t, barva = "#c79aff") {
        u.zare = 1; u.zareB = barva; tween(900, (p) => { const k = Math.sin(p * Math.PI); u.sy = 1 + .06 * k; u.yo = -10 * k; }).then(() => { u.sy = 1; u.yo = 0; u.zare = 0; u.zareB = null; });
        zvuk("stin"); for (let i = 0; i < 3; i++) setTimeout(() => vlna(u.x, stred(u), barva, 110 + i * 50, 5, 700), i * 130);
        for (let i = 0; i < 18; i++) cast({ x: u.x + (Math.random() - .5) * 80, y: ZEM - Math.random() * u.vys, vx: 0, vy: -1.4, barva, typ: "jiskra", vel: 3, max: 800 });
        if (t && t !== u) { await sleep(300); vybuch(t.x, stred(t), 16, barva); vlna(t.x, stred(t), barva, 90, 5, 500); }
        await sleep(600);
      },
      async koren(u) {
        zvuk("koren"); FX.push({ typ: "koreny", u, zivot: 0, max: 1300 }); u.st.kryti = 1;
        await tween(300, (p) => { u.sy = 1 - .05 * Math.sin(p * Math.PI); });
        for (let i = 0; i < 3; i++) vlna(u.x, stred(u), "#d9a441", 120 + i * 60, 5, 700 + i * 150);
        U.filter((n) => n.strana === "n" && !n.mrtvy).forEach((n) => bublina(n, "!", "#ff6a4a", 900)); await sleep(500);
      },
      async zastit(u, t) {
        zvuk("stit"); u.st.kryti = 1; if (t && t !== u) { FX.push({ typ: "pouto", a: u, b: t, zivot: 0, max: 2500 }); vlna(t.x, stred(t), "#e2b54a", 90, 5, 500); } await sleep(500);
      },
      async odvar(u, t, kolik) {
        t = t || u;
        if (t !== u) { zvuk("hod"); const s = { typ: "lahev", x: u.x, y: hlava(u) + 30, rot: 0, zivot: 0, max: 1e9 }; FX.push(s);
          const x0 = s.x, y0 = s.y, x1 = t.x, y1 = stred(t) - 40;
          await tween(520, (p) => { s.x = x0 + (x1 - x0) * p; s.y = y0 + (y1 - y0) * p - Math.sin(p * Math.PI) * 140; s.rot += .25; }); s.max = 0; zvuk("sklo"); }
        else { await tween(300, (p) => { u.lean = -.12 * smer(u) * Math.sin(p * Math.PI); }); zvuk("piti"); }
        zvuk("leceni"); vybuch(t.x, stred(t) - 40, 26, "#7fe07a", 1, "kapka");
        for (let i = 0; i < 14; i++) cast({ x: t.x + (Math.random() - .5) * 70, y: ZEM - Math.random() * t.vys * .8, vx: 0, vy: -1.2 - Math.random(), barva: "#9ff08f", typ: "kriz", vel: 7, max: 900 });
        if (kolik) cislo(t, "+" + kolik, "#8fe07f"); await sleep(500);
      },
      async bylina(u, t) {
        t = t || u; zvuk("listi");
        for (let i = 0; i < 18; i++) { const a = i / 18 * 6.28; cast({ x: t.x + Math.cos(a) * 70, y: stred(t) + Math.sin(a) * 50, cil: t, typ: "list", barva: i % 2 ? "#7fbf4f" : "#b4d65a", vel: 8, max: 800, rot: a, vr: .2 }); }
        await sleep(700);
      },
      async obvaz(u, t, kolik) {
        t = t || u; zvuk("latka"); FX.push({ typ: "obvaz", t, zivot: 0, max: 900 }); tween(500, (p) => { const k = Math.sin(p * Math.PI); t.sy = 1 - .05 * k; u.lean = .08 * smer(u) * k; }).then(() => { t.sy = 1; u.lean = 0; });
        for (let i = 0; i < 10; i++) cast({ x: t.x + (Math.random() - .5) * 60, y: stred(t), vx: 0, vy: -1.4, barva: "#ffffff", typ: "kriz", vel: 6, max: 800 });
        if (kolik) cislo(t, "+" + kolik, "#8fe07f"); await sleep(700);
      },
      async kryti(u) { zvuk("stit"); u.st.kryti = 1; ikona(u, "kryti", "#cfe6ff", "Krytí"); FX.push({ typ: "stit", u, zivot: 0, max: 1000 });
        await tween(260, (p) => { const e = ease(p); u.sy = 1 - .08 * e; u.sx = 1 + .06 * e; u.lean = -.05 * smer(u) * e; }); prach(u.x, 6); await sleep(260); u.lean = 0; },
      async uhyb(u) {
        u.st.uhyb = 1; zvuk("uhyb"); ikona(u, "uhyb", "#9fd0ff", "Úhyb"); const x0 = slotX(u.slot);
        await tween(110, (p) => { u.sy = 1 - .1 * ease(p); u.sx = 1 + .07 * ease(p); });
        await tween(320, (p) => { const k = Math.sin(p * Math.PI); u.x = x0 - smer(u) * 52 * k; u.yo = -30 * k; u.lean = -.2 * smer(u) * k; u.sy = .9 + .14 * k; u.sx = 1.07 - .12 * k; stopa(u, true); });
        u.x = x0; u.yo = 0; u.lean = 0; prach(u.x, 8); await pruzina(u, .8, 200);
      },
      async proti(u) { u.st.proti = 1; zvuk("tasit"); ikona(u, "proti", "#ffd75e", "Protiútok"); await napriahni(u, 240, -.12);
        FX.push({ typ: "lesk", x: u.x + smer(u) * 45, y: ZEM - u.vys * .8, zivot: 0, max: 650 }); await sleep(320); await zpet(u, slotX(u.slot), 220); },
      async provokace(u, t, ok) {
        ikona(u, "provokace", "#f3e7cc", "Provokace"); { const x0 = slotX(u.slot);   // dvakrát kývne „pojď sem“ a poskočí
          await tween(560, (p) => { const k = Math.max(0, Math.sin(p * Math.PI * 2)); u.lean = .12 * smer(u) * k; u.x = x0 + smer(u) * 12 * k; u.sx = 1 - .04 * k; u.sy = 1 + .05 * Math.abs(Math.sin(p * Math.PI * 4)); u.yo = -9 * Math.abs(Math.sin(p * Math.PI * 2)); });
          u.lean = 0; u.yo = 0; u.x = x0; u.sx = 1; }
        const li = !jeZvire(t) && lide(t);
        const nd = jeZvire(t) ? (NADAVKY_ZVIRE[t.druh] || ["Pojď sem, ty bestie!", "Hej, ty zvíře! Tady jsem!"]) : li ? li[1].concat(NADAVKY.slice(0, 2)) : NADAVKY;
        bublina(u, nd[r(nd.length) - 1], "#f3e7cc", 1900); zvuk("posmech");
        for (let i = 0; i < 3; i++) setTimeout(() => vlna(u.x + smer(u) * 40, hlava(u) + 30, "#f3e7cc66", 80 + i * 40, 3, 600), i * 140);
        await sleep(900);
        if (t) { const zv = jeZvire(t), d = DRUHY[t.druh] || DRUHY.vlk;
          if (ok) { bublina(t, zv ? d.krik : li ? li[2][r(li[2].length) - 1] : "Tebe si podám!", "#ff7a5a", 1300); FX.push({ typ: "vztek", t, zivot: 0, max: 1200 }); if (zv) hlas(t, "rev", { vol: .9 }); else zvuk("rev");
            t.flash = .5; const tx = slotX(t.slot); tween(560, (p) => { t.x = tx + (Math.random() - .5) * 9 * (1 - p); t.sy = 1 + .05 * Math.sin(p * Math.PI); t.lean = .06 * smer(t) * Math.sin(p * Math.PI); }).then(() => { t.x = slotX(t.slot); t.sy = 1; t.lean = 0; }); }
          else { bublina(t, zv ? (NEVSIMA[t.druh] || "(nevšímá si tě)") : li ? li[3] : "Pchá.", "#b59f7a", 1100); if (!zv) zvuk("posmech"); } }
        u.sy = 1; await sleep(600);
      },
      async zastraseni(u, t, ok, krit) {   // 1.0-3-127: řev, cíl se přikrčí (nebo uteče)
        ikona(u, "zastraseni", "#ffcf6a", "Zastrašení");
        await tween(260, (p) => { const e = ease(p); u.sy = 1 + .1 * e; u.sx = 1 + .07 * e; u.lean = .1 * smer(u) * e; u.yo = -6 * e; });
        cam.shake = Math.max(cam.shake, 8); vlna(u.x, ZEM - 4, "#ffcf6a", 220, 8, 650);
        bublina(u, ["Táhni, nebo tě rozsekám!", "Uteč, dokud můžeš!", "Ještě krok a je po tobě!", "Vrrrraaa!"][r(4) - 1], "#ffcf6a", 1700); zvuk("rev");
        for (let i = 0; i < 4; i++) setTimeout(() => vlna(u.x + smer(u) * 40, hlava(u) + 30, "#ffcf6a88", 90 + i * 50, 4, 650), i * 120);
        await sleep(800);
        if (t) { const zv = jeZvire(t);
          if (ok) { bublina(t, krit ? (zv ? "(prchá)" : "Pryč odsud!") : (zv ? "(couvá)" : "No… no tak…"), krit ? "#ff7a5a" : "#cfe6ff", 1200);
            const tx = slotX(t.slot); await tween(560, (p) => { const k = Math.sin(p * Math.PI); t.sy = 1 - .09 * k; t.sx = 1 + .05 * k; t.x = tx - smer(t) * (krit ? 30 : 14) * k + (Math.random() - .5) * 8 * (1 - p); }); t.x = tx; t.sx = 1; }
          else bublina(t, zv ? (NEVSIMA[t.druh] || "(nevšímá si tě)") : "Mě nevyděsíš.", "#b59f7a", 1100); }
        await tween(200, (p) => { u.sy = 1.1 - .1 * ease(p); u.sx = 1.07 - .07 * ease(p); u.yo = -6 * (1 - ease(p)); u.lean *= .8; });
        u.sy = 1; u.sx = 1; u.yo = 0; u.lean = 0; if (t) t.sy = 1; await sleep(400);
      },
      async odpocinek(u) {
        u.st.odpociva = 1; zvuk("dech"); ikona(u, "odpocinek", "#cfe6ff", "Oddech"); await tween(700, (p) => { u.sy = 1 - .1 * ease(p) + .03 * Math.sin(p * Math.PI * 3); u.sx = 1 + .04 * ease(p); });
        for (let i = 0; i < 5; i++) setTimeout(() => cast({ x: u.x + smer(u) * 20, y: hlava(u) + 40, vx: smer(u) * 1.2, vy: -.6, barva: "#cfe6ff", typ: "mrak", vel: 10, max: 900, a: .6 }), i * 160);
        await sleep(500); for (let i = 0; i < 3; i++) setTimeout(() => cast({ x: u.x - 30 + i * 30, y: ZEM + 26, vx: 0, vy: -2, barva: "#ffd75e", typ: "jiskra", vel: 4, max: 600 }), i * 120);
        await sleep(400);
      },
      async ruka(u, t) {
        t = t || u; zvuk("latka"); const x0 = u.x; await tween(220, (p) => { u.x = x0 + smer(u) * 26 * Math.sin(p * Math.PI); });
        bublina(u, "Drž se, jsem tu!", "#f3e7cc", 1400);
        for (let i = 0; i < 14; i++) cast({ x: t.x + (Math.random() - .5) * 50, y: stred(t), cil: t, typ: "jiskra", barva: "#8fe07f", vel: 3, max: 700 });
        await sleep(500);
      },
      async drtivy(u, t, v) {
        ikona(u, "drtivy", "#ff6a4a", u.vlk ? "Skok" : "Drtivý úder"); u.zare = 1; await napriahni(u, 500, -.3); u.zare = 0; zvuk("tezky");
        const x0 = u.x; if (u.vlk) await tween(260, (p) => { u.yo = -Math.sin(p * Math.PI) * 80; u.x = x0 + (t.x - x0) * .45 * p; u.sy = .92 + .16 * Math.sin(p * Math.PI); stopa(u); }); else await vypadK(u, t, 70, 110);
        if (v.vys !== "vedle") { if (u.vlk) kousnuti(t); FX.push({ typ: "sek", x: t.x, y: stred(t) - 30, r: 160, smer: -smer(t), barva: "#ff3c2c", sirka: 30, zivot: 0, max: 520, shora: true }); vlna(t.x, ZEM - 4, "#ff8a6a", 260, 14, 700); prach(t.x, 30); cam.shake = 22; zasazen(t, 2.3); zvuk("uder"); zvuk("kameni"); }
        else { zvuk("vedle"); prach(t.x, 20); cam.shake = 8; }
        await vysledek(u, t, v); await zpet(u, x0, 380); u.yo = 0;
      },
      async rev(u) {
        await tween(240, (p) => { const e = ease(p); u.sy = 1 + .1 * e; u.sx = 1 + .06 * e; u.lean = .12 * smer(u) * e; });
        setTimeout(() => tween(300, (p) => { u.sy = 1.1 - .1 * ease(p); u.sx = 1.06 - .06 * ease(p); u.lean = .12 * smer(u) * (1 - ease(p)); }).then(() => { u.sy = 1; u.sx = 1; u.lean = 0; }), 900);
        bublina(u, u.druh ? (DRUHY[u.druh] || DRUHY.vlk).krik : "ZA ÚTOK!", "#ff5a3c", 1200); zvuk(u.druh ? "vyti" : "rev");
        for (let i = 0; i < 4; i++) setTimeout(() => vlna(u.x, hlava(u) + 40, "#ff5a3c", 200 + i * 120, 8, 800), i * 150);
        cam.shake = 10; await sleep(500);
        U.filter((d) => d.strana === "d" && !d.mrtvy).forEach((d) => { for (let i = 0; i < 6; i++) cast({ x: d.x, y: stred(d), vx: (Math.random() - .5) * 3, vy: -2, barva: "#ffd75e", typ: "jiskra", vel: 3, max: 500 }); });
        await sleep(700);
      },
      async obchvat(u, slot) {
        bublina(u, "obchází…", "#b59f7a", 900); zvuk("vlkUtok"); zvuk("tlapy");
        const x0 = u.x, x1 = slotX(slot); u.slot = slot;
        await tween(800, (p) => { u.x = x0 + (x1 - x0) * p; u.yo = -Math.sin(p * Math.PI) * 190; u.sy = .92 + .14 * Math.sin(p * Math.PI); stopa(u); });
        u.yo = 0; u.x = x1; prach(u.x, 18); cam.shake = 6; await pruzina(u, 1.3, 260); await sleep(100);
      },
    };
    for (const k of Object.keys(ANIM)) { const f = ANIM[k]; ANIM[k] = (u, t, ...a) => { ZDROJ = u; if (t && t !== u && t.x != null) { u.dir = Math.sign(t.x - u.x) || 1; if (u.strana !== t.strana) t.dir = -u.dir; } return f(u, t, ...a); }; }

    // ---------------- stav ze serveru ----------------
    const najdi = (id) => U.find((u) => u.id === id);
    const najdiKoho = (k) => (String(k).startsWith("p:") ? najdi("m:" + String(k).slice(2)) : najdi("d:" + k));
    function nastav(m) {
      ST = m; ja = m.ja || null;
      const e = m.enemy || {}, jev = m.jev || { poli: 9, h: {}, e: {} };
      POLI = jev.poli || 9; const mer = (POLI > 9 ? .84 : 1) * (opt.meritko || 1) * PMER;
      kolo = e.round || 1;
      if (!UVOD) { UVOD = true; if (kolo <= 1 && m.phase !== "over") titul("Souboj", String(e.name || "").split(" — ")[0] || "Nepřítel před vámi", "souboj"); }
      const zive = new Set();
      (m.members || []).forEach((x) => {
        const id = "d:" + x.id; zive.add(id);
        let u = najdi(id);
        const slot = jev.h[x.id];
        if (!u) { u = { id, uid: x.id, strana: "d", slot: slot ?? 0, x: slotX(slot ?? 0), yo: 0, lean: 0, alpha: 1, sy: 1, sx: 1, zare: 0, flash: 0, st: {}, mrtvy: false }; U.push(u); }
        Object.assign(u, { jm: String(x.name || "").split(" ")[0], hp: x.health, max: x.max_health, vyd: x.stamina ? x.stamina[0] : 0, vydMax: x.stamina ? x.stamina[1] : 0,
          zena: !!(x.postava && x.postava.looks && x.postava.looks["pohlaví"] === "Žena"), vys: 280 * mer, tezky: x.origin === "kovar", puvod: x.origin });
        if (!anim) { if (slot != null) { u.slot = slot; u.x = slotX(slot); } u.mrtvy = x.health <= 0; u.lean = u.mrtvy ? -1.45 * smer(u) : 0; u.yo = u.mrtvy ? 10 : 0; u.alpha = 1; u.dir = 0; }
      });
      (e.units || []).forEach((x) => {
        const id = "n:" + x.j; zive.add(id);
        let u = najdi(id);
        const zvire = !x.clovek && CTYRNOZEC.test(x.name) && !/krysař|medvědář|vlkodlak/i.test(x.name);   // 1.0-3-118: Krysař je člověk
        const letec = !x.clovek && LETCI.test(x.name);    // 1.0-3-118 (Pavel: „netopýr by měl létat, ne být u země“)
        if (!u) { u = { id, j: x.j, strana: "n", slot: x.pos ?? POLI - 1, x: slotX(x.pos ?? POLI - 1), yo: 0, lean: 0, alpha: 1, sy: 1, sx: 1, zare: 0, flash: 0, st: {}, mrtvy: false }; U.push(u); }
        const boss = !!x.boss;
        Object.assign(u, { jm: jmeno(x.name), cele: x.name, hp: x.health, max: x.max_health, vlk: zvire || letec, letec, druh: zvire || letec ? druhJmena(x.name) : "", pohled: zvire ? "L" : HLEDI_VPRAVO.test(x.name) ? "R" : "",
          src: x.obraz || (opt.obrazNepritele ? opt.obrazNepritele(x) : ""), vys: (zvire ? (/medvěd/i.test(x.name) ? (boss ? 320 : 270) : boss ? 200 : 165) : (boss ? 300 : 272)) * mer, tezky: TEZKY.test(x.name), boss,
          zamer: x.intent || "", cil: x.cil || "", vyd: x.vyd ?? 0, vydMax: x.vyd_max || 0, znacka: x.znacka, odkryt: x.odkryt, noha: x.noha, nuz: false });   // 1.1-13: na dálku jen lučištníci a kušiníci (šíp), lapkové nehází
        if (!anim) { if (x.pos != null) { u.slot = x.pos; u.x = slotX(x.pos); } u.mrtvy = false; u.alpha = 1; u.lean = 0; u.yo = 0; u.dir = 0; }
      });
      (m.pety || []).forEach((x) => {                                // 1.0-3-76: mazlíčci na jevišti
        const id = "m:" + x.uid; zive.add(id);
        let u = najdi(id);
        if (!u) { u = { id, uid: x.uid, strana: "d", pet: true, slot: x.pos, x: slotX(x.pos), yo: 0, lean: 0, alpha: 1, sy: 1, sx: 1, zare: 0, flash: 0, st: {}, mrtvy: false }; U.push(u); }
        Object.assign(u, { jm: x.jm, hp: x.hp, max: x.max, vys: (x.vys || 120) * mer, vlk: !x.letec, druh: druhJmena(x.kind || ""), letec: !!x.letec, pohled: "L",
          src: opt.obrazMazlicka ? opt.obrazMazlicka(x.kind, x.stage) : "", vyd: 0, vydMax: 0 });
        if (!anim) { u.slot = x.pos; u.x = slotX(x.pos); u.mrtvy = false; u.alpha = 1; u.lean = 0; u.yo = 0; u.dir = 0; }
      });
      if (!anim) U = U.filter((u) => zive.has(u.id) || (u.strana === "n" && u.mrtvy && u.alpha > .05));
      U.filter((u) => u.strana === "n" && !zive.has(u.id) && !u.mrtvy && !anim).forEach((u) => { u.mrtvy = true; u.alpha = 0; });
      // pořadí podle iniciativy: hrdinové a „E“ = všichni nepřátelé v pořadí na jevišti
      poradi = [];
      (e.order || []).forEach((k) => { if (k === "E") U.filter((u) => u.strana === "n" && zive.has(u.id)).sort((a, b) => a.slot - b.slot).forEach((u) => poradi.push(u));
        else { const u = najdi(String(k).startsWith("p:") ? "m:" + String(k).slice(2) : "d:" + k); if (u && zive.has(u.id)) poradi.push(u); } });
      const naTahu = m.turn ? (m.ja && m.ja.mazlicek_tah ? najdi("m:" + m.turn) : najdi("d:" + m.turn)) : null;
      tah = naTahu ? poradi.indexOf(naTahu) : -1;
      ["kryti", "uhyb", "proti", "odpociva"].forEach((k) => { if (naTahu) delete naTahu.st[k]; });
      const busy = m.busy_until && m.busy_until * 1000 > Date.now();
      hrac = !anim && !!(m.turn && m.turn === m.me && !busy && ja);
      if (!hrac) vybrano = null;
      kresliMenu();
    }
    const jmeno = (n) => { const [a, b] = String(n || "").split(" — "); return b ? b.charAt(0).toUpperCase() + b.slice(1) : a; };

    // ---------------- přehrání kroků ze serveru ----------------
    const vysOf = (d, dmg) => (d && d.crit && d.ok ? "krit" : d && d.ok ? "zasah" : dmg > 0 ? "klouz" : "vedle");
    const HERO_ANIM = { attack: "utok", heavy: "silny", quick: "vypad", counter: "utok",
      "u:silny": "silny", "u:stit": "stit", "u:mirena": "mirena", "u:nerv": "nerv", "u:finta": "finta", "u:posmesek": "posmesek", "ab:hrubost": "hrubost", "ab:rozmach": "rozmach", "ab:drtivy": "drtivyH", "ab:rozbit": "rozbit", "ab:boure": "boure",
      "ab:zaloha": "zaloha", "ab:podriznout": "zaloha", "ab:tisic": "tisic", "ab:trefa": "trefa", "ab:noha": "noha", "ab:smrtici": "smrtici", "ab:sipsrdce": "sipsrdce",
      "ab:dvojity": "dvojity", "ab:troji": "troji", "ab:dest": "dest", "ab:sipka": "sipka" };
    async function prehrajKrok(ev) {
      if (ev.t === "move") {
        const u = najdi("d:" + ev.uid); if (!u) return;
        if (ev.typ === "swap") { const o = najdiKoho(ev.s_kym); zvuk("krok"); await Promise.all([presun(u, ev.na, 460, 18), o ? presun(o, ev.z, 460, 8) : null]); }
        else if (ev.typ === "skok") { zvuk("svist"); await presun(u, ev.na, 620, 150); zvuk("zem"); cam.shake = 5; }
        else await presun(u, ev.na);
        return;
      }
      if (ev.t === "emove") {
        const u = najdi("n:" + ev.j); if (!u || ev.na == null) return;
        if (ev.typ === "skok") await ANIM.obchvat(u, ev.na); else { zvuk("svist"); await presun(u, ev.na, 380, u.vlk ? 30 : 0); }
        return;
      }
      if (ev.t === "pet") {
        const u = najdi("m:" + ev.uid); if (!u) return;
        const ps = ev.jev && ev.jev.p ? ev.jev.p[ev.uid] : null;
        if (ev.akce === "prichod") { u.x = -80; u.alpha = 1; ZDROJ = u; zvuk("tlapy"); const x1 = slotX(ps ?? u.slot); await tween(700, (q) => { u.x = -80 + (x1 + 80) * ease(q); }); u.slot = ps ?? u.slot; u.x = x1; bublina(u, "!", "#f3e7cc", 700); return; }
        if (ps != null && ps !== u.slot) await presun(u, ps, 320, u.letec ? 40 : 10);
        if (ev.akce === "brani") return ANIM.kryti(u);
        if (ev.akce === "ustup") return sleep(200);
        const t = ev.j != null ? najdi("n:" + ev.j) : null; if (!t) return;
        const d = ev.dice, dmg = Math.max(0, (ev.e_before || 0) - (ev.e_after || 0));
        return ANIM.utok(u, t, { vys: vysOf(d, dmg), dmg, k: d ? d.roll : 0, mod: d ? d.mod : 0, cil: d ? d.vs : 0, hpPo: ev.padl ? 0 : ev.e_after });
      }
      if (ev.t === "hero") {
        const u = najdi("d:" + ev.uid); if (!u) return;
        const akce = String(ev.akce || ev.move || "");
        const jevH = ev.jev && ev.jev.h ? ev.jev.h[ev.uid] : null;
        const t = ev.j != null ? najdi("n:" + ev.j) : null;
        const d = ev.dice;
        if (jevH != null && jevH !== u.slot && !["quick"].includes(akce)) await presun(u, jevH);
        else if (jevH != null && jevH !== u.slot) {   // výpad: rozběh se stopou
          for (let i = 0; i < 6; i++) FX.push({ typ: "duch", u, x: u.x, zivot: -i * 40, max: 320 });
          zvuk("svist"); const x0 = u.x, x1 = slotX(jevH); u.slot = jevH;
          await tween(240, (p) => { u.x = x0 + (x1 - x0) * easeIn(p); u.lean = .25 * smer(u); }); u.lean = 0;
        }
        const zasahovy = t && d && d.what === "OČ";
        if (zasahovy) {
          const dmg = Math.max(0, (ev.e_before || 0) - (ev.e_after || 0));
          const v = { vys: vysOf(d, dmg), dmg, k: d.roll, mod: d.mod, cil: d.vs, hpPo: ev.padl ? 0 : ev.e_after };
          let k = HERO_ANIM[akce] || "utok";
          if (ev.strel && !HERO_ANIM[akce]?.match(/trefa|noha|vystrel|dvojity|troji|dest|sipka|sipsrdce|smrtici|mirena|posmesek/)) k = akce === "heavy" ? "mirena" : "vystrel";
          await ANIM[k](u, t, v);
          return;
        }
        const kdo = ev.kdo ? najdi("d:" + ev.kdo) : null;
        const leceno = (() => { const m2 = /\+(\d+) živ/.exec(ev.line || ""); return m2 ? +m2[1] : 0; })();
        if (akce === "defend") return ANIM.kryti(u);
        if (akce === "dodge") return ANIM.uhyb(u);
        if (akce === "counter") return ANIM.proti(u);
        if (akce === "provok") return ANIM.provokace(u, t, d && d.ok);
        if (akce === "zastras") return ANIM.zastraseni(u, t, d && d.ok, d && d.crit);
        if (akce === "oddech") return ANIM.odpocinek(u);
        if (akce === "help") return ANIM.ruka(u, kdo);
        if (akce === "obvaz") return ANIM.obvaz(u, kdo || u, leceno);
        if (akce === "odvar") return ANIM.odvar(u, kdo || u, leceno);
        if (akce === "ab:koren") return ANIM.koren(u);
        if (akce === "ab:stit") return ANIM.zastit(u, kdo);
        if (akce === "ab:trik" && t) return ANIM.trik(u, t);
        if (/^ab:(odvar|zazracny|dym|kamen|zvednout|druhydech|nesmrtelnost)/.test(akce)) return ANIM.odvar(u, kdo || u, leceno);
        if (/^ab:(bylina|povzbudit|elixir|amulet)/.test(akce)) return ANIM.bylina(u, kdo || u);
        if (/^ab:/.test(akce)) return ANIM.kouzlo(u, t, /mor|cernasmrt|sipka|bomba/.test(akce) ? "#7fe07a" : /hlas|velitel|svolat|hraz|vyhen/.test(akce) ? "#e2b54a" : "#c79aff");
        if (akce === "item") return ANIM.odvar(u, u, leceno);
        return sleep(300);
      }
      if (ev.t === "enemy") {
        const u = ev.j != null ? najdi("n:" + ev.j) : U.find((x) => x.strana === "n" && !x.mrtvy);
        const t = String(ev.target || "").startsWith("p:") ? najdi("m:" + String(ev.target).slice(2)) : najdi("d:" + ev.target);
        if (!u || !t) return;
        if (ev.jev && ev.jev.e && ev.jev.e[ev.j] != null && ev.jev.e[ev.j] !== u.slot) await presun(u, ev.jev.e[ev.j], 380, u.vlk ? 30 : 0);
        if (ev.proc === "Sevření") bublina(u, "Neutečeš!", "#ff7a5a", 1600);
        const st = ev.style;
        if (st === "roar") return ANIM.rev(u);
        if (st === "guard") return ANIM.kryti(u);
        const d = ev.dice;
        const dmg = Math.max(0, (ev.h_before || 0) - (ev.h_after || 0));
        const v = { vys: ev.outcome ? "vedle" : vysOf(d, dmg), dmg, k: d ? d.roll : 0, mod: d ? d.mod : 0, cil: d ? d.vs : 0, hpPo: ev.h_after };
        if (ev.outcome === "parried") { FX.push({ typ: "odraz", x: (u.x + t.x) / 2, y: stred(t) - 30, zivot: 0, max: 500 }); zvuk("kov"); }
        if (ev.outcome === "dodged") await ANIM.uhyb(t);
        if (st === "strela") return ANIM.vystrel(u, t, v, u.nuz ? "nuz" : "sip");
        if (st === "crush") return ANIM.drtivy(u, t, v);
        if (st === "heavy" || st === "break") return ANIM.silny(u, t, v);
        return ANIM.utok(u, t, v);
      }
    }
    async function prehraj(a) {
      if (!a || !a.ev || a.seq === seq) return;
      seq = a.seq; anim = true; hrac = false; vybrano = null; kresliMenu();
      window.JEVISTE_HRAJE = (window.JEVISTE_HRAJE || 0) + 1;   // 1.1-35 (Pavel): zprávy (např. o prohře) počkají, až boj doběhne
      try { for (const ev of a.ev) { if (!zivy) break; await prehrajKrok(ev); await sleep(220); } }
      catch (err) { console.warn("Jeviště: krok animace", err); }
      finally { setTimeout(() => { window.JEVISTE_HRAJE = Math.max(0, (window.JEVISTE_HRAJE || 1) - 1); }, 2600); }
      // 1.1-0 (Pavel): po posledním tahu nápis Vítězství / Prohra
      const nep = U.filter((u) => u.strana === "n"), druz = U.filter((u) => u.strana === "d" && !u.pet);
      if (zivy && !TITUL && nep.length && nep.every((u) => u.mrtvy)) { titul("Vítězství", "Bojiště patří vám", "vyhra"); await sleep(2300); }
      else if (zivy && !TITUL && druz.length && druz.every((u) => u.mrtvy)) { titul("Prohra", "Tentokrát to nevyšlo", "prohra"); await sleep(2300); }
      anim = false;
    }
    let TITUL = null, UVOD = false;
    function titul(t, m, druh = "souboj") {   // velký nápis přes bojovou scénu (Souboj / Vítězství / Prohra)
      TITUL = { t, m, druh, zivot: 0, max: druh === "souboj" ? 2000 : 2600 };
      if (druh === "vyhra") { BLESK = .7; zvuk("tasit"); U.filter((u) => u.strana === "d" && !u.mrtvy).forEach((u) => tween(800, (p) => { u.yo = -Math.abs(Math.sin(p * Math.PI * 2)) * 16; }).then(() => { u.yo = 0; })); }
      if (druh === "souboj") zvuk("tasit");
    }
    function kresliTitul(dt) {
      if (!TITUL) return; TITUL.zivot += dt; const p = TITUL.zivot / TITUL.max; if (p >= 1) { TITUL = null; return; }
      const a = p < .12 ? p / .12 : p > .8 ? (1 - p) / .2 : 1, S = Math.min(UIS, 1.8), k = p < .12 ? zpetE(p / .12) : 1, y = H * .3;
      c.save(); c.globalAlpha = a;
      if (TITUL.druh === "prohra") { c.fillStyle = `rgba(0,0,0,${.45 * a})`; c.fillRect(0, 0, W, H); }
      const g = c.createLinearGradient(0, y - 80 * S, 0, y + 70 * S); g.addColorStop(0, "#0000"); g.addColorStop(.25, "#000a"); g.addColorStop(.75, "#000a"); g.addColorStop(1, "#0000");
      c.fillStyle = g; c.fillRect(0, y - 80 * S, W, 150 * S);
      c.textAlign = "center"; c.shadowColor = "#000"; c.shadowBlur = 12;
      c.font = `800 ${64 * S * k}px 'EB Garamond', Georgia, serif`; c.fillStyle = TITUL.druh === "prohra" ? "#c9463a" : "#e2b54a";
      c.fillText(TITUL.t.toUpperCase(), W / 2, y + 10 * S);
      c.font = `italic 600 ${24 * S}px 'EB Garamond', Georgia, serif`; c.fillStyle = "#f3e7cc"; c.fillText(TITUL.m, W / 2, y + 48 * S);
      c.restore();
    }

    // ---------------- ovládání ----------------
    const vzd = (a, b) => Math.abs(a.slot - b.slot);
    const naSlotu = (s) => U.find((u) => !u.mrtvy && u.slot === s);
    const cestaVolna = (a, b) => { const k = b > a ? 1 : -1; for (let s = a + k; s !== b; s += k) if (naSlotu(s)) return false; return true; };
    function dosazitelne(u, kroky) {   // nepřátelé, na které hrdina dosáhne (zblízka i po přiblížení o „kroky“ polí po volné cestě)
      const dos = ja ? ja.dosah : 1;
      return U.filter((t) => t.strana === "n" && !t.mrtvy).filter((t) => {
        const d = vzd(u, t);
        if (dos >= 99) return true;
        if (d <= dos && (d <= 1 || dos >= 2)) return true;
        if (!cestaVolna(u.slot, t.slot)) return false;
        return d - kroky <= dos;
      });
    }
    function moznosti(u) {
      if (opt.moznosti) return opt.moznosti(u, ja) || [];
      if (!ja) return [];
      if (ja.mazlicek_tah) {                                         // na tahu je mazlíček — pán mu zadá akci
        const mt = ja.mazlicek_tah;
        return [
          { k: "kousnuti", akce: "pet", jm: "Útok", sk: "utok", tr: "u", cena: 0, cil: "nepr", mazl: true, pop: `${mt.jm} zaútočí${mt.letec ? " z výšky (dolétne kamkoli) a označí cíl – druhové proti němu +2" : " – doběhne až o dvě pole"}.` },
          { k: "kryti", akce: "pet.brani", jm: "Bránit pána", sk: "ostatni", tr: "s", cena: 0, cil: "ja", primo: true, pop: `${mt.jm} se postaví k tobě a hlídá: rány na tebe −2 do jeho dalšího tahu.` },
          { k: "krokL", akce: "pet.ustup", jm: "Ustoupit", sk: "pohyb", tr: "g", cena: 0, cil: "ja", primo: true, pop: `${mt.jm} ustoupí o pole dozadu, pryč od nepřátel.` }];
      }
      const ceny = ja.ceny || {}, strel = ja.strel, z = [];
      z.push({ k: strel ? "vystrel" : "utok", akce: "attack", jm: strel ? "Výstřel" : "Útok", sk: "utok", tr: strel ? "p" : "u", cena: 0, cil: "nepr", kroky: 1,
        pop: strel ? "Střela přes celou bojovou scénu, zdarma. Na nepřítele hned vedle tebe s nevýhodou (hod 2× k20, platí horší)." : `Úder zblízka, zdarma. Dosah ${ja.dosah} ${ja.dosah > 1 ? "pole (ratiště)" : "pole – jen soused"}; když je cesta volná, k nepříteli dojdeš o pole.` });
      { const up = ja.utok_puvodu || { druh: strel ? "mirena" : "silny", jm: strel ? "Mířená střela" : "Silný úder", pop: "", nejde: null, dalka: strel };   // 1.1-12: útok původu
        z.push({ k: up.druh, akce: "heavy", jm: up.jm, sk: "utok", tr: up.dalka || strel ? "p" : "u", cena: ceny.heavy ?? up.cena ?? 3, cil: "nepr", kroky: up.dalka ? 0 : 1,
          pop: up.pop + (up.rust ? " " + up.rust : ""), nejde: up.nejde }); }   // 1.1-32: co útok s úrovní umí navíc
      z.push({ k: "vypad", akce: "quick", jm: "Výpad", sk: "utok", tr: strel ? "p" : "u", cena: ceny.quick ?? 2, cil: "nepr", kroky: strel ? 0 : 2,
        pop: strel ? "Rychlá střela: +2 k zásahu, slabší rána." : "Rozběhne se až o 2 pole k nepříteli a bodne: +2 k zásahu, −2 zranění." });
      (ja.schop || []).forEach((a) => z.push({ k: a.k, akce: "ab-" + a.k, jm: a.jm, sk: a.cil === "nepr" ? "spec" : "podpora", tr: "k", cena: a.cena, cil: a.cil === "nepr" ? "nepr" : "ja", kroky: a.strela || a.cil !== "nepr" ? 0 : 1,
        pop: `${a.pop} (zbývá ${a.zbyva}× v boji)`, nejde: a.nejde ? (a.zbyva <= 0 ? "Už vyčerpáno." : "Málo výdrže.") : null }));
      if ((ja.pres || []).length && !strel)                         // 1.1-15 (Pavel): bodnutí ratištěm přes druha stojí ⚡1 navíc
        z.forEach((o) => { if (["attack", "heavy", "quick"].includes(o.akce)) o.pop = `${o.pop || ""} Přes druha ⚡+1.`.trim(); });
      const sous = (dosah) => U.filter((t) => t.strana === "d" && !t.mrtvy && vzd(u, t) <= dosah);
      z.push({ k: "obvaz", akce: "obvaz", jm: `Obvaz ${ja.obvazy}`, sk: "podpora", tr: "o", cena: 0, cil: "druh", cile: () => sous(ja.ranhojic ? 2 : 1),
        pop: `Obváže sebe nebo souseda.${ja.ranhojic ? " Ranhojič léčí víc (Učenost) a dosáhne na 2 pole." : " Ranhojič obvazuje líp a dál."}`, nejde: ja.obvazy > 0 ? null : "Nemáš obvaz." });
      z.push({ k: "lektvar", akce: "odvar", jm: `Odvar ${ja.odvary}`, sk: "podpora", tr: "o", cena: 0, cil: ja.ranhojic ? "druh" : "ja", cile: () => sous(ja.ranhojic ? 2 : 0),
        pop: `Hojivý odvar.${ja.ranhojic ? " Ranhojič ho podá i druhovi do 2 polí a léčí víc." : " Vypiješ ho sám – druhovi ho podá jen ranhojič."}`, nejde: ja.odvary > 0 ? null : "Nemáš odvar." });
      z.push({ k: "ruka", akce: "help", jm: "Ruka", sk: "podpora", tr: "o", cena: 0, cil: "druh", cile: () => sous(1).filter((t) => t !== u),
        pop: "Podat ruku sousedovi: jeho příští útok má +2 k zásahu. Neléčí." });
      z.push({ k: "kryti", akce: "defend", jm: "Krytí", sk: "ostatni", tr: "s", cena: 0, cil: "ja", pop: "Kryje se: rány do tvého dalšího tahu −3 zranění (se štítem −4); drtivý úder a průraz projdou. Vrací výdrž (sedlák víc)." });
      z.push({ k: "uhyb", akce: "dodge", jm: "Úhyb", sk: "ostatni", tr: "s", cena: ceny.dodge ?? 2, cil: "ja", pop: "Příští rána na tebe má OČ +5. Kdo tě mine, odkryje se a tvůj další útok má výhodu." });
      z.push({ k: "proti", akce: "counter", jm: "Protiútok", sk: "ostatni", tr: "s", cena: ceny.counter ?? 2, cil: strel ? "ja" : "nepr", kroky: 0, pop: strel ? "Odskočí (OČ +5 na příští ránu) a vystřelí (−2 k zásahu)." : "Číhá: každá rána zblízka, která tě do tvého dalšího tahu mine, se útočníkovi hned vrátí." });
      z.push({ k: "zastraseni", akce: "zastras", jm: "Zastrašit", sk: "ostatni", tr: "s", cena: ceny.zastras ?? 1, cil: "nepr", kroky: 99, vsichni: true,   // 1.0-3-127 (Pavel)
        pop: "k20 + Výřečnost×2 proti 12 (pán místa 16): nepřítel couvne o 2 pole – nemá-li kam, uskočíš o 2 pole ty. Při kritickém úspěchu (20) uteče z boje (pán místa jen couvne)." });
      z.push({ k: "provokace", akce: "provok", jm: "Provokace", sk: "ostatni", tr: "s", cena: ceny.provok ?? 1, cil: "nepr", kroky: 99, vsichni: true, pop: "k20 + Výřečnost×2 proti 12: nepřátelé půjdou jen po tobě a cíl se rozzuřený odkryje (−2 OČ)." });
      { const s2 = ja.sada2 || {}, s2t = [s2["zbraň"], s2["štít"]].filter(Boolean).join(" + ");   // 1.0-3-99: dvě sady zbraní
        z.push({ k: "kryti", ik: "kryti", akce: "sada", jm: "Vyměnit zbraň", sk: "ostatni", tr: "s", cena: 0, cil: "ja",
          pop: s2t ? `Vezme do rukou vedlejší sadu: ${s2t}. Stojí celý tah.` : "Vedlejší sadu nemáš – nastav ji v Postavě → Výbava.", nejde: s2t ? null : "Nemáš vedlejší sadu." }); }
      z.push({ k: "odpocinek", akce: "oddech", jm: "Oddech", sk: "ostatni", tr: "s", cena: 0, cil: "ja", pop: "+3 výdrže, ale do dalšího tahu na tebe nepřítel útočí s +2." });
      if (ja.mazlicek_stranou) z.push({ k: "ruka", akce: "mazl", jm: ja.mazlicek_stranou.jm + " do boje", sk: "podpora", tr: "o", cena: 0, cil: "ja", primo: true,
        pop: `Pustíš ${ja.mazlicek_stranou.jm} do boje (${ja.mazlicek_stranou.hp}/${ja.mazlicek_stranou.max} životů). Postaví se vedle tebe a bude mít vlastní tah hned za tebou. Tah tím nekončí. Pozor: když v boji padne, zemře nadobro.` });
      (opt.dalsi ? opt.dalsi() : []).forEach((x) => z.push({ ...x, sk: "ostatni", tr: "m", cil: "ja", cena: 0 }));
      // 1.1-15 (Pavel): ⚡0 = vyčerpání — jediný tah je oddech (útěk zůstává)
      const vycerp = !ja.mazlicek_tah && u.vyd <= 0;
      return z.map((a) => ({ ...a, nejde: a.nejde || (vycerp && !["oddech", "flee", "mazl"].includes(a.akce) ? "Jsi vyčerpaný – musíš si oddechnout." : null)
        || (a.cena > 0 && u.vyd < a.cena ? "Málo výdrže." : null) }));
    }
    function platneCile(u, a) {
      if (a.mazl) return U.filter((t) => t.strana === "n" && !t.mrtvy && ((ja.mazlicek_tah || {}).cile || []).includes(t.j));
      if (a.cil === "ja") return [u];
      if (a.cil === "druh") return a.cile ? a.cile() : [u];
      if (a.vsichni) return U.filter((t) => t.strana === "n" && !t.mrtvy);
      return dosazitelne(u, a.kroky ?? 1);
    }
    const IKONA_AKCE = (a) => a.k in IKON ? a.k : a.akce?.startsWith("ab-") ? (IKON[a.k] ? a.k : "hvezda") : a.ik || "hvezda";
    function mkAk(a, u) {
      const b = document.createElement("button"); b.type = "button";
      const off = !!a.nejde || (a.cil !== "ja" && !platneCile(u, a).length);
      const duvod = a.nejde || (off ? (a.cil === "druh" ? "Nikdo na dosah." : "Nikdo na dosah – přistup krokem, skoč nebo použij výpad.") : "");
      b.className = "jev-ak " + a.tr + (off ? " off" : "") + (vybrano && vybrano.akce === a.akce ? " sel" : "");
      b.innerHTML = svg(IKONA_AKCE(a)) + `<span>${esc(a.jm)}</span>` + (a.cena > 0 ? `<b>⚡${a.cena}</b>` : "");
      b.title = `${a.jm}${a.cena > 0 ? ` (⚡${a.cena})` : ""} – ${a.pop || ""}${duvod ? " · " + duvod : ""}`;
      b.onclick = () => { if (off) { info(duvod || a.pop); return; } volba(u, a); if (vybrano === a) popis(a.jm, (a.pop || "") + (a.cena > 0 ? ` Stojí ⚡${a.cena}.` : "") + " Teď vyber cíl."); };
      naHover(b, a.jm + (a.cena > 0 ? ` (⚡${a.cena})` : ""), () => (a.pop || "") + (duvod ? " · " + duvod : ""));
      return b;
    }
    // Pavel: krok do stran a skok jsou vidět vždy — když nejdou, jsou zašedlé s důvodem (vedle stojí druh, nepřítel, konec jeviště)
    function vsechnyPohyby(u, platne) {
      const out = [], k = (x) => platne.find((p) => p.k === x);
      const duvod = (s, skok) => {
        if (s < 0 || s >= POLI) return "Tam už bojová scéna končí.";
        const o = naSlotu(s);
        if (o && o.strana === "d") return skok ? `Na tom poli stojí ${o.jm}.` : `Vedle stojí ${o.jm} – můžeš se s ${o.pet ? "ním" : "ním/ní"} prohodit, nebo přeskočit.`;
        if (o) return skok ? `Na tom poli stojí ${o.jm}.` : `Vedle stojí ${o.jm} – zaútoč, nebo ho přeskoč.`;
        return ja && ja.pohnul ? "V tomhle tahu už ses pohnul." : "Teď to nejde.";
      };
      for (const [z, d] of [["L", -1], ["P", 1]]) {
        out.push(k("mv." + z) || { k: "mv." + z, typ: "krok", s: u.slot + d, cena: 0, nejde: duvod(u.slot + d, false) });
      }
      platne.filter((p) => p.typ === "swap").forEach((p) => out.push(p));
      for (const [z, d] of [["LL", -2], ["PP", 2]]) {
        const p = k("mv." + z);
        out.push(p || { k: "mv." + z, typ: "skok", s: u.slot + d, cena: ({ kovar: 2, lapka: 0 })[u.puvod] ?? 1, nejde: duvod(u.slot + d, true) });
      }
      return out;
    }
    function mkPohyb(p) {
      const b = document.createElement("button"); b.type = "button";
      const skok = p.typ === "skok", draho = p.nejde || (p.cena > 0 && najdi("d:" + ST.me).vyd < p.cena);
      const kam = p.k.endsWith("L") ? "vlevo" : "vpravo", s = p.s_kym ? najdiKoho(p.s_kym) : null;
      b.className = "jev-ak g" + (draho ? " off" : "");
      b.innerHTML = svg(p.typ === "swap" ? "swap" : skok ? (kam === "vlevo" ? "skokL" : "skokP") : kam === "vlevo" ? "krokL" : "krokP")
        + `<span>${esc(p.typ === "swap" ? (s ? s.jm : "Výměna") : skok ? "Skok" : "Krok")}</span>` + (p.cena ? `<b>⚡${p.cena}</b>` : "");
      b.title = p.typ === "swap" ? `Prohodit se s ${s ? s.jm : "druhem"} – zdarma, tah tím nekončí.`
        : skok ? `Skok o dvě pole ${kam}${p.cena ? ` (⚡${p.cena})` : ""}, tah tím nekončí. Dostaneš se za nepřítele nebo pryč z jeho dosahu.`
          : `Krok ${kam}, zdarma, tah tím nekončí. Pozor – sevření: odejdeš-li krokem od nepřítele, dostaneš od něj volný úder (skokem ne).`;
      if (p.nejde) b.title = (skok ? "Skok " : "Krok ") + kam + " – " + p.nejde;
      b.onclick = () => { if (draho) { info(p.nejde || "Málo výdrže."); return; } odesli(p.k); };
      naHover(b, p.typ === "swap" ? "Výměna místa" : skok ? "Skok" : "Krok", () => b.title);
      return b;
    }
    let infoT = 0;
    // 1.0-3-85 (Pavel): popis akce v pravém panelu pod jevištěm (jako v návrhu) – drží se, dokud nenajedeš na jinou akci
    const popisy = new WeakMap();   // výchozí obsah panelu (kdo je na tahu) pro každé vykreslení stránky
    function popis(nadpis, text) {
      const el = opt.popisHost ? opt.popisHost() : null; if (!el) return false;
      if (!popisy.has(el)) popisy.set(el, el.innerHTML);
      if (!nadpis && !text) { el.innerHTML = popisy.get(el); return true; }
      el.innerHTML = `<h3>${esc(nadpis || "Ovládání")}</h3><p>${esc(text || "")}</p>`; return true;
    }
    function naHover(b, nadpis, text) { const f = () => popis(nadpis, text()); b.addEventListener("mouseenter", f); b.addEventListener("focus", f);
      b.addEventListener("mouseleave", () => { if (!vybrano) popis(); }); }
    function info(text) { if (popis("Pozor", text)) return; const el = root.querySelector(".jev-info"); if (!el) return; el.textContent = text || ""; el.hidden = !text; clearTimeout(infoT); if (text) infoT = setTimeout(() => { el.hidden = true; }, 4000); }
    async function odesli(akce) {
      vybrano = null; hrac = false; kresliMenu(); zvukInit();
      try { await opt.klik(akce); } catch (err) { console.warn(err); hrac = true; kresliMenu(); }
    }
    function volba(u, a) {
      if (a.vlastni) { vybrano = null; kresliMenu(); a.vlastni(); return; }
      if (a.primo) return odesli(a.akce);
      if (a.cil === "ja") return odesli(a.akce);         // 1.1-47 (Pavel): akce na sebe hned, potvrzuje se jen výběr cíle
      if (vybrano && vybrano.akce === a.akce) { vybrano = null; kresliMenu(); return; }
      vybrano = a; kresliMenu();
      const cile = platneCile(u, a);
      if (cile.length === 1 && a.cil === "nepr" && U.filter((t) => t.strana === "n" && !t.mrtvy).length === 1) info("Vyber cíl – klepni na nepřítele nebo na tlačítko s jeho jménem.");
    }
    function provedNa(u, a, t) {
      if (a.cil === "nepr") return odesli(`${a.akce}.t${t.j}`);
      if (a.cil === "druh") return odesli(`${a.akce}.u${t.uid}`);
      return odesli(a.akce);
    }
    // telefon na výšku a nízké jeviště (telefon na šířku): tlačítka pod obrazem, ať nezakrývají postavy
    // 1.0-3-76 (Pavel): tlačítka vždy pod obrazem (na telefonu na šířku vedle něj), v obraze nic nezakrývají
    const mob = () => !!(opt.panelHost && opt.panelHost());
    const kompakt = () => root.clientHeight < 520;
    function kresliMenu() {
      menuEl.innerHTML = ""; const pn = opt.panelHost ? opt.panelHost() : null; if (pn) pn.innerHTML = "";
      root.classList.toggle("mob", !!mob());
      if (!hrac || !ST) { if (pn && mob() && ST && ST.phase === "combat") pn.innerHTML = `<p class="jev-ceka">${anim ? "Probíhá tah…" : ST.turn === ST.me ? "" : esc(ST.tahSoupere || "Na tahu je jiný člen družiny nebo nepřítel…")}</p>`; return; }
      const u = ja && ja.mazlicek_tah ? najdi("m:" + ST.me) || najdi("d:" + ST.me) : najdi("d:" + ST.me); if (!u) return;
      let rady;
      if (vybrano) {
        const a = vybrano, cile = platneCile(u, a);
        const rr = [mkCil("Zpět", "", () => { vybrano = null; kresliMenu(); }, "zpet")];
        cile.forEach((t) => {
          const mal = a.cil === "druh" ? `${t.hp}/${t.max}` : a.cil === "nepr" ? `${t.hp}/${t.max}` : "";
          rr.push(mkCil(a.cil === "ja" ? "Provést: " + a.jm : t === u ? t.jm + " (sám)" : t.jm, mal, () => provedNa(u, a, t)));
        });
        rady = [rr];
      } else {
        const akce = moznosti(u), poh = ja.mazlicek_tah ? [] : vsechnyPohyby(u, ja.pohyby || []);
        const SK = [["utok", ja.mazlicek_tah ? "Tah mazlíčka: " + ja.mazlicek_tah.jm : "Útok"], ["spec", "Speciální"], ["podpora", "Podpora"], ["ostatni", "Ostatní"], ["pohyb", "Pohyb"]];
        const sk = SK.map(([k, jm]) => [jm, k === "pohyb" ? poh.map(mkPohyb).concat(akce.filter((a) => a.sk === k).map((a) => mkAk(a, u))) : akce.filter((a) => a.sk === k).map((a) => mkAk(a, u))]).filter((x) => x[1].length);
        const skupina = ([jm, btns]) => { const g = document.createElement("div"); g.className = "jev-skup" + (jm === "Pohyb" ? " poh" : ""); g.innerHTML = `<small>${jm}</small>`; const q = document.createElement("div"); q.className = "btns"; btns.forEach((b) => q.append(b)); g.append(q); return g; };
        const gs = sk.map(skupina);
        // Pavel: jako v návrhu – nahoře útok, speciální a podpora, pod tím ostatní a pohyb
        const prvni = ["Útok", "Speciální", "Podpora"];
        rady = (kompakt() && !mob()) || innerWidth < 760 ? [gs] : [gs.filter((g, i) => prvni.includes(sk[i][0])), gs.filter((g, i) => !prvni.includes(sk[i][0]))];
      }
      const sestav = (cil) => { const inf = document.createElement("div"); inf.className = "jev-info"; inf.hidden = true; cil.append(inf);
        rady.forEach((rr) => { if (!rr.length) return; const d = document.createElement("div"); d.className = "rada"; rr.forEach((b) => d.append(b)); cil.append(d); }); };
      if (mob() && pn) { sestav(pn); return; }
      const dock = document.createElement("div"); dock.className = "jev-dock" + (kompakt() ? " kompakt" : ""); sestav(dock); menuEl.append(dock);
      const k = root.clientWidth / W;
      menuEl.dataset.p = PASKA;
      if (kompakt()) { dock.style.transform = "none"; dock.style.left = "6px"; dock.style.top = (PASKA * k + 4) + "px"; dock.style.maxWidth = "66%"; dock.style.alignItems = "flex-start"; menuEl.dataset.x = u.x; return; }
      const sw = root.clientWidth, top = Math.min(Math.max(dock.offsetHeight + PASKA * k + 6, (hlava(u) - 34) * k), Math.max(dock.offsetHeight + PASKA * k + 6, (ZEM - 60) * k));
      const x = Math.max(dock.offsetWidth / 2 + 6, Math.min(sw - dock.offsetWidth / 2 - 6, u.x * k));
      dock.style.left = x + "px"; dock.style.top = top + "px"; menuEl.dataset.x = u.x; menuEl.dataset.p = PASKA;
    }
    function mkCil(text, mal, fn, cls = "") {
      const b = document.createElement("button"); b.type = "button"; b.className = "jev-cil " + cls;
      b.innerHTML = `${esc(text)}${mal ? `<small>${esc(mal)}</small>` : ""}`; b.onclick = fn; return b;
    }
    const podKurzorem = (ev) => {
      const b = cv.getBoundingClientRect(), x = (ev.clientX - b.left) / b.width * W, y = (ev.clientY - b.top) / b.height * H;
      const z = U.filter((u) => !u.mrtvy && Math.abs(u.x - x) < Math.max(60, u.vys * .3) && y > hlava(u) - 20 && y < ZEM + 20);   // větší postavy se překrývají – vyhrává ta nejblíž kurzoru
      return z.sort((a, b2) => Math.abs(a.x - x) - Math.abs(b2.x - x))[0] || null;
    };
    cv.addEventListener("pointermove", (ev) => { hover = podKurzorem(ev); const u = ST && najdi("d:" + ST.me); cv.style.cursor = hrac && vybrano && hover && u && platneCile(u, vybrano).includes(hover) ? kurzorAkce(vybrano, u, hover) : ""; });
    // 1.0-3-121 (Pavel): vlastní kurzory — meč na nepřítele zblízka, luk na střelu, rukavice na spojence / sebe
    function kurzorAkce(a, u, t) {
      if (a.cil !== "nepr" || t === u) return "var(--k-klik)";
      return a.tr === "p" || a.strela || (a.kroky === 0 && a.sk === "spec") ? "var(--k-luk)" : "var(--k-mec)";
    }
    cv.addEventListener("click", (ev) => {
      zvukInit();
      if (!hrac || !vybrano) return; const t = podKurzorem(ev), u = najdi("d:" + ST.me);
      if (t && u && platneCile(u, vybrano).includes(t)) provedNa(u, vybrano, t);
    });
    // 1.1-47 (Pavel): rychlé akce boje klávesami 1–0 (na české klávesnici + ě š č ř ž ý á í é) – nastavení v Ostatní → Nastavení → Ovládání.
    // Akce na sebe se provede hned, u akce s cílem se otevře výběr cíle; stejná klávesa znovu (nebo Enter) vybere cíl, když je jen jeden.
    const shodaKlavesy = (a, kod) => {
      if (!a || !kod) return false;
      const ab = /^ab(\d)$/.exec(kod);
      if (ab) return a.akce && a.akce.startsWith("ab-") && moznosti(najdi("d:" + ST.me)).filter((x) => x.akce && x.akce.startsWith("ab-"))[ab[1] - 1] === a;
      return a.akce === kod || String(a.akce || "").endsWith(":" + kod);
    };
    const onKey = (e) => {
      if (e.key === "Escape" && vybrano) { vybrano = null; kresliMenu(); return; }
      if (!zivy || !hrac || !ST || !root.isConnected || e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
      if (e.target && e.target.closest && e.target.closest("input,textarea,select,[contenteditable]")) return;
      const u = ja && ja.mazlicek_tah ? najdi("m:" + ST.me) || najdi("d:" + ST.me) : najdi("d:" + ST.me); if (!u) return;
      if (e.key === "Enter" && vybrano) { const c = platneCile(u, vybrano); if (c.length) { e.preventDefault(); provedNa(u, vybrano, c[0]); } return; }
      const d = /^(?:Digit|Numpad)(\d)$/.exec(e.code || ""); if (!d) return;
      const kod = ((window.bojKlavesy && window.bojKlavesy()) || [])[d[1] === "0" ? 9 : +d[1] - 1];
      if (!kod) return;
      e.preventDefault();
      if (vybrano && shodaKlavesy(vybrano, kod)) { const c = platneCile(u, vybrano); if (c.length === 1) provedNa(u, vybrano, c[0]); else info("Vyber cíl – klepni na něj nebo na tlačítko s jeho jménem."); return; }
      if (kod.startsWith("mv.")) {
        const p = ja && !ja.mazlicek_tah ? (ja.pohyby || []).find((x) => x.k === kod) : null;
        if (!p) { info("Tenhle pohyb teď nejde."); return; }
        if (p.cena > 0 && najdi("d:" + ST.me).vyd < p.cena) { info("Málo výdrže."); return; }
        vybrano = null; return odesli(p.k);
      }
      const a = moznosti(u).find((x) => shodaKlavesy(x, kod));
      if (!a) { info("Tuhle akci teď nemáš."); return; }
      const off = !!a.nejde || (a.cil !== "ja" && !a.vlastni && !a.primo && !platneCile(u, a).length);
      if (off) { info(a.nejde || (a.cil === "druh" ? "Nikdo na dosah." : "Nikdo na dosah – přistup krokem, skoč nebo použij výpad.")); return; }
      vybrano = null; volba(u, a);
      if (vybrano === a) popis(a.jm, (a.pop || "") + " Teď vyber cíl (stejná klávesa nebo Enter = jediný cíl).");
    };
    addEventListener("keydown", onKey);
    const onResize = () => kresliMenu();
    addEventListener("resize", onResize);

    // ---------------- zvuk v rohu ----------------
    const zb = root.querySelector("[data-zvuk]"), zp = root.querySelector(".jev-zv"), zr = zp.querySelector("input"), zt = zp.querySelector(".jev-ztlum");
    const zvPanel = () => { const V = (window.Zvuk && window.Zvuk.V) || {}; zr.value = Math.round((V.boj ?? .8) * 100); zp.querySelector("span").textContent = zr.value + " %";
      zt.textContent = V.off_boj ? "Zapnout zvuk boje" : "Ztlumit boj"; zb.innerHTML = svg(V.off_boj || V.on === false ? "zvukVyp" : "zvukZap"); };
    zb.onclick = (e) => { e.stopPropagation(); zvukInit(); zp.hidden = !zp.hidden; zvPanel(); };
    zr.oninput = () => { if (window.Zvuk) { window.Zvuk.set("boj", zr.value / 100); if (zr.value > 0) window.Zvuk.set("off_boj", false); } zvPanel(); };
    zr.onchange = () => zvuk("svist");
    zt.onclick = () => { if (window.Zvuk) window.Zvuk.set("off_boj", !window.Zvuk.V.off_boj); zvPanel(); };
    zp.onclick = (e) => e.stopPropagation();
    const zavriZv = () => { zp.hidden = true; };
    document.addEventListener("click", zavriZv);
    zvPanel();
    root.addEventListener("pointerdown", zvukInit, { once: true });

    // ---------------- kreslení ----------------
    const prevrat = (u) => (u.pohled === "R" && smer(u) < 0) || (u.pohled === "L" && smer(u) > 0);
    function kresliFigura(u) {
      const im = obr(u);
      if (!im) { c.save(); c.globalAlpha = .35 * u.alpha; c.fillStyle = "#000"; c.beginPath(); c.ellipse(u.x, ZEM - u.vys * .45, u.vys * .16, u.vys * .45, 0, 0, 7); c.fill(); c.restore(); return; }
      const [iw, ih] = rozmer(im), h = u.vys, w = iw / ih * h;
      const ted = performance.now(), dech = u.mrtvy ? 0 : Math.sin(ted / 520 + u.slot * 1.7) * .012;   // klidové dýchání
      c.save(); c.globalAlpha = u.alpha; c.translate(u.x, ZEM + u.yo - (u.letec ? 150 + Math.sin(ted / 300 + u.slot) * 8 : 0)); c.rotate(u.lean + (u.mrtvy ? 0 : Math.sin(ted / 900 + u.slot) * .01));
      c.scale((prevrat(u) ? -1 : 1) * (u.sx ?? 1) * (1 - dech * .5), u.sy * (1 + dech));
      if (u.flash > 0 || u.tmavy) { const fl = q10(u.flash), tm = q10(u.tmavy || 0);
        kresliFiltr(im, tm ? `brightness(${1 - tm * .85}) saturate(.3)` : fl > .45 ? `brightness(${1 + fl * 2.2}) saturate(${1 - fl * .7})` : `sepia(${fl * 1.6}) saturate(${1 + fl * 6}) hue-rotate(${-30 * fl}deg) brightness(${1 + fl})`, -w / 2, -h, w, h); }
      else if (u.zare > 0) { const a0 = c.globalAlpha; c.globalAlpha = a0 * (.75 + .25 * Math.sin(ted / 90));   // záře pulzuje průhledností, ne přepočtem filtru
        kresliFiltr(im, `drop-shadow(0 0 16px ${u.zareB || "#ffb347"}) drop-shadow(0 0 8px ${u.zareB || "#ffb347"})`, -w / 2, -h, w, h, 40); c.globalAlpha = a0;
        kresliFiltr(im, "brightness(1.12)", -w / 2, -h, w, h); }
      else c.drawImage(im, -w / 2, -h, w, h);
      c.restore();
    }
    // Pavel 9. 12.: „animace boje mi přijde trhaná“ – ctx.filter (jas, sépie, záře) se počítal při každém snímku
    // pro každou postavu i každého ducha stopy. Teď se obarvená podoba spočítá jednou a uloží (FILTR), kreslí se hotová.
    const FILTR = new WeakMap(), FILTR_MAX = 420;   // obrázek (i složená postava na canvasu) → jeho obarvené podoby
    function filtrovany(im, f, okraj = 0) {
      let M = FILTR.get(im); if (!M) { M = new Map(); FILTR.set(im, M); }
      const kl = f + "|" + okraj; let x = M.get(kl); if (x) return x;
      const [iw, ih] = rozmer(im); if (!iw || !ih) return null;
      const k = Math.min(1, FILTR_MAX / ih), w = Math.round(iw * k), h = Math.round(ih * k), o = Math.round(okraj * k);
      const cv = document.createElement("canvas"); cv.width = w + 2 * o; cv.height = h + 2 * o;
      const g = cv.getContext("2d"); if (!g) return null; g.filter = f; g.drawImage(im, o, o, w, h);
      x = { cv, o: o / h }; if (M.size > 60) M.delete(M.keys().next().value); M.set(kl, x); return x;
    }
    function kresliFiltr(im, f, x, y, w, h, okraj = 0) {   // jako drawImage(im, x, y, w, h), jen s hotovým filtrem
      let z = null; try { z = filtrovany(im, f, okraj); } catch (e) { z = null; }   // 1.1-10: když prohlížeč další plátno nedá, kreslí se bez filtru
      if (!z) { c.drawImage(im, x, y, w, h); return; }
      const o = z.o * h; c.drawImage(z.cv, x - o, y - o, w + 2 * o, h + 2 * o);
    }
    const q10 = (v) => Math.round(v * 10) / 10;
    const IKIMG = new Map();
    function ikImg(k, barva = "#f3e7cc") {
      const kl = k + barva; if (IKIMG.has(kl)) return IKIMG.get(kl);
      const im = new Image(); im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="96" height="96" fill="none" stroke="${barva}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${IKON[k] || ""}</svg>`);
      IKIMG.set(kl, im); return im;
    }
    function kresliIk(k, x, y, vel, barva, pozadiK) {
      if (pozadiK) { c.beginPath(); c.arc(x, y, vel * .72, 0, 7); c.fillStyle = pozadiK; c.fill(); c.lineWidth = 1.5; c.strokeStyle = "#0008"; c.stroke(); }
      const im = ikImg(k, barva); if (im.complete && im.naturalWidth) c.drawImage(im, x - vel / 2, y - vel / 2, vel, vel);
    }
    const ZAMER = { attack: ["utok", "Útok"], heavy: ["silny", "Silný úder"], quick: ["vypad", "Výpad"], guard: ["kryti", "Krytí"], crush: ["drtivy", "Drtivý úder"], roar: ["rev", "Řev"], break: ["silny", "Průraz"] };
    function kresliStavy(u) {
      if (u.mrtvy) return;
      const S = UIS, malo = S > 1.15, y = ZEM + 14 * S, w = malo ? 120 : 96, bh = malo ? 7 * Math.min(S, 1.6) : 13;
      c.fillStyle = "#000a"; c.fillRect(u.x - w / 2 - 2, y - 2, w + 4, bh + 4);
      c.fillStyle = u.strana === "d" ? "#6fbf5a" : "#d0493a"; c.fillRect(u.x - w / 2, y, w * Math.max(0, u.hp) / Math.max(1, u.max), bh);
      c.textAlign = "center"; c.fillStyle = "#f3e7cc"; c.shadowColor = "#000"; c.shadowBlur = 4;
      if (!malo) {
        c.font = "700 11px 'EB Garamond', Georgia, serif"; c.fillText(`${u.hp}/${u.max}`, u.x, y + 10.5);
        c.font = "600 15px 'EB Garamond', Georgia, serif"; c.fillText(u.jm, u.x, y + 30); c.shadowBlur = 0;
        if (u.vydMax) for (let i = 0; i < u.vydMax; i++) { c.beginPath(); c.arc(u.x - (u.vydMax - 1) * 6 + i * 12, y + 42, 4, 0, 7); c.fillStyle = i < u.vyd ? "#ffd75e" : "#4a3a22"; c.fill(); }
      } else {
        c.font = `700 ${14 * S}px 'EB Garamond', Georgia, serif`; c.fillText(`${u.hp}`, u.x, y + bh + 15 * S);
        if (u.vydMax) { c.fillStyle = "#ffd75e"; c.fillText(`⚡${u.vyd}`, u.x, y + bh + 30 * S); }
        c.shadowBlur = 0;
      }
      // 1.1-0 (Pavel: „ikonky jsou malé a lidi jim nerozumí“): stav nad postavou jako čitelný štítek s ikonou a slovem
      const ik = [["kryti", u.st.kryti, "#e2b54a", "Kryje se"], ["uhyb", u.st.uhyb, "#8fc6ff", "Uhýbá"], ["proti", u.st.proti, "#8fc6ff", "Čeká na protiútok"], ["odpocinek", u.st.odpociva, "#cfe6ff", "Odpočívá"],
        ["zpomalen", u.noha, "#8fc6ff", "Zpomalený"], ["odkryt", u.odkryt, "#ff6a5a", "Odkrytý"], ["znacka", u.znacka, "#ffd75e", "Označený"],
        ["odpocinek", u.strana === "n" && u.vydMax && u.vyd <= 0, "#cfe6ff", "Bez dechu"]].filter((x) => x[1]);
      if (!anim || u.strana === "d") ik.forEach(([k, , b, text], i) => stitek(k, text, b, u.x, ZEM - u.vys * u.sy + u.yo - 22 * Math.min(S, 2) - i * 34 * Math.min(S, 2), "#1a120be0"));
      if (u.st.kryti) { c.save(); c.globalAlpha = .28 + .08 * Math.sin(performance.now() / 200); c.strokeStyle = "#e2b54a"; c.lineWidth = 6;
        const sd = smer(u); c.beginPath(); c.ellipse(u.x + sd * 50, ZEM - u.vys * .5, 34, u.vys * .5, 0, sd > 0 ? -1.4 : Math.PI - 1.4, sd > 0 ? 1.4 : Math.PI + 1.4); c.stroke(); c.restore(); }
      if (u.strana === "n" && u.zamer && ZAMER[u.zamer] && !anim) {
        const [zk0, txt0] = ZAMER[u.zamer], zk = u.vlk && zk0 === "utok" ? "kousnuti" : zk0, hroz = u.zamer === "crush" || u.zamer === "heavy" || u.zamer === "break";
        const text = "Chystá: " + (u.vlk && u.zamer === "attack" ? "kousnutí" : txt0.toLowerCase()) + (u.cil && !["guard", "roar"].includes(u.zamer) ? " → " + u.cil : "");
        const by = hlava(u) - 24 * Math.min(UIS, 2) - ik.length * 34 * Math.min(UIS, 2);
        stitek(zk, text, hroz ? "#ff7a5a" : "#f3e7cc", u.x, by, "#2a0f0ae8", hroz ? "#ff5a3c" : "#a0483a");
      }
    }
    let STITKY = [];
    function stitek(k, text, barva, x, y, pozadi = "#1a120be0", ramecek = "#7a5a32") {   // ikona + slovo v rámečku, dost velké i na telefonu
      const S = Math.min(UIS, 2.2), iv = 22 * S, pad = 8 * S; c.save();
      c.font = `700 ${17 * S}px 'EB Garamond', Georgia, serif`; const tw = c.measureText(text).width + iv + pad * 3, h = 30 * S;
      const bx = Math.max(6, Math.min(W - tw - 6, x - tw / 2));
      for (let n = 0; n < 8 && STITKY.some((r) => bx < r[0] + r[2] + 4 && bx + tw + 4 > r[0] && y - h < r[1] + 4 && y + 4 > r[1] - r[3]); n++) y -= h + 6;   // štítky se nepřekrývají
      STITKY.push([bx, y, tw, h]);
      c.fillStyle = pozadi; c.strokeStyle = ramecek; c.lineWidth = 2; c.beginPath(); c.roundRect(bx, y - h, tw, h, 8 * S); c.fill(); c.stroke();
      kresliIk(k, bx + pad + iv / 2, y - h / 2, iv, barva);
      c.textAlign = "left"; c.fillStyle = barva; c.shadowColor = "#000"; c.shadowBlur = 3; c.fillText(text, bx + pad * 2 + iv, y - h / 2 + 6 * S); c.restore();
    }
    function kresliZem() {
      const u = hrac && ST ? najdi("d:" + ST.me) : null, a = vybrano, cile = u && a ? platneCile(u, a) : [];
      for (let s = 0; s < POLI; s++) {
        const x = slotX(s); let barva = "#ffffff14";
        if (u && a && a.cil === "nepr" && !a.vsichni) { const d = Math.abs(s - u.slot); if (d > 0) {
          if (ja && ja.strel) barva = d === 1 ? "#ffb44a40" : "#e2b54a3a";
          else if (d <= (ja ? ja.dosah : 1) + (a.kroky || 0)) barva = "#c4473a40"; } }
        c.beginPath(); c.ellipse(x, ZEM + 4, 58, 13, 0, 0, 7); c.fillStyle = barva; c.fill();
      }
      const naTahu = tah >= 0 ? poradi[tah] : null;
      if (naTahu && !naTahu.mrtvy && !anim) { c.beginPath(); c.ellipse(naTahu.x, ZEM + 4, 62, 15, 0, 0, 7); c.strokeStyle = "#e2b54a"; c.lineWidth = 3 + Math.sin(performance.now() / 180); c.stroke(); }
      cile.forEach((t) => { if (t === u) return; c.beginPath(); c.ellipse(t.x, ZEM + 4, 64, 15, 0, 0, 7); c.strokeStyle = a.cil === "druh" ? "#8fe07f" : ja && ja.strel ? "#ffd75e" : "#ff6a5a"; c.setLineDash([10, 8]); c.lineDashOffset = -performance.now() / 30; c.lineWidth = 3; c.stroke(); c.setLineDash([]); });
      if (u && a && hover && cile.includes(hover) && ja && ja.strel && a.cil === "nepr") { c.save(); c.strokeStyle = "#ffd75e88"; c.setLineDash([6, 10]); c.lineWidth = 2; c.beginPath(); const x0 = u.x + 40, y0 = ZEM - u.vys * .62, x1 = hover.x, y1 = stred(hover);
        c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2, Math.min(y0, y1) - Math.abs(x1 - x0) * .22, x1, y1); c.stroke(); c.restore(); }
    }
    function kresliFX(dt) {
      for (let i = FX.length - 1; i >= 0; i--) {
        const f = FX[i]; f.zivot += dt; if (f.zivot > f.max) { FX.splice(i, 1); continue; } if (f.zivot < 0) continue;
        const p = f.zivot / f.max; c.save();
        switch (f.typ) {
          case "sek": { const a0 = f.shora ? -2.2 : -1.2, a1 = f.shora ? .9 : 1.2, k = ease(Math.min(1, p * 2.2)), sm = f.smer;
            c.globalAlpha = 1 - p; c.lineCap = "round"; c.shadowColor = f.barva; c.shadowBlur = 22;
            for (let j = 0; j < 3; j++) { c.beginPath(); c.lineWidth = f.sirka * (1 - j * .3); c.strokeStyle = j ? f.barva : "#fff";
              const s0 = a0, s1 = a0 + (a1 - a0) * k; c.arc(f.x, f.y, f.r - j * 6, sm > 0 ? s0 : Math.PI - s1, sm > 0 ? s1 : Math.PI - s0); c.stroke(); } break; }
          case "bodnuti": { c.globalAlpha = 1 - p; c.strokeStyle = "#fff6d6"; c.shadowColor = "#ffd27a"; c.shadowBlur = 20; c.lineCap = "round";
            c.lineWidth = 10 * (1 - p); c.beginPath(); c.moveTo(f.x, f.y); c.lineTo(f.x + f.d * ease(Math.min(1, p * 3)), f.y); c.stroke(); break; }
          case "drapy": { c.globalAlpha = 1 - p * p; c.strokeStyle = "#d23a2a"; c.lineWidth = 7; c.lineCap = "round"; c.shadowColor = "#600"; c.shadowBlur = 8;
            for (let j = -1; j <= 1; j++) { const k = Math.min(1, p * 4); c.beginPath(); c.moveTo(f.x - 40 + j * 22, f.y - 50); c.lineTo(f.x - 40 + j * 22 + 80 * k, f.y - 50 + 90 * k); c.stroke(); } break; }
          case "vlna": c.globalAlpha = 1 - p; c.strokeStyle = f.barva; c.lineWidth = f.sirka * (1 - p); c.beginPath(); c.ellipse(f.x, f.y, f.r * ease(p), f.r * ease(p) * (f.y > ZEM - 20 ? .22 : 1), 0, 0, 7); c.stroke(); break;
          case "cislo": { const k = ease(Math.min(1, p * 4)); c.globalAlpha = p > .7 ? (1 - p) / .3 : 1; c.font = `800 ${f.vel * Math.pow(UIS, .7) * (.6 + .4 * k)}px 'EB Garamond', Georgia, serif`; c.textAlign = "center";
            c.lineWidth = 6; c.strokeStyle = "#000c"; c.strokeText(f.text, f.x, f.y - p * 60); c.fillStyle = f.barva; c.fillText(f.text, f.x, f.y - p * 60); break; }
          case "hod": { const u = f.u; c.globalAlpha = p > .8 ? (1 - p) / .2 : Math.min(1, p * 6); c.font = `700 ${13 * Math.min(UIS, 1.8)}px 'EB Garamond', Georgia, serif`; c.textAlign = "center";
            c.lineWidth = 4; c.strokeStyle = "#000c"; const yy = hlava(u) - 92 * Math.min(UIS, 1.5); c.strokeText(f.text, u.x, yy); c.fillStyle = "#e8dcc0"; c.fillText(f.text, u.x, yy); break; }
          case "bublina": { const u = f.u, S = Math.min(UIS, 1.8), by = hlava(u) - 70 * S; c.font = `600 ${18 * S}px 'EB Garamond', Georgia, serif`; const tw = c.measureText(f.text).width + 26;
            c.globalAlpha = p > .85 ? (1 - p) / .15 : Math.min(1, p * 8); c.fillStyle = "#f7ecd2"; c.strokeStyle = "#3a2a1b"; c.lineWidth = 2.5;
            const bx = Math.max(10, Math.min(W - tw - 10, u.x - tw / 2)); c.beginPath(); c.roundRect(bx, by - 26 * S, tw, 38 * S, 12); c.fill(); c.stroke();
            c.beginPath(); c.moveTo(u.x - 8, by + 12); c.lineTo(u.x, by + 26); c.lineTo(u.x + 8, by + 12); c.fill(); c.fillStyle = f.barva === "#f3e7cc" ? "#2a1d13" : f.barva; c.textAlign = "center"; c.fillText(f.text, bx + tw / 2, by); break; }
          case "sip": case "nuz": {
            c.globalAlpha = f.trci ? 1 - p : 1;
            if (!f.trci) { c.strokeStyle = f.barva; c.lineWidth = f.zare ? 6 : 3; c.shadowColor = f.barva; c.shadowBlur = f.zare ? 18 : 6; c.beginPath(); f.stopa.forEach(([x, y], j) => (j ? c.lineTo(x, y) : c.moveTo(x, y))); c.globalAlpha = .55; c.stroke(); c.globalAlpha = 1; c.shadowBlur = 0; }
            c.translate(f.x, f.y); c.rotate(f.typ === "nuz" && !f.trci ? f.rot || 0 : f.trci ? f.uhel + .5 : f.uhel);
            if (f.typ === "nuz") { c.fillStyle = "#d9dde2"; c.beginPath(); c.moveTo(16, 0); c.lineTo(-4, -4); c.lineTo(-4, 4); c.fill(); c.fillStyle = "#5a3a22"; c.fillRect(-14, -3, 10, 6); }
            else { c.strokeStyle = "#6b4a2a"; c.lineWidth = 3; c.beginPath(); c.moveTo(-34, 0); c.lineTo(10, 0); c.stroke(); c.fillStyle = "#c9ccd0"; c.beginPath(); c.moveTo(18, 0); c.lineTo(8, -5); c.lineTo(8, 5); c.fill();
              c.fillStyle = "#e9e2d0"; c.beginPath(); c.moveTo(-34, 0); c.lineTo(-26, -6); c.lineTo(-22, 0); c.lineTo(-26, 6); c.fill(); } break; }
          case "trci": { const t = f.t; if (t.mrtvy) break; c.globalAlpha = p > .8 ? (1 - p) / .2 : 1; c.translate(t.x - smer(t) * -14, stred(t) - 10 + f.dy); c.rotate(smer(t) > 0 ? Math.PI + .3 : -.3);
            c.strokeStyle = "#6b4a2a"; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0); c.lineTo(-30, 0); c.stroke(); c.fillStyle = "#e9e2d0"; c.fillRect(-34, -4, 8, 8); break; }
          case "hledi": { const t = f.t, k = 1 - ease(Math.min(1, p * 1.3)), rr = 30 + 90 * k; c.translate(t.x, stred(t) - 10); c.rotate(k * 1.5); c.globalAlpha = Math.min(1, p * 4) * (p > .9 ? (1 - p) * 10 : 1);
            c.strokeStyle = f.barva; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, rr, 0, 7); c.stroke(); if (f.dvoji) { c.beginPath(); c.arc(0, 0, rr * .55, 0, 7); c.stroke(); }
            for (let j = 0; j < 4; j++) { c.rotate(Math.PI / 2); c.beginPath(); c.moveTo(rr - 14, 0); c.lineTo(rr + 14, 0); c.stroke(); } break; }
          case "napnuti": { const u = f.u; c.globalAlpha = 1 - p; c.strokeStyle = "#fff4c8"; c.lineWidth = 2; c.shadowColor = "#ffd75e"; c.shadowBlur = 10;
            c.beginPath(); c.moveTo(u.x + 30 * smer(u), ZEM - u.vys * .85); c.quadraticCurveTo(u.x - (10 + 20 * Math.sin(p * Math.PI)) * smer(u), ZEM - u.vys * .62, u.x + 30 * smer(u), ZEM - u.vys * .38); c.stroke(); break; }
          case "duch": { const u = f.u, im = obr(u); if (!im) break; const [iw, ih] = rozmer(im), h = u.vys, w = iw / ih * h;
            if (prevrat(u)) { c.translate(f.x * 2, 0); c.scale(-1, 1); }
            c.globalAlpha = .35 * (1 - p); kresliFiltr(im, f.modry ? "sepia(1) hue-rotate(170deg) saturate(3) brightness(1.3)" : "brightness(2) saturate(0)", f.x - w / 2, ZEM - h, w, h); break; }
          case "duch2": { const u = f.u, im = obr(u); if (!im) break; const [iw, ih] = rozmer(im), h = u.vys, w = iw / ih * h;
            c.globalAlpha = .3 * (1 - p) * u.alpha; c.translate(f.x, ZEM + f.yo); c.rotate(f.lean); c.scale((prevrat(u) ? -1 : 1) * f.sx, f.sy);
            kresliFiltr(im, f.modry ? "sepia(1) hue-rotate(170deg) saturate(3) brightness(1.4)" : "sepia(1) saturate(2) brightness(1.7)", -w / 2, -h, w, h); break; }
          case "ikona": { const u = f.u, k = p < .15 ? zpetE(p / .15) : 1, S = Math.min(UIS, 2.2), vel = 46 * S * k, yy = hlava(u) - 70 * S - p * 20;
            c.globalAlpha = p > .8 ? (1 - p) / .2 : 1; kresliIk(f.k, u.x, yy, vel, f.barva, f.pozadi);
            if (f.text) { c.font = `800 ${24 * S * k}px 'EB Garamond', Georgia, serif`; c.textAlign = "center"; c.lineJoin = "round"; c.lineWidth = 7 * S; c.strokeStyle = "#140c06";
              const tx = Math.max(110 * S, Math.min(W - 110 * S, u.x)); c.strokeText(f.text.toUpperCase(), tx, yy + vel * .5 + 26 * S); c.fillStyle = f.barva; c.fillText(f.text.toUpperCase(), tx, yy + vel * .5 + 26 * S); }
            break; }
          case "stit": { const u = f.u, k = ease(Math.min(1, p * 3)), x = u.x + smer(u) * 58, y = stred(u) - 20;
            c.globalAlpha = (p > .6 ? (1 - p) / .4 : 1) * .85; c.strokeStyle = "#9fd0ff"; c.shadowColor = "#4f86c6"; c.shadowBlur = 22; c.lineCap = "round";
            for (let j = 0; j < 3; j++) { c.lineWidth = 7 - j * 2; c.beginPath(); c.ellipse(x + smer(u) * j * 9, y, (20 + j * 6) * k, (86 + j * 12) * k, 0, smer(u) > 0 ? -1.3 : Math.PI - 1.3, smer(u) > 0 ? 1.3 : Math.PI + 1.3); c.stroke(); } break; }
          case "rozmach": { const k = ease(Math.min(1, p * 2.4)); c.globalAlpha = 1 - easeIn(p); c.lineCap = "round"; c.shadowColor = "#ffcf7a"; c.shadowBlur = 26;
            c.translate(f.x, f.y); c.scale(f.smer, 1);
            for (let j = 0; j < 3; j++) { c.beginPath(); c.lineWidth = (30 - j * 9); c.strokeStyle = j ? "#ffcf7a" : "#fffbe8";
              c.ellipse(0, 0, f.w - j * 10, 70 - j * 6, 0, Math.PI * .95, Math.PI * .95 + Math.PI * 1.1 * k); c.stroke(); } break; }
          case "lesk": { const k = Math.sin(p * Math.PI), r = 26 * k; c.globalAlpha = k; c.fillStyle = "#fffbe8"; c.shadowColor = "#ffd75e"; c.shadowBlur = 18; c.translate(f.x, f.y); c.rotate(p * 1.5);
            c.beginPath(); for (let j = 0; j < 8; j++) { const a = j * Math.PI / 4, rr = j % 2 ? r * .22 : r; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); c.fill(); break; }
          case "praskliny": { c.globalAlpha = 1 - p; c.strokeStyle = "#ffd2a0"; c.lineWidth = 3; c.shadowColor = "#ff6a1f"; c.shadowBlur = 12;
            for (let j = 0; j < 7; j++) { const a = j / 7 * 6.28 + .3; let x = f.x, y = f.y; c.beginPath(); c.moveTo(x, y); for (let q = 0; q < 4; q++) { x += Math.cos(a + (q % 2 ? .4 : -.4)) * 18 * Math.min(1, p * 5); y += Math.sin(a + (q % 2 ? .4 : -.4)) * 18 * Math.min(1, p * 5); c.lineTo(x, y); } c.stroke(); } break; }
          case "okovy": { const t = f.t; if (t.mrtvy) break; c.globalAlpha = p > .7 ? (1 - p) / .3 : 1; c.strokeStyle = "#8fc6ff"; c.lineWidth = 4; c.shadowColor = "#4f86c6"; c.shadowBlur = 12;
            for (let j = 0; j < 3; j++) { c.beginPath(); c.ellipse(t.x, ZEM - 14 - j * 16, 46 - j * 4, 10, 0, 0, 7); c.stroke(); } break; }
          case "koreny": { const u = f.u, k = ease(Math.min(1, p * 2)); c.globalAlpha = p > .7 ? (1 - p) / .3 : 1; c.strokeStyle = "#6b4a22"; c.lineCap = "round"; c.shadowColor = "#000"; c.shadowBlur = 6;
            for (let j = 0; j < 8; j++) { const sx = u.x + (j - 3.5) * 22; c.lineWidth = 9 - Math.abs(j - 3.5); c.beginPath(); c.moveTo(sx, ZEM + 8); c.bezierCurveTo(sx + (j % 2 ? 20 : -20), ZEM - 40 * k, sx, ZEM - 70 * k, sx + (j - 3.5) * 6, ZEM - (70 + (j % 3) * 30) * k); c.stroke(); } break; }
          case "pouto": { const a = f.a, b = f.b; if (a.mrtvy || b.mrtvy) break; c.globalAlpha = (.55 + .2 * Math.sin(performance.now() / 160)) * (p > .8 ? (1 - p) / .2 : 1); c.strokeStyle = "#e2b54a"; c.lineWidth = 3; c.setLineDash([8, 6]); c.lineDashOffset = -performance.now() / 40;
            c.beginPath(); c.moveTo(a.x, stred(a)); c.quadraticCurveTo((a.x + b.x) / 2, Math.min(stred(a), stred(b)) - 60, b.x, stred(b)); c.stroke(); break; }
          case "lahev": c.translate(f.x, f.y); c.rotate(f.rot); c.fillStyle = "#6fcf6a"; c.strokeStyle = "#2a3a22"; c.lineWidth = 2; c.beginPath(); c.arc(0, 4, 10, 0, 7); c.fill(); c.stroke(); c.fillStyle = "#8a6a3a"; c.fillRect(-3, -14, 6, 8); break;
          case "krizem": { c.globalAlpha = 1 - p; c.strokeStyle = "#c79aff"; c.shadowColor = "#6a2ab0"; c.shadowBlur = 18; c.lineWidth = 9 * (1 - p); c.lineCap = "round"; const k = ease(Math.min(1, p * 3)) * 70;
            c.beginPath(); c.moveTo(f.x - k, f.y - k); c.lineTo(f.x + k, f.y + k); c.moveTo(f.x + k, f.y - k); c.lineTo(f.x - k, f.y + k); c.stroke(); break; }
          case "odraz": { c.globalAlpha = 1 - p; c.strokeStyle = "#9fd0ff"; c.lineWidth = 8; c.shadowColor = "#4f86c6"; c.shadowBlur = 20; const k = 50 + 30 * p;
            c.beginPath(); c.moveTo(f.x - k, f.y - k); c.lineTo(f.x + k, f.y + k); c.moveTo(f.x + k, f.y - k); c.lineTo(f.x - k, f.y + k); c.stroke(); break; }
          case "jehla": { c.globalAlpha = 1 - p; c.strokeStyle = "#c9ffd6"; c.shadowColor = "#3fc36a"; c.shadowBlur = 16; c.lineCap = "round";
            c.lineWidth = 3; c.beginPath(); c.moveTo(f.x, f.y); c.lineTo(f.x + f.d * ease(Math.min(1, p * 2.5)), f.y); c.stroke(); break; }
          case "otres": { const t = f.t, x = t.x, y = hlava(t) - 4; c.globalAlpha = p > .7 ? (1 - p) / .3 : 1; c.fillStyle = "#ffe27a"; c.shadowColor = "#a07800"; c.shadowBlur = 6;
            for (let j = 0; j < 5; j++) { const a = p * 9 + j * 1.256; const xx = x + Math.cos(a) * 34, yy = y + Math.sin(a) * 9; c.font = "bold 18px serif"; c.textAlign = "center"; c.fillText("✦", xx, yy); } break; }
          case "slabost": { const t = f.t; c.globalAlpha = (1 - p) * .55; c.fillStyle = "#6fdc8c"; c.beginPath(); c.ellipse(t.x, stred(t) - 10, 46, 70, 0, 0, 7); c.fill(); break; }
          case "otazniky": { const t = f.t; c.globalAlpha = 1 - p; c.fillStyle = "#ffd75e"; c.strokeStyle = "#2a1d13"; c.lineWidth = 4; c.font = "800 30px 'EB Garamond', serif"; c.textAlign = "center";
            for (let j = 0; j < 3; j++) { const xx = t.x - 30 + j * 30, yy = hlava(t) - 10 - p * 40 - j * 8; c.strokeText("?", xx, yy); c.fillText("?", xx, yy); } break; }
          case "noty": { const u = f.u; c.globalAlpha = p > .75 ? (1 - p) / .25 : 1; c.fillStyle = "#ffb0d0"; c.strokeStyle = "#3a1428"; c.lineWidth = 3; c.font = "700 28px serif"; c.textAlign = "center";
            for (let j = 0; j < 4; j++) { const q = (p * 1.4 + j * .25) % 1, xx = u.x + smer(u) * (20 + q * 90) + Math.sin(q * 9 + j) * 12, yy = hlava(u) + 10 - q * 90;
              c.strokeText(j % 2 ? "♫" : "♪", xx, yy); c.fillText(j % 2 ? "♫" : "♪", xx, yy); } break; }
          case "vztek": { const t = f.t; c.globalAlpha = 1 - p; c.strokeStyle = "#ff4a3a"; c.lineWidth = 4; const x = t.x + 40, y = hlava(t) + 10;
            for (let j = 0; j < 4; j++) { c.save(); c.translate(x, y); c.rotate(j * Math.PI / 2); c.beginPath(); c.moveTo(6, 6); c.quadraticCurveTo(14, 2, 18, 10); c.stroke(); c.restore(); } break; }
          case "obvaz": { const t = f.t; c.globalAlpha = 1 - p; c.strokeStyle = "#f4efe2"; c.lineWidth = 8; for (let j = 0; j < 3; j++) { c.beginPath(); c.ellipse(t.x, stred(t) - 20 + j * 20, 40 * ease(Math.min(1, p * 3)), 9, -.2, 0, 7); c.stroke(); } break; }
          default: break;
        }
        c.restore();
      }
      for (let i = CAST.length - 1; i >= 0; i--) {
        const q = CAST[i]; q.zivot += dt; if (q.zivot > q.max) { CAST.splice(i, 1); continue; }
        if (q.cil) { q.x += (q.cil.x - q.x) * .08; q.y += (stred(q.cil) - q.y) * .08; } else { q.x += q.vx; q.y += q.vy; q.vy += q.g; }
        q.rot += q.vr; const p = q.zivot / q.max; c.save(); c.globalAlpha = q.a * (1 - p); c.fillStyle = q.barva;
        if (q.typ === "mrak") { c.beginPath(); c.arc(q.x, q.y, q.vel * (1 + p), 0, 7); c.fill(); }
        else if (q.typ === "plamen") { c.globalCompositeOperation = "lighter"; c.beginPath(); c.arc(q.x, q.y, q.vel * (1 - p * .6), 0, 7); c.fill(); }
        else if (q.typ === "list") { c.translate(q.x, q.y); c.rotate(q.rot); c.beginPath(); c.ellipse(0, 0, q.vel, q.vel * .45, 0, 0, 7); c.fill(); }
        else if (q.typ === "kriz") { c.fillRect(q.x - q.vel, q.y - 2, q.vel * 2, 4); c.fillRect(q.x - 2, q.y - q.vel, 4, q.vel * 2); }
        else if (q.typ === "krev") { if (q.y > ZEM + 6) { q.y = ZEM + 6; q.vx = 0; q.vy = 0; q.g = 0; q.lez = true; } c.beginPath(); c.ellipse(q.x, q.y, q.lez ? q.vel * 1.8 : q.vel, q.lez ? q.vel * .5 : q.vel, 0, 0, 7); c.fill(); }
        else if (q.typ === "kapka") { c.beginPath(); c.arc(q.x, q.y, q.vel * 1.4, 0, 7); c.fill(); }
        else { c.globalCompositeOperation = "lighter"; c.beginPath(); c.arc(q.x, q.y, q.vel, 0, 7); c.fill(); }
        c.restore();
      }
    }
    // pořadí podle iniciativy přímo v obraze: portrétky, kolo, kdo je na tahu
    const HLAVY = new Map();
    function hlavaVyrez(u) {
      const im = obr(u); if (!im) return null; const klic = u.strana === "d" ? u.id + (im.width || 0) : u.src; if (HLAVY.has(klic)) return HLAVY.get(klic);
      const [w, hh] = rozmer(im); let rr;
      if (u.vlk) rr = { x: w * .01, y: hh * (u.boss ? .1 : .16), s: w * .44 };
      else {
        try {
          const H2 = Math.round(hh * .35), c2 = document.createElement("canvas"); c2.width = w; c2.height = H2;
          const x = c2.getContext("2d", { willReadFrequently: true }); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, w, H2).data;
          const s = hh * .16; let top = 0, cx = w / 2;
          for (let yy = 0; yy < H2; yy++) { const xs = []; for (let xx = 0; xx < w; xx++) if (d[(yy * w + xx) * 4 + 3] > 140) xs.push(xx);
            let best = [0, 0], st0 = xs[0]; for (let i = 1; i <= xs.length; i++) if (i === xs.length || xs[i] !== xs[i - 1] + 1) { if (xs[i - 1] - st0 > best[1] - best[0]) best = [st0, xs[i - 1]]; st0 = xs[i]; }
            if (best[1] - best[0] > s * .32) { top = yy; cx = (best[0] + best[1]) / 2; break; } }
          rr = { x: cx - s / 2, y: top - s * .12, s };
        } catch { rr = { x: w * .3, y: 0, s: w * .4 }; }
      }
      HLAVY.set(klic, rr); return rr;
    }
    function kresliIniciativu() {
      if (!poradi.length) { PASKA = 0; return; }
      const malo = UIS > 1.15, lbl = `Kolo ${kolo}`;
      const ovl = (root.querySelector(".jev-ovl") || {}).offsetWidth || 0, sk = root.clientWidth / W || 1, volno = W - ovl / sk - 36;
      const sirkaZ = (Z) => { c.font = `700 ${15 * Z}px 'EB Garamond', Georgia, serif`; return c.measureText(lbl).width + 14 * Z + poradi.reduce((s2, u, i) => s2 + (i === tah ? 52 * Z : 40 * Z) + 7 * Z, 0); };
      let Z = Math.min(UIS, 2.6); const mez = malo ? volno : volno - (W - volno); if (sirkaZ(Z) > mez) Z *= mez / sirkaZ(Z);
      const S = 40 * Z, A = S * 1.3, g = 7 * Z, y0 = 10 * Z;
      c.save(); c.font = `700 ${15 * Z}px 'EB Garamond', Georgia, serif`; const lw = c.measureText(lbl).width;
      const sirka = lw + 14 * Z + poradi.reduce((s2, u, i) => s2 + (i === tah ? A : S) + g, 0);
      let x = malo ? 18 : (W - sirka) / 2;
      c.fillStyle = "#120c08c8"; c.beginPath(); c.roundRect(x - 8 * Z, y0 - 6 * Z, sirka + 10 * Z, A + 30 * Z, 14 * Z); c.fill();
      const x0 = x; c.fillStyle = "#e2b54a"; c.textAlign = "left"; c.textBaseline = "middle"; c.fillText(lbl, x, y0 + A / 2); x += lw + 14 * Z;
      poradi.forEach((u, i) => {
        const s = i === tah ? A : S, cx = x + s / 2, cy = y0 + A / 2, rv = hlavaVyrez(u), im = obr(u);
        c.save(); c.globalAlpha = u.mrtvy ? .35 : 1; c.beginPath(); c.arc(cx, cy, s / 2, 0, 7); c.fillStyle = "#2a1d13"; c.fill(); c.clip();
        if (rv && im) { if (u.strana === "n" && u.pohled === "R") { c.translate(cx * 2, 0); c.scale(-1, 1); } c.drawImage(im, rv.x, rv.y, rv.s, rv.s, cx - s / 2, cy - s / 2, s, s); }
        c.restore();
        c.beginPath(); c.arc(cx, cy, s / 2, 0, 7); c.lineWidth = (i === tah ? 4 : 2.5) * Z;
        c.strokeStyle = i === tah ? "#ffd75e" : u.strana === "d" ? "#6fbf5a" : "#d0493a"; c.globalAlpha = u.mrtvy ? .4 : 1; c.stroke();
        if (u.mrtvy) { c.strokeStyle = "#d0493a"; c.lineWidth = 3 * Z; c.beginPath(); c.moveTo(cx - s / 3, cy - s / 3); c.lineTo(cx + s / 3, cy + s / 3); c.stroke(); }
        c.globalAlpha = 1; x += s + g;
      });
      const u = tah >= 0 ? poradi[tah] : null;
      c.font = `700 ${13 * Z}px 'EB Garamond', Georgia, serif`; c.textAlign = malo ? "left" : "center"; c.fillStyle = "#f3e7cc"; c.shadowColor = "#000"; c.shadowBlur = 4;
      c.fillText(anim ? "Probíhá tah…" : u ? (ST && u.uid === ST.me ? "Na tahu jsi ty" : `Na tahu: ${u.jm}`) : (ST && ST.tahSoupere) || "Tah nepřátel", malo ? x0 : W / 2, y0 + A + 13 * Z);
      c.restore(); PASKA = y0 + A + 28 * Z;
    }
    function smycka(t) {
      if (!zivy) return;
      const dt = Math.min(50, t - posl); posl = t; const sk = root.clientWidth / W || 1; UIS = Math.max(1, Math.min(2.8, .8 / sk)); ZEM = H - (UIS > 1.15 ? Math.round(54 * UIS + 12) : 80);   // 1.0-3-102: na telefonu se životy a výdrž pod postavou vejdou (dřív uříznuté)
      if (t < ZMRAZ) TW.forEach((w) => { w.t0 += dt; });
      for (let i = TW.length - 1; i >= 0; i--) { const w = TW[i], p = Math.min(1, (t - w.t0) / w.d); w.fn(p); if (p >= 1) { TW.splice(i, 1); w.ok(); } }
      U.forEach((u) => { u.flash = Math.max(0, u.flash - dt / 200); if (!u.mrtvy && !TW.length) { u.sy += ((u.st.odpociva ? .9 : u.st.kryti ? .95 : 1) - u.sy) * .1; u.sx += ((u.st.kryti ? 1.03 : 1) - (u.sx ?? 1)) * .1; } });
      c.save();
      if (cam.shake > .3) { c.translate((Math.random() - .5) * cam.shake, (Math.random() - .5) * cam.shake); cam.shake *= .88; }
      if (cam.zoom > 1.001) { c.translate(cam.zx, cam.zy); c.scale(cam.zoom, cam.zoom); c.translate(-cam.zx, -cam.zy); cam.zoom += (1 - cam.zoom) * .06; }
      const bg = pozadi;   // 1.1-10: zpět přímé kreslení pozadí – předkreslené pozadí v některých prohlížečích (Opera) nepřemazalo scénu
      c.fillStyle = "#2a1d13"; c.fillRect(-W, -H, 3 * W, 3 * H);
      if (bg && bg.naturalWidth) { const k = Math.max(W / bg.naturalWidth, H / bg.naturalHeight), bw = bg.naturalWidth * k, bh = bg.naturalHeight * k; c.drawImage(bg, (W - bw) / 2, (H - bh) * .7, bw, bh); }
      const gr = c.createLinearGradient(0, ZEM - 180, 0, H); gr.addColorStop(0, "#0000"); gr.addColorStop(.5, "#0006"); gr.addColorStop(1, "#000c"); c.fillStyle = gr; c.fillRect(0, ZEM - 180, W, H);
      kresliZem();
      const naTahu = tah >= 0 ? poradi[tah] : null;
      [...U].sort((a, b) => (a.mrtvy ? -1 : 0) - (b.mrtvy ? -1 : 0) || (naTahu === a ? 1 : 0) - (naTahu === b ? 1 : 0)).forEach((u) => {
        if (u.alpha > .02) { c.save(); c.globalAlpha = .35 * u.alpha; c.fillStyle = "#000"; c.beginPath(); c.ellipse(u.x, ZEM + 2, u.vys * .2 * (1 + u.yo / 300), 10 * (1 + u.yo / 300), 0, 0, 7); c.fill(); c.restore(); kresliFigura(u); } });
      STITKY = []; U.forEach(kresliStavy);
      kresliFX(dt);
      c.restore(); c.save();
      if (BLESK > .02) { c.fillStyle = `rgba(255,246,220,${BLESK * .35})`; c.fillRect(0, 0, W, H); BLESK *= .85; }
      kresliTitul(dt);
      kresliIniciativu();
      c.restore();
      if (hrac && !TW.length && menuEl.childElementCount) { const u = najdi("d:" + ST.me); if (u && (Math.abs((+menuEl.dataset.x || 0) - u.x) > 1 || Math.abs((+menuEl.dataset.p || 0) - PASKA) > 2)) kresliMenu(); }
      requestAnimationFrame(smycka);
    }
    requestAnimationFrame(smycka);

    return { _ladeni: () => U.map((u) => ({ id: u.id, a: +(u.alpha ?? 1).toFixed(2), sy: u.sy, yo: u.yo, lean: u.lean, x: Math.round(u.x), vys: u.vys, mrtvy: u.mrtvy, obr: !!obr(u), tmavy: u.tmavy })),
      nastav(m, pozadiUrl) {
        if (pozadiUrl && (!pozadi || pozadi.dataset.src !== pozadiUrl)) { const im = new Image(); im.dataset.src = pozadiUrl; im.src = pozadiUrl; pozadi = im; }
        if (anim) { ST = m; return; }
        nastav(m);
      },
      async prehraj(a, m) { await prehraj(a); if (m && zivy) nastav(m); },
      pomer(r) {                                                   // poměr výška/šířka jeviště (9/16 normálně, víc na mobilu na výšku)
        r = Math.max(.5625, Math.min(1.3, r || .5625));
        const h = Math.round(W * r); if (h === H) return H;
        H = h; ZEM = H - 80; cv.height = H;
        // 1.0-3-102: na telefonu na výšku větší postavy · 1.0-3-104 (Pavel: „při krytí se postavy zmenší, při další akci zvětší“):
        // velikost se drží, dokud se výška jeviště nezmění výrazně (otočení telefonu) – změna textů pod jevištěm ji neovlivní
        if (PMER_R == null || Math.abs(r - PMER_R) > .22) { PMER_R = r; PMER = Math.max(1.35, 1 + Math.min(1.25, (r - .5625) * 2.6)); }
        if (ST && !anim) nastav(ST);
        return H;
      },
      seq: () => seq, setSeq: (s) => { seq = s; },
      hraje: () => anim,
      znic() { zivy = false; removeEventListener("keydown", onKey); removeEventListener("resize", onResize); document.removeEventListener("click", zavriZv); root.remove(); },
      root,
    };
  }
  window.KSJev = { vytvor };
})();
