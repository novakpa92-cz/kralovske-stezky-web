/* Královské stezky — hudební nástroje (1.1-12, Pavel: „vytvoř k pěvci hudební nástroje a možnost na ně skutečně hrát“).
   Loutna, flétna, fidula a buben ze skutečných nahrávek Versilian Community Sample Library (CC0, repo grafiky zvuk/nastroje/).
   Melodické nástroje hrají stupnici D dur (8 kláves), buben 4 údery. Tón mezi nahranými notami se dopočítá zrychlením vzorku. */
"use strict";

const Hudba = (() => {
  const VZORKY = {
    loutna: { D3: 50, E3: 52, Fs3: 54, G3: 55, A3: 57, B3: 59, Cs4: 61, D4: 62, E4: 64, Fs4: 66, G4: 67, A4: 69 },
    fletna: { C4: 60, D4: 62, E4: 64, Fs4: 66, Gs4: 68, As4: 70, C5: 72, D5: 74, E5: 76, Fs5: 78, G5: 79, As5: 82, C6: 84 },
    fidula: { As3: 58, C4: 60, D4: 62, E4: 64, Fs4: 66, Gs4: 68, As4: 70, C5: 72, D5: 74, E5: 76, Fs5: 78 },
  };
  const ZAKLAD = { loutna: 50, fletna: 74, fidula: 62 };          // D3 / D5 / D4
  const STUPNE = [0, 2, 4, 5, 7, 9, 11, 12];                       // D E F# G A H C# D
  const BUBEN = ["dum", "tak", "dlan", "tlum"];
  const DELKA = { loutna: 2.6, fletna: 1.5, fidula: 1.7 };
  const JMENA = { loutna: ["Loutna", "Lute"], fletna: ["Flétna", "Recorder"], fidula: ["Fidula", "Fiddle"], buben: ["Buben", "Drum"] };
  const TONY = ["D", "E", "F♯", "G", "A", "H", "C♯", "D"];
  let ac = null, out = null, base = "zvuk/nastroje/";
  const buf = {}, nacita = {};

  const hlasitost = () => { const V = (window.Zvuk && window.Zvuk.V) || {}; return V.on === false ? 0 : (V.master ?? .8) * (V.off_sfx ? 0 : (V.sfx ?? .7)) * 1.3; };
  function init(b) {
    if (b) base = b.replace(/\/?$/, "/");
    if (ac) { if (ac.state === "suspended") ac.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ac = new AC(); out = ac.createGain(); out.gain.value = hlasitost(); out.connect(ac.destination);
    return true;
  }
  function nacti(nastroj) {
    if (nacita[nastroj]) return nacita[nastroj];
    init();
    const jm = nastroj === "buben" ? BUBEN.map((k) => "buben-" + k) : Object.keys(VZORKY[nastroj] || {}).map((k) => nastroj + "-" + k);
    nacita[nastroj] = Promise.all(jm.map((n) => fetch(base + n + ".mp3").then((r) => r.arrayBuffer()).then((x) => ac.decodeAudioData(x))
      .then((d) => { buf[n] = d; }).catch(() => {})));
    return nacita[nastroj];
  }
  function zahraj(jmeno, rate, vol, delka) {
    if (!ac || !buf[jmeno]) return;
    out.gain.value = hlasitost();
    if (ac.state === "suspended") ac.resume();
    const s = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime;
    s.buffer = buf[jmeno]; s.playbackRate.value = rate; g.gain.value = vol;
    if (delka) { g.gain.setValueAtTime(vol, t + delka * .75); g.gain.linearRampToValueAtTime(0, t + delka); }
    s.connect(g); g.connect(out); s.start(t); if (delka) s.stop(t + delka + .05);
  }
  // stupeň 0–7 (u bubnu 0–3); oktava ±1 posune o 12 půltónů
  function nota(nastroj, stupen, o = {}) {
    if (!init()) return;
    if (nastroj === "buben") { nacti("buben"); zahraj("buben-" + BUBEN[stupen % 4], 1, o.vol ?? 1, 0); return; }
    const vz = VZORKY[nastroj]; if (!vz) return;
    nacti(nastroj);
    const midi = ZAKLAD[nastroj] + STUPNE[Math.max(0, Math.min(7, stupen))] + 12 * (o.oktava || 0);
    let nej = null;
    for (const [k, m] of Object.entries(vz)) if (!nej || Math.abs(m - midi) < Math.abs(nej[1] - midi)) nej = [k, m];
    zahraj(nastroj + "-" + nej[0], Math.pow(2, (midi - nej[1]) / 12), o.vol ?? .9, o.delka ?? DELKA[nastroj]);
  }
  // krátký akord (posměšek, bojová píseň): D dur rozložený
  function akord(nastroj = "loutna") {
    if (!init()) return;
    nacti(nastroj).then(() => { [0, 2, 4, 7].forEach((st, i) => setTimeout(() => nota(nastroj, st, { vol: .7 }), i * 70)); });
  }
  // přehraje cizí hru (ostatní v hostinci ji slyší): noty [[stupeň, doby], …]
  let prehravani = null;
  function prehraj(z, vol = .55) {
    if (!z || !z.noty || !init()) return;
    if (prehravani && prehravani.t === z.t) return;          // stejnou hru nepouštět znovu
    stop();
    const p = { t: z.t, casy: [] }; prehravani = p;
    nacti(z.n).then(() => {
      if (prehravani !== p) return;
      let cas = 0;
      z.noty.forEach(([st, d]) => { p.casy.push(setTimeout(() => nota(z.n, st, { vol }), cas)); cas += d * (z.doba || 400); });
    });
  }
  function stop() { if (prehravani) prehravani.casy.forEach(clearTimeout); prehravani = null; }

  const setBase = (b) => { base = b.replace(/\/?$/, "/"); };
  return { setBase, init, nacti, nota, akord, prehraj, stop, JMENA, TONY, BUBEN };
})();
window.Hudba = Hudba;
