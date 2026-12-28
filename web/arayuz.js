// Arayüz: yapım (tak-çıkar), oynatma, kumanda ve kayıtlar.
(function () {
'use strict';
const C = window.C, Z = window.Cizim, {PARCA, BAG} = C, $ = s => document.querySelector(s);
const el = (t, o = {}, ...c) => { const e = Object.assign(document.createElement(t), o); e.append(...c.filter(x => x != null)); return e; };
const tuval = $('#sahne'), c = tuval.getContext('2d');
let M = C.bos(), D = null, ad = null;              // model, çalışan dünya, kayıtlı ad
let arac = 'sec', secili = null, kam = {x: 5, y: -4, z: 38}, surek = null, imlec = null, kabloUc = null;
let gecmis = [], gi = -1, kirli = true, takip = null, tusBekle = null;
const RENK = ['#4a90d9', '#f2a33a', '#22a06b', '#d9534f', '#8b5cf6', '#ef6fa8', '#4b5563', '#facc15'];

// ------------------------------------------------------------------ köprü ve kayıt
const post = o => window.webkit?.messageHandlers?.robot?.postMessage(JSON.stringify(o));
const kopru = !!window.ROBOT_MASAUSTU;
let kayit = {}, oto = null;
try { kayit = window.ROBOT_KAYIT || JSON.parse(localStorage.robotlar || '{}'); oto = window.ROBOT_OTO || JSON.parse(localStorage.oto || 'null'); } catch (e) { /* bozuk kayıt: boş başla */ }
const yerel = () => { if (!kopru) try { localStorage.robotlar = JSON.stringify(kayit); } catch (e) { tost('Kaydedilemedi: yer yok'); } };
let otoZ = 0;
function otoKaydet() { clearTimeout(otoZ); otoZ = setTimeout(otoSimdi, 600); }
function otoSimdi() { clearTimeout(otoZ); const v = {ad, model: M}; if (kopru) post({op: 'oto', veri: v}); else try { localStorage.oto = JSON.stringify(v); } catch (e) { /* önemsiz */ } }
window.addEventListener('pagehide', otoSimdi);

let tostZ = 0;
function tost(m, sn = 3) { const t = $('#tost'); t.textContent = m; t.classList.add('gor'); clearTimeout(tostZ); tostZ = setTimeout(() => t.classList.remove('gor'), sn * 1000); }

// ------------------------------------------------------------------ geçmiş
function degisti() {
    const s = JSON.stringify(M); if (gecmis[gi] === s) return;
    gecmis = gecmis.slice(Math.max(0, gi - 80), gi + 1); gecmis.push(s); gi = gecmis.length - 1; otoKaydet(); yenile();
}
function geri(n) { if (D || gi + n < 0 || gi + n >= gecmis.length) return; gi += n; M = JSON.parse(gecmis[gi]); if (!C.bul(M, secili) && !M.kablo.some(k => k.id === secili)) secili = null; otoKaydet(); yenile(); }
function yukle(m, yeniAd) { durdur(); M = C.kopya(m); ad = yeniAd; secili = null; arac = 'sec'; degisti(); otoKaydet(); sigdir(); yenile(); }

// ------------------------------------------------------------------ kamera
const menuG = () => $('#menu').offsetWidth;
const dunya = (px, py) => ({x: (px - (innerWidth - menuG()) / 2) / kam.z + kam.x, y: (py - innerHeight / 2) / kam.z + kam.y});
const izgara = n => ({x: Math.round(n.x), y: Math.round(n.y)});
function sigdir() {
    const l = [...M.parca, ...M.bag]; if (!l.length) { kam = {x: 5, y: -4.5, z: Math.min(40, innerHeight / 17)}; kirli = true; return; }
    const s = C.sinir(l); s[3] = Math.max(s[3], 1); const g = innerWidth - menuG();
    kam.z = Math.max(12, Math.min(48, (g - 120) / (s[2] - s[0] + 4), (innerHeight - 200) / (s[3] - s[1] + 2)));
    kam.x = (s[0] + s[2]) / 2; kam.y = (s[1] + s[3]) / 2; kirli = true;
}
function yakinlas(k, px, py) { const a = dunya(px, py); kam.z = Math.max(7, Math.min(120, kam.z * k)); const b = dunya(px, py); kam.x += a.x - b.x; kam.y += a.y - b.y; kirli = true; }

// ------------------------------------------------------------------ çizim
function boyutla() { const r = Math.min(2, devicePixelRatio || 1); tuval.width = innerWidth * r; tuval.height = innerHeight * r; kirli = true; }
addEventListener('resize', boyutla);
const yer = o => {                                 // parça/bağlantı merkezinin şu anki yeri
    if (o.parca && !o.renk) return !D || !o.parca.length ? {x: o.x, y: o.y} : D.nokta(o.parca[0], o, C.altUc(C.bul(D.m, o.parca[0]), o));
    const u = o.x2 !== undefined, n = o.tur === 'piston' ? {x: o.x + (o.x2 - o.x) * .3, y: o.y + (o.y2 - o.y) * .3} : {x: u ? (o.x + o.x2) / 2 : o.x, y: u ? (o.y + o.y2) / 2 : o.y};
    return D ? D.nokta(o.id, n) : n;
};
function donustur(id, alt, f) { const k = D && D.konum(id, alt); c.save(); if (k) { c.translate(k.x, k.y); c.rotate(k.a); } f(); c.restore(); }
function parcaCiz(p) {
    const d = {deger: D ? D.akim.get(p.id) || 0 : 0, acik: D ? D.durum[p.id] : p.acik, yon: D ? D.durum[p.id] : 0};
    if (p.tur === 'piston') { donustur(p.id, 1, () => Z.pistonMil(c, p)); donustur(p.id, 0, () => Z.pistonGovde(c, p, d)); }
    else donustur(p.id, 0, () => Z.parca(c, p, d));
}
function ciz() {
    const r = tuval.width / innerWidth, m = D ? D.m : M;
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#fff'; c.fillRect(0, 0, tuval.width, tuval.height);
    c.setTransform(r * kam.z, 0, 0, r * kam.z, r * ((innerWidth - menuG()) / 2 - kam.x * kam.z), r * (innerHeight / 2 - kam.y * kam.z));
    const a = dunya(0, 0), b = dunya(innerWidth, innerHeight);
    if (!D && kam.z > 14) { c.fillStyle = '#d5dae1'; const s = Math.max(.05, 1.3 / kam.z);
        for (let x = Math.ceil(a.x); x < b.x; x++) for (let y = Math.ceil(a.y); y < Math.min(b.y, 1); y++) c.fillRect(x - s / 2, y - s / 2, s, s); }
    const z = C.zeminNokta(m); c.beginPath(); c.moveTo(z[0][0], 60); for (const q of z) c.lineTo(q[0], q[1]); c.lineTo(z[z.length - 1][0], 60); c.closePath();
    c.fillStyle = '#f1f3f5'; c.fill(); c.beginPath(); z.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](q[0], q[1])); c.lineWidth = .1; c.lineJoin = 'round'; c.strokeStyle = '#6b7280'; c.stroke();
    for (const p of m.parca) if (p.tur !== 'yay') parcaCiz(p);
    if (D) for (const y of D.yaylar) Z.yay(c, y.o, y.a[0].getWorldPoint(y.a[1]), y.b[0].getWorldPoint(y.b[1])); else for (const p of m.parca) if (p.tur === 'yay') Z.yay(c, p, {x: p.x, y: p.y}, {x: p.x2, y: p.y2});
    for (const g of m.bag) { const n = yer(g); let ac = 0; if (D && g.parca.length) { const u = g.parca[g.parca.length - 1], k = D.konum(u, C.altUc(C.bul(m, u), g)); ac = k ? k.a : 0; } Z.bag(c, g, n.x, n.y, ac, D ? D.akim.get(g.id) : 1); }
    for (const k of m.kablo) { const A = C.bul(m, k.a), B = C.bul(m, k.b); if (!A || !B) continue; let p = yer(A), q = yer(B); const canli = D && D.akim.get(k.a) && D.akim.get(k.b);
        Z.kablo(c, p, q, canli ? '#f59e0b' : k.id === secili ? '#2563eb' : D ? '#9ca3af' : '#374151', canli ? D.t * .9 % 1 : undefined); }
    if (!D) kurCiz(); else if (D.el) { const u = D.el.getAnchorB(), v = D.el.getTarget(); c.beginPath(); c.moveTo(u.x, u.y); c.lineTo(v.x, v.y); c.lineWidth = .08; c.strokeStyle = '#2563eb'; c.stroke(); }
}
function cerceve(p, renk) {
    c.strokeStyle = renk; c.lineWidth = 2.2 / kam.z; c.setLineDash([]);
    c.beginPath();
    if (p.x2 !== undefined && PARCA[p.tur].bicim === 'cizgi') { const a = Math.atan2(p.y2 - p.y, p.x2 - p.x), k = .5; c.arc(p.x, p.y, k, a + Math.PI / 2, a - Math.PI / 2); c.arc(p.x2, p.y2, k, a - Math.PI / 2, a + Math.PI / 2); c.closePath(); }
    else if (p.r) c.arc(p.x, p.y, p.r + .12, 0, 7);
    else { const s = C.kutula(p), k = PARCA[p.tur].oyuncak ? -.4 : .06; c.roundRect(s[0] - k, s[1] - k, s[2] - s[0] + 2 * k, s[3] - s[1] + 2 * k, .2); }
    c.stroke();
}
function kurCiz() {
    const s = C.bul(M, secili);
    if (s) {
        const g = C.grup(M, s.id); c.globalAlpha = .3; for (const p of g.parca) if (p.id !== s.id) cerceve(p, '#2563eb'); c.globalAlpha = 1;
        if (s.parca && !s.renk) { c.beginPath(); c.arc(s.x, s.y, .58, 0, 7); c.lineWidth = 2.5 / kam.z; c.strokeStyle = '#2563eb'; c.stroke(); } else cerceve(s, '#2563eb');
        for (const u of tutamaklar(s)) { c.beginPath(); c.arc(u.x, u.y, Math.max(.24, 7 / kam.z), 0, 7); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 2.5 / kam.z; c.strokeStyle = '#2563eb'; c.stroke(); }
    }
    if (arac === 'kablo') { c.lineWidth = 2.5 / kam.z; c.strokeStyle = '#f59e0b'; for (const o of [...M.parca, ...M.bag]) if (C.elektrikli(o)) { const n = yer(o); c.beginPath(); c.arc(n.x, n.y, .62, 0, 7); c.stroke(); }
        if (kabloUc && imlec) { const o = C.bul(M, kabloUc); if (o) Z.kablo(c, yer(o), imlec, '#f59e0b'); } }
    const t = taslak(); if (t) { c.globalAlpha = .6;
        if (t.bag) Z.bag(c, {tur: t.bag, duvar: !C.noktadakiler(M, t).length}, t.x, t.y, 0, 1);
        else if (t.tur === 'piston') { Z.pistonMil(c, t); Z.pistonGovde(c, t); } else if (t.tur === 'yay') Z.yay(c, t, {x: t.x, y: t.y}, {x: t.x2, y: t.y2}); else Z.parca(c, t);
        c.globalAlpha = 1; }
}
const tutamaklar = p => { const T = PARCA[p.tur]; if (!T || p.x2 === undefined || p.tur === 'pil') return []; return C.uclar(p); };

// ------------------------------------------------------------------ yapım
let sayac = 0;
function bicimle(tur, a, b) {                      // iki noktadan parça ölçüsü; tek tıkta varsayılan boy
    const T = PARCA[tur];
    if (T.bicim === 'cizgi') { let u = b; const L = Math.hypot(b.x - a.x, b.y - a.y); if (!L) u = {x: a.x + 4, y: a.y}; else if (L < (T.enAz || 1)) { const k = T.enAz / Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y)); u = {x: a.x + Math.round((b.x - a.x) * k), y: a.y + Math.round((b.y - a.y) * k)}; } return [a.x, a.y, u.x, u.y]; }
    if (T.bicim === 'alan') { if (tur === 'pil' || a.x === b.x && a.y === b.y) return [a.x, a.y, a.x + T.en, a.y + T.boy]; return [a.x, a.y, T.oyuncak && b.x === a.x ? a.x + 1 : b.x, T.oyuncak && b.y === a.y ? a.y + 1 : b.y]; }
    return [b.x, b.y];
}
function taslak() {
    if (!imlec || arac === 'sec' || arac === 'sil' || arac === 'kablo') return null;
    const n = izgara(imlec); if (BAG[arac]) return {bag: arac, ...n};
    if (surek && surek.tur !== 'koy' && surek.tur !== 'menu') return null;
    const g = C.bos(), a = surek && surek.bas || n, p = C.yeniParca(g, arac, ...bicimle(arac, a, n)); C.yukari({...g, zemin: M.zemin}, {parca: [p], bag: []}); return p;
}
function koy(tur, a, b) {
    if (BAG[tur]) {
        const g = C.bagKoy(M, tur, b);
        if (!g) return tost(tur === 'vida' ? 'Vida için iki parça üst üste gelmeli' : BAG[tur].ad + ' için önce bir parça koy');
        secili = g.id; if (g.duvar && tur !== 'mil') tost(BAG[tur].ad + ' duvara sabitlendi. Şimdi üstüne bir parça tak.');
        return degisti();
    }
    const p = C.yeniParca(M, tur, ...bicimle(tur, a, b));
    C.yukari(M, {parca: [p], bag: []});
    if (tur === 'dugme') { const k = new Set(M.parca.filter(q => q !== p).map(q => q.tus)); p.tus = '123456789'.split('').find(x => !k.has(x)) || '1'; }
    if (tur === 'kol') { const k = new Set(M.parca.filter(q => q !== p).map(q => q.tuslar)); p.tuslar = ['oklar', 'ad', 'ws'].find(x => !k.has(x)) || 'oklar'; }
    C.otomatikTak(M, p); secili = p.id; sayac++; degisti();
}
const icinde = (p, n, ek = 0) => {
    const T = PARCA[p.tur]; if (T.bicim === 'cizgi') return C.uzaklik(n, {x: p.x, y: p.y}, {x: p.x2, y: p.y2}) < .36 + ek;
    if (p.r) return Math.hypot(n.x - p.x, n.y - p.y) < p.r + ek; const s = C.kutula(p), k = T.oyuncak ? .5 : 0; return n.x > s[0] + k - ek && n.x < s[2] - k + ek && n.y > s[1] + k - ek && n.y < s[3] - k + ek;
};
function vur(n, kabloDa = true) {                  // imlecin altındaki en üst şey
    const e = Math.max(0, 6 / kam.z - .1);
    const b = [...M.bag].reverse().find(b => Math.hypot(b.x - n.x, b.y - n.y) < (BAG[b.tur].elek ? .45 : .26) + e * .5); if (b) return b;
    const p = [...M.parca].reverse().find(p => icinde(p, n, e * .4)); if (p) return p;
    if (kabloDa) return M.kablo.find(k => { const a = yer(C.bul(M, k.a)), b = yer(C.bul(M, k.b)), o = {x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + Math.min(1.4, .25 + Math.hypot(a.x - b.x, a.y - b.y) * .16)};
        for (let i = 0; i <= 16; i++) { const s = i / 16, q = 1 - s; if (Math.hypot(q * q * a.x + 2 * q * s * o.x + s * s * b.x - n.x, q * q * a.y + 2 * q * s * o.y + s * s * b.y - n.y) < .3 + e) return true; } return false; });
}
const elekVur = n => { let en = null, u = 1; for (const o of [...M.parca, ...M.bag]) if (C.elektrikli(o)) { const k = yer(o), d = Math.hypot(k.x - n.x, k.y - n.y); if (d < u) { u = d; en = o; } } const v = vur(n, false); return en || (v && C.elektrikli(v) ? v : null); };
function silId(id) { C.sil(M, id); if (secili === id) secili = null; degisti(); }
function kopyala() {
    const s = C.bul(M, secili); if (!s) return; const g = C.kopya(C.grup(M, s.id)), es = new Map(), si = C.sinir([...g.parca, ...g.bag]), k = Math.ceil(si[2] - si[0]) + 1;
    for (const o of [...g.parca, ...g.bag]) { es.set(o.id, M.son); o.id = C.yeniId(M); }
    for (const b of g.bag) b.parca = b.parca.map(i => es.get(i)).filter(Boolean);
    C.donusum(g, (x, y) => ({x: x + k, y})); M.parca.push(...g.parca); M.bag.push(...g.bag);
    for (const w of [...M.kablo]) if (es.has(w.a) && es.has(w.b)) C.kablola(M, es.get(w.a), es.get(w.b));
    secili = es.get(s.id); degisti(); tost('Kopyası yanına kondu');
}
function cevir(ayna) {
    const s = C.bul(M, secili); if (!s) return; const g = C.grup(M, s.id), k = C.sinir([...g.parca, ...g.bag]), ox = Math.round((k[0] + k[2]) / 2), oy = Math.round((k[1] + k[3]) / 2);
    C.donusum(g, ayna ? (x, y) => ({x: 2 * ox - x, y}) : (x, y) => ({x: ox - (y - oy), y: oy + (x - ox)}), ayna); C.yukari(M, g); C.dogrula(M); degisti();
}

// ------------------------------------------------------------------ oynat
function basla() {
    if (D) return durdur(); if (!M.parca.length) return tost('Önce sağdaki menüden bir parça koy');
    surek = null; kabloUc = null; D = new C.Dunya(M); document.body.classList.add('oyna');
    const hep = {}; for (const p of M.parca) if (p.tur === 'dugme' || p.tur === 'kol') hep[p.id] = 1;
    const a = C.akim(M, hep), bosta = [...M.parca.filter(p => p.tur === 'piston' || p.tur === 'lamba'), ...M.bag.filter(b => BAG[b.tur].elek)].filter(o => !a.get(o.id));
    if (D.uyari.length) tost(D.uyari[0].m, 5); else if (bosta.length) tost((PARCA[bosta[0].tur] || BAG[bosta[0].tur]).ad + ' elektrik almıyor. Kablo ile pile bağla.', 5);
    // kamera, en büyük hareketli makineyi izler
    let en = null; for (const p of D.m.parca) { const g = C.grup(D.m, p.id); const k = D.konum(p.id); if (k && k.b.isDynamic() && (!en || g.parca.length > en.n)) en = {n: g.parca.length, p}; }
    takip = en && D.surucu.length ? en.p : null; son = performance.now(); birikim = 0; yenile();
}
function durdur() { if (!D) return; D = null; surek = null; document.body.classList.remove('oyna'); sigdir(); yenile(); }
let son = 0, birikim = 0;
function dongu(t) {
    if (D) {
        birikim += Math.min(.05, (t - son) / 1000); son = t; const h = 1 / 120; while (birikim >= h) { D.adim(h); birikim -= h; }
        if (takip) { const p = D.nokta(takip.id, takip.x2 === undefined ? takip : {x: (takip.x + takip.x2) / 2, y: (takip.y + takip.y2) / 2}); if (isFinite(p.x)) { const g = (innerWidth - menuG()) / kam.z * .1, dx = p.x - kam.x; if (Math.abs(dx) > g) kam.x += (dx - Math.sign(dx) * g) * .12; const v = innerHeight / kam.z * .3, dy = p.y - kam.y; if (Math.abs(dy) > v) kam.y += (dy - Math.sign(dy) * v) * .1; } }
        ciz();
    } else if (kirli) { kirli = false; ciz(); }
    requestAnimationFrame(dongu);
}
const TUSLAR = {oklar: ['arrowleft', 'arrowright', '◀', '▶'], ad: ['a', 'd', 'A', 'D'], ws: ['s', 'w', 'S', 'W']};
function dugmeBas(p, asagi) { if (!D) return; if (p.basili) D.ayarla(p.id, asagi ? 1 : 0); else if (asagi) D.ayarla(p.id, D.durum[p.id] ? 0 : 1); kumandaGuncelle(); }
const basiliKol = new Map();                       // kol id → basılı yönler
function kolBas(p, yon, asagi) { if (!D) return; const s = basiliKol.get(p.id) || new Set(); asagi ? (s.delete(yon), s.add(yon)) : s.delete(yon); basiliKol.set(p.id, s); D.ayarla(p.id, [...s].pop() || 0); kumandaGuncelle(); }
function kumandaKur() {
    const k = $('#kumanda'); k.replaceChildren(); basiliKol.clear(); k.hidden = !D; if (!D) return;
    const b = (metin, id, yon, f) => { const e = el('button', {textContent: metin}); e.dataset.id = id; e.dataset.yon = yon; e.onpointerdown = v => { v.preventDefault(); e.setPointerCapture(v.pointerId); f(true); }; e.onpointerup = e.onpointercancel = () => f(false); return e; };
    for (const p of D.m.parca) if (p.tur === 'dugme') k.append(b('Düğme ' + Z.tusAd(p.tus), p.id, 0, a => dugmeBas(p, a)));
        else if (p.tur === 'kol') { const t = TUSLAR[p.tuslar] || TUSLAR.oklar; k.append(b(t[2], p.id, -1, a => kolBas(p, -1, a)), b(t[3], p.id, 1, a => kolBas(p, 1, a))); }
    kumandaGuncelle();
}
function kumandaGuncelle() { for (const e of $('#kumanda').children) { const v = D && D.durum[e.dataset.id]; e.classList.toggle('acik', +e.dataset.yon ? v === +e.dataset.yon : !!v); } }

// ------------------------------------------------------------------ fare / dokunma
const parmak = new Map(); let kistir = null;
tuval.addEventListener('contextmenu', e => e.preventDefault());
tuval.addEventListener('pointerdown', e => {
    tuval.setPointerCapture(e.pointerId); parmak.set(e.pointerId, e); document.activeElement?.blur?.();
    if (parmak.size === 2) { const [a, b] = [...parmak.values()]; if (surek && surek.once) { M = JSON.parse(surek.once); } surek = null; D && D.birak(); kistir = {d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2}; return; }
    if (parmak.size > 2) return;
    const n = imlec = dunya(e.clientX, e.clientY); kirli = true;
    const kaydir = {tur: 'kaydir', px: e.clientX, py: e.clientY, kx: kam.x, ky: kam.y};
    if (e.button === 1 || e.button === 2) { surek = {...kaydir, sag: e.button === 2}; return; }
    if (D) {
        for (const p of [...D.m.parca].reverse()) if (p.tur === 'dugme' || p.tur === 'kol') { const k = D.konum(p.id), l = k.b.getLocalPoint(new C.pl.Vec2(n.x, n.y));
            if (Math.hypot(l.x - p.x, l.y - p.y) < .55) { if (p.tur === 'dugme') { dugmeBas(p, true); surek = {tur: 'dugme', p}; } else { const y = l.x < p.x ? -1 : 1; kolBas(p, y, true); surek = {tur: 'kol', p, y}; } return; } }
        surek = D.tut(n.x, n.y) ? {tur: 'cek'} : kaydir; return;
    }
    if (arac === 'sil') { surek = {tur: 'sil'}; const v = vur(n); if (v) silId(v.id); return; }
    if (arac === 'kablo') { const o = elekVur(n); if (kabloUc && o && o.id !== kabloUc) { kabloBitir(o); return; } if (o) { kabloUc = o.id; surek = {tur: 'kablo', bas: o.id}; } else { kabloUc = null; surek = kaydir; } return; }
    if (arac !== 'sec') { surek = {tur: 'koy', bas: izgara(n)}; return; }
    const s = C.bul(M, secili);
    if (s && s.renk) { const i = tutamaklar(s).findIndex(u => Math.hypot(u.x - n.x, u.y - n.y) < Math.max(.4, 12 / kam.z)); if (i >= 0) { surek = {tur: 'boy', p: s, i, once: JSON.stringify(M)}; return; } }
    const v = vur(n); secili = v ? v.id : null; surek = v && !v.a ? {tur: 'tasi', id: v.id, bas: izgara(n), once: JSON.stringify(M), dx: 0, dy: 0} : v ? null : kaydir; yenile();
});
function kabloBitir(o) { const a = kabloUc; kabloUc = null; const k = C.kablola(M, a, o.id); if (k) degisti(); else tost('Bu ikisi zaten bağlı'); kirli = true; }
tuval.addEventListener('pointermove', e => {
    if (parmak.has(e.pointerId)) parmak.set(e.pointerId, e);
    if (kistir && parmak.size === 2) { const [a, b] = [...parmak.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), x = (a.clientX + b.clientX) / 2, y = (a.clientY + b.clientY) / 2;
        kam.x -= (x - kistir.x) / kam.z; kam.y -= (y - kistir.y) / kam.z; yakinlas(d / (kistir.d || 1), x, y); kistir = {d, x, y}; takip = null; return; }
    const n = imlec = dunya(e.clientX, e.clientY); kirli = true; if (!surek) { if (!D) tuval.style.cursor = arac === 'sec' ? (vur(n) ? 'grab' : '') : 'crosshair'; else tuval.style.cursor = ''; return; }
    if (surek.tur === 'kaydir') { const dx = e.clientX - surek.px, dy = e.clientY - surek.py; if (Math.hypot(dx, dy) > 4) { surek.oynadi = true; takip = null; } if (surek.oynadi) { kam.x = surek.kx - dx / kam.z; kam.y = surek.ky - dy / kam.z; } }
    else if (surek.tur === 'cek') D && D.cek(n.x, n.y);
    else if (surek.tur === 'sil') { const v = vur(n); if (v) silId(v.id); }
    else if (surek.tur === 'tasi') { const g = izgara(n), dx = g.x - surek.bas.x, dy = g.y - surek.bas.y; if (dx === surek.dx && dy === surek.dy) return; surek.dx = dx; surek.dy = dy; M = JSON.parse(surek.once); const G = C.grup(M, surek.id); C.donusum(G, (x, y) => ({x: x + dx, y: y + dy})); C.yukari(M, G); }
    else if (surek.tur === 'boy') { const g = izgara(n); M = JSON.parse(surek.once); const p = C.bul(M, surek.p.id), T = PARCA[p.tur], o = surek.i ? {x: p.x, y: p.y} : {x: p.x2, y: p.y2};
        if (T.bicim === 'cizgi') { if (Math.hypot(g.x - o.x, g.y - o.y) < (T.enAz || 1)) return; if (surek.i) { p.x2 = g.x; p.y2 = g.y; } else { p.x = g.x; p.y = g.y; } }
        else { p.x = Math.min(o.x, g.x); p.y = Math.min(o.y, g.y); p.x2 = Math.max(o.x, g.x); p.y2 = Math.max(o.y, g.y); if (T.oyuncak) { if (p.x === p.x2) p.x2++; if (p.y === p.y2) p.y2++; } } }
});
function birak(e) {
    parmak.delete(e.pointerId); if (kistir) { if (!parmak.size) kistir = null; surek = null; return; }
    const s = surek; surek = null; kirli = true; if (!s) return; const n = dunya(e.clientX, e.clientY);
    if (s.tur === 'kaydir') { if (s.sag && !s.oynadi && !D) sec('sec'); return; }
    if (D) { if (s.tur === 'cek') D.birak(); else if (s.tur === 'dugme') { if (s.p.basili) dugmeBas(s.p, false); } else if (s.tur === 'kol') kolBas(s.p, s.y, false); return; }
    if (e.type === 'pointercancel') { if (s.once) M = JSON.parse(s.once); return yenile(); }
    if (s.tur === 'koy') koy(arac, s.bas, izgara(n));
    else if (s.tur === 'kablo') { const o = elekVur(n); if (o && o.id !== s.bas) kabloBitir(o); else if (!o) { kabloUc = null; tost('Kabloyu elektrikli bir parçada bırak'); } }
    else if (s.tur === 'tasi' && (s.dx || s.dy)) { const g = C.grup(M, s.id), i = new Set(g.parca.map(p => p.id)); let k = 0; for (const p of g.parca) k += C.otomatikTak(M, p, q => !i.has(q)); if (k) tost('Takıldı'); degisti(); }
    else if (s.tur === 'boy') { C.dogrula(M); const p = C.bul(M, s.p.id); C.yukari(M, {parca: [p], bag: []}); C.dogrula(M); C.otomatikTak(M, p); degisti(); }
}
tuval.addEventListener('pointerup', birak); tuval.addEventListener('pointercancel', birak);
tuval.addEventListener('pointerleave', () => { if (!surek) { imlec = null; kirli = true; } });
tuval.addEventListener('wheel', e => { e.preventDefault(); yakinlas(Math.exp(-Math.max(-60, Math.min(60, e.deltaY * (e.deltaMode ? 20 : 1))) * .004), e.clientX, e.clientY); }, {passive: false});

// ------------------------------------------------------------------ klavye
addEventListener('keydown', e => {
    if ($('#pencere').open || e.target.tagName === 'INPUT' && e.target.type === 'text') return; const k = e.key.toLowerCase();
    if (tusBekle) { e.preventDefault(); if (k !== 'escape') { tusBekle.tus = k; degisti(); } tusBekle = null; yenile(); return; }
    if (e.ctrlKey || e.metaKey) { const f = {z: () => geri(e.shiftKey ? 1 : -1), y: () => geri(1), s: () => kaydet(), d: () => !D && kopyala()}[k]; if (f) { e.preventDefault(); f(); } return; }
    if (D) { if (k === 'escape') return durdur(); let bu = false;
        for (const p of D.m.parca) { if (p.tur === 'dugme' && p.tus === k) { bu = true; if (!e.repeat) dugmeBas(p, true); } if (p.tur === 'kol') { const i = (TUSLAR[p.tuslar] || TUSLAR.oklar).indexOf(k); if (i === 0 || i === 1) { bu = true; if (!e.repeat) kolBas(p, i ? 1 : -1, true); } } }
        if (bu) e.preventDefault(); else if (k === ' ') { e.preventDefault(); durdur(); } return; }
    if (e.target.type === 'range' && k.startsWith('arrow')) return;
    if (k === ' ') { e.preventDefault(); basla(); } else if (k === 'escape') { kabloUc = null; sec('sec'); } else if ((k === 'delete' || k === 'backspace') && secili) silId(secili); else if (k === 'r') cevir(false); else if (k === 'k') sec('kablo'); else if (k === 'x') sec('sil');
});
addEventListener('keyup', e => { if (!D) return; const k = e.key.toLowerCase(); for (const p of D.m.parca) { if (p.tur === 'dugme' && p.tus === k && p.basili) dugmeBas(p, false); if (p.tur === 'kol') { const i = (TUSLAR[p.tuslar] || TUSLAR.oklar).indexOf(k); if (i === 0 || i === 1) kolBas(p, i ? 1 : -1, false); } } });
addEventListener('blur', () => { if (!D) return; for (const p of D.m.parca) { if (p.tur === 'dugme' && p.basili) D.ayarla(p.id, 0); if (p.tur === 'kol') D.ayarla(p.id, 0); } basiliKol.clear(); kumandaGuncelle(); });

// ------------------------------------------------------------------ sağ menü
const MENU = [['Yapı', ['cubuk', 'blok', 'teker', 'ayak', 'agirlik', 'yay']], ['Hareket', ['motor', 'servo', 'piston']], ['Elektrik', ['pil', 'kablo', 'dugme', 'kol', 'lamba']], ['Bağlantı', ['vida', 'mil', 'civi']], ['Oyuncak', ['kutu', 'top']]];
const IPUCU = {sec: '', sil: 'Silmek istediğin şeye tıkla', kablo: 'Pilden başla, elektrikli parçaya doğru sürükle', cubuk: 'Sürükleyerek çiz, başka bir parçanın deliğine değince takılır', blok: 'Sürükleyerek boyunu ayarla', piston: 'Sürükleyerek çiz. Elektrik verince uzayıp kısalır.', yay: 'İki deliğin arasına sürükle',
    motor: 'İki parçanın birleştiği deliğe koy. Boşluğa koyarsan duvara sabitlenir.', servo: 'İki parçanın birleştiği deliğe koy: ileri geri sallar.', vida: 'Üst üste gelen iki parçayı sıkıca tutar', mil: 'Üst üste gelen iki parça serbest döner', civi: 'Parçayı duvara sabitler', teker: 'Bir deliğe koy, sonra ortasına Motor tak'};
function simge(k) {
    const t = el('canvas', {width: 152, height: 88}), x = t.getContext('2d'); let z = 34; x.translate(76, 44);
    const g = C.bos(), p = (tur, ...a) => C.yeniParca(g, tur, ...a);
    if (k === 'kablo') { x.scale(z, z); Z.kablo(x, {x: -1.4, y: -.4}, {x: 1.4, y: -.4}, '#374151'); return t; }
    if (BAG[k]) { x.scale(56, 56); Z.bag(x, {tur: k}, 0, k === 'civi' ? -.2 : 0, 0, 1); return t; }
    const T = PARCA[k]; let s = {cubuk: [0, 0, 3, 0], piston: [0, 0, 3, 0], yay: [0, 0, 3, 0], agirlik: [0, 0, 1, 1], blok: [0, 0, 2, 1]}[k] || (T.bicim === 'alan' ? [0, 0] : [0, 0]);
    const q = p(k, ...s), b = C.kutula(q); z = Math.min(140 / (b[2] - b[0]), 80 / (b[3] - b[1] + (k === 'ayak' ? .2 : 0)), 52); x.scale(z, z); x.translate(-(b[0] + b[2]) / 2, -(b[1] + b[3]) / 2); Z.model(x, g); return t;
}
function menuKur() {
    const m = $('#menu'); m.replaceChildren();
    for (const [bas, l] of MENU) { const g = el('div', {className: 'izgara'}); m.append(el('h2', {textContent: bas}), g);
        for (const k of l) { const b = el('button', {className: 'esya', title: IPUCU[k] || ''}, simge(k), el('span', {textContent: k === 'kablo' ? 'Kablo' : (PARCA[k] || BAG[k]).ad})); b.dataset.arac = k; g.append(b); esyaTut(b, k); } }
    const z = el('div', {className: 'zemin'}); m.append(el('h2', {textContent: 'Zemin'}), z);
    for (const [k, t] of [['duz', 'Düz'], ['tepe', 'Tepe'], ['basamak', 'Basamak']]) { const b = el('button', {textContent: t}); b.dataset.zemin = k; b.onclick = () => { M.zemin = k; C.yukari(M, M); degisti(); }; z.append(b); }
}
function esyaTut(b, k) {                           // tıkla = eline al; menüden sahneye sürükle = bırakınca takılır
    b.onpointerdown = e => { if (e.button || D) return; b.setPointerCapture(e.pointerId); surek = {tur: 'menu', px: e.clientX, py: e.clientY}; };
    b.onpointermove = e => { if (!surek || surek.tur !== 'menu') return; if (!surek.cik && (k === 'kablo' || Math.hypot(e.clientX - surek.px, e.clientY - surek.py) < 12)) return; if (!surek.cik) { surek.cik = true; sec(k); }
        imlec = e.clientX < innerWidth - menuG() ? dunya(e.clientX, e.clientY) : null; kirli = true; };
    b.onpointerup = e => { const s = surek; surek = null; if (!s || s.tur !== 'menu') return; if (!s.cik) return sec(arac === k ? 'sec' : k); if (imlec) { const n = izgara(imlec); koy(k, n, n); } sec('sec'); };
    b.onpointercancel = () => { surek = null; imlec = null; sec('sec'); };
    b.onclick = e => { if (e.detail === 0) sec(arac === k ? 'sec' : k); };   // klavyeyle
}
function sec(k) { arac = k; if (k !== 'sec') secili = null; if (k !== 'kablo') kabloUc = null; yenile(); }

// ------------------------------------------------------------------ seçim kartı
function kart() {
    const k = $('#secim'), s = !D && arac !== 'sil' && C.bul(M, secili), w = !D && M.kablo.find(x => x.id === secili); k.hidden = !s && !w; if (k.hidden) return; k.replaceChildren();
    const ekle = (...e) => k.append(...e);
    if (w) { ekle(el('h3', {textContent: 'Kablo'}), el('p', {textContent: 'Elektriği taşır'}), isler([['Sil', () => silId(w.id), 1]])); return; }
    const bagMi = !!BAG[s.tur], T = PARCA[s.tur] || BAG[s.tur]; ekle(el('h3', {textContent: T.ad}));
    const kaydir = (ad, a, en, ec, birim = '', adim = 1) => { const o = el('output', {textContent: s[a] + birim}), i = el('input', {type: 'range', min: en, max: ec, step: adim, value: s[a], ariaLabel: ad}); i.oninput = () => { C.bul(M, s.id)[a] = +i.value; o.textContent = i.value + birim; kirli = true; }; i.onchange = degisti; ekle(el('label', {className: 'satir'}, ad, i, o)); };
    const onay = (ad, a, f) => { const i = el('input', {type: 'checkbox', checked: !!s[a]}); i.onchange = () => { s[a] = i.checked; f && f(); C.dogrula(M); degisti(); }; ekle(el('label', {className: 'satir2'}, ad, i)); };
    const secenek = (ad, a, l) => { const t = el('div', {className: 'takim'}); for (const [v, m] of l) { const b = el('button', {textContent: m, className: s[a] === v ? 'secili' : ''}); b.onclick = () => { s[a] = v; degisti(); }; t.append(b); } ekle(el('div', {className: 'satir2'}, ad, t)); };
    if (bagMi) { ekle(el('p', {textContent: T.acik})); const t = el('div', {className: 'turler'}); for (const x of Object.keys(BAG)) { const b = el('button', {textContent: BAG[x].ad, className: x === s.tur ? 'secili' : ''}); b.disabled = x === 'vida' && s.parca.length < 2 || x === 'civi' && !s.parca.length; b.onclick = () => { const g = C.bagKoy(M, x, {x: s.x, y: s.y}); if (g) { if ((x === 'motor' || x === 'servo') && g.parca.length > 1) g.duvar = false; secili = g.id; } degisti(); }; t.append(b); } ekle(t); }
    if (s.r !== undefined) kaydir('Boy', 'r', 1, 4, '', .5);
    if (s.tur === 'piston') { secenek('Çalışma', 'mod', [['gitgel', 'Git gel'], ['kumanda', 'Kumanda']]); kaydir('Uzama', 'uzama', 10, 100, '%', 5); }
    if (s.tur === 'servo') { secenek('Çalışma', 'mod', [['gitgel', 'Git gel'], ['kumanda', 'Kumanda']]); kaydir('Açı', 'aci', 10, 180, '°', 5); }
    if (s.hiz !== undefined) kaydir('Hız', 'hiz', 1, 10); if (s.guc !== undefined) kaydir('Güç', 'guc', 1, 10);
    if (s.faz !== undefined && s.mod === 'gitgel') kaydir('Sıra', 'faz', 0, 95, '%', 5); if (s.sert !== undefined) kaydir('Sertlik', 'sert', 1, 10);
    if (s.ters !== undefined) onay('Ters yön', 'ters');
    if (bagMi && s.duvar !== undefined && (s.parca.length > 1 || s.parca.length && s.tur !== 'mil')) onay('Duvara sabit', 'duvar');
    if (s.tur === 'dugme') { const b = el('button', {textContent: tusBekle === s ? 'Bir tuşa bas…' : Z.tusAd(s.tus)}); b.onclick = () => { tusBekle = s; b.blur(); yenile(); }; ekle(el('div', {className: 'satir2'}, 'Klavye tuşu', b)); onay('Basılı tutunca çalışsın', 'basili'); if (!s.basili) onay('Açık başlasın', 'acik'); }
    if (s.tur === 'kol') secenek('Tuşlar', 'tuslar', [['oklar', '◀ ▶'], ['ad', 'A D'], ['ws', 'S W']]);
    if (['cubuk', 'blok', 'piston', 'teker', 'lamba', 'kutu', 'top', 'yay'].includes(s.tur)) { const r = el('div', {className: 'renkler'}); for (const x of RENK) { const b = el('button', {title: 'Renk', className: s.renk === x ? 'secili' : ''}); b.style.background = x; b.onclick = () => { s.renk = x; degisti(); }; r.append(b); } ekle(r); }
    const bagli = !bagMi && M.bag.some(b => b.parca.includes(s.id));
    ekle(isler([['Kopyala', kopyala], ['Aynala', () => cevir(true)], ['Döndür', () => cevir(false)], bagli && ['Sök', () => { C.sok(M, s.id); degisti(); tost('Ayrıldı, şimdi tek başına taşıyabilirsin'); }], !bagMi && M.parca[M.parca.length - 1] !== s && ['Öne al', () => { M.parca.push(...M.parca.splice(M.parca.indexOf(s), 1)); degisti(); }], ['Sil', () => silId(s.id), 1]]));
}
const isler = l => el('div', {className: 'isler'}, ...l.filter(Boolean).map(([t, f, k]) => { const b = el('button', {textContent: t, className: k ? 'tehlike' : ''}); b.onclick = f; return b; }));
function yenile() {
    kirli = true; kart(); $('#basla b').textContent = D ? 'Durdur' : 'Başlat';
    for (const b of document.querySelectorAll('[data-arac]')) b.classList.toggle('secili', b.dataset.arac === arac); for (const b of document.querySelectorAll('[data-zemin]')) b.classList.toggle('secili', b.dataset.zemin === M.zemin);
    $('[data-is=geri]').disabled = gi <= 0; $('[data-is=ileri]').disabled = gi >= gecmis.length - 1;
    if (!!D === $('#kumanda').hidden) kumandaKur();
    $('#ipucu').textContent = D ? '' : arac !== 'sec' ? IPUCU[arac] || 'Koymak için tıkla' : M.parca.length || M.bag.length ? '' : 'Sağdan bir parça seçip buraya sürükle, ya da Örnekler’den hazır bir makine aç.';
    const b = (ad ? ad + ' · ' : '') + 'Robot Atölyesi'; if (document.title !== b) { document.title = b; post({op: 'baslik', metin: b}); }
}

// ------------------------------------------------------------------ pencereler
const pen = $('#pencere'); pen.addEventListener('click', e => { if (e.target === pen) pen.close(); });
function ac(dar, ...e) { durdur(); pen.className = dar ? 'dar' : ''; pen.replaceChildren(...e); if (!pen.open) pen.showModal(); }
const alt = (...b) => el('div', {className: 'alt'}, ...b); const dug = (t, f, k = '') => { const b = el('button', {textContent: t, className: k}); b.onclick = f; return b; };
function kaydet(adi) {
    if (!M.parca.length) return tost('Kaydedecek bir makine yok'); if (!adi && !ad) return adSor(); adi = adi || ad; ad = adi;
    kayit[ad] = {model: C.kopya(M), resim: Z.resim(M).toDataURL('image/png'), zaman: Date.now()}; if (kopru) post({op: 'kaydet', ad, veri: kayit[ad]}); else yerel(); otoKaydet(); yenile(); tost('“' + ad + '” kaydedildi');
}
function adSor() {
    const i = el('input', {type: 'text', maxLength: 40, value: ad || '', placeholder: 'Örneğin: Yürüyen köpek'}), u = el('p', {}), b = dug('Kaydet', tamam, 'onay'); let emin = null;
    function tamam() { const a = i.value.replace(/[\/\\\x00-\x1f]/g, ' ').replace(/^\.+/, '').trim(); if (!a) return i.focus(); if (kayit[a] && a !== ad && emin !== a) { emin = a; u.textContent = 'Bu adda bir makine var. Üstüne yazmak için bir daha bas.'; b.textContent = 'Üstüne yaz'; return; } pen.close(); kaydet(a); }
    i.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); tamam(); } }; ac(true, el('h2', {textContent: 'Makinene bir ad ver'}), i, u, alt(dug('Vazgeç', () => pen.close()), b)); i.focus(); i.select();
}
function ekleSahneye(m) {                           // kayıtlı makineyi sahnedekinin yanına koy
    m = C.kopya(m); const es = new Map(), s = M.parca.length ? C.sinir([...M.parca, ...M.bag])[2] : 0, l = C.sinir([...m.parca, ...m.bag])[0], k = Math.ceil(s - l) + 1;
    for (const o of [...m.parca, ...m.bag]) { es.set(o.id, M.son); o.id = C.yeniId(M); } for (const b of m.bag) b.parca = b.parca.map(i => es.get(i)); C.donusum(m, (x, y) => ({x: x + k, y})); C.yukari(M, m);
    M.parca.push(...m.parca); M.bag.push(...m.bag); for (const w of m.kablo) C.kablola(M, es.get(w.a), es.get(w.b)); degisti(); sigdir();
}
function liste() {
    const l = Object.entries(kayit).sort((a, b) => b[1].zaman - a[1].zaman), k = el('div', {className: 'kartlar'});
    for (const [a, v] of l) { let emin = false; const s = dug('Sil', () => { if (!emin) { emin = true; s.textContent = 'Emin misin?'; return; } delete kayit[a]; if (ad === a) ad = null; if (kopru) post({op: 'sil', ad: a}); else yerel(); yenile(); liste(); }, 'sil');
        k.append(el('div', {className: 'kart'}, el('img', {src: v.resim || '', alt: ''}), el('b', {textContent: a, title: a}), el('small', {textContent: new Date(v.zaman).toLocaleString('tr', {dateStyle: 'medium', timeStyle: 'short'})}), el('div', {}, dug('Aç', () => { pen.close(); yukle(v.model, a); }), dug('Ekle', () => { pen.close(); ekleSahneye(v.model); }), s))); }
    ac(false, el('h2', {textContent: 'Makinelerim'}), l.length ? k : el('p', {textContent: 'Henüz kayıtlı makine yok. Bir şey yapıp Kaydet’e bas.'}), alt(M.parca.length ? dug('Farklı adla kaydet', adSor) : null, dug('Kapat', () => pen.close())));
}
function ornekler() { const k = el('div', {className: 'kartlar'}); for (const o of Object.values(window.ORNEK)) { const m = o.yap(); k.append(el('div', {className: 'kart'}, el('img', {src: Z.resim(m).toDataURL(), alt: ''}), el('b', {textContent: o.ad}), el('small', {textContent: o.acik}), el('div', {}, dug('Aç', () => { pen.close(); yukle(m, null); tost('Başlat’a bas ve dene'); })))); } ac(false, el('h2', {textContent: 'Örnekler'}), k, alt(dug('Kapat', () => pen.close()))); }
const IS = {geri: () => geri(-1), ileri: () => geri(1), yeni: () => { const v = M.parca.length; yukle(C.bos(), null); if (v) tost('Boş sahne. Eskisi için Geri al.'); }, kaydet: () => kaydet(), liste, ornek: ornekler};
for (const b of document.querySelectorAll('[data-is]')) b.onclick = () => IS[b.dataset.is]();
for (const [k, t] of [['sec', 'Seç'], ['kablo', 'Kablo'], ['sil', 'Sil']]) { const b = el('button', {textContent: t}); b.dataset.arac = k; b.onclick = () => sec(k); $('#araclar').append(b); }
$('#basla').onclick = e => { basla(); e.currentTarget.blur(); };

// ------------------------------------------------------------------ başla
menuKur(); boyutla(); if (oto && oto.model && oto.model.parca) { M = oto.model; ad = oto.ad || null; }
C.dogrula(M); gecmis = [JSON.stringify(M)]; gi = 0; sigdir(); yenile(); requestAnimationFrame(dongu);
window.ROBOT = {get M() { return M; }, get D() { return D; }, get kam() { return kam; }, get arac() { return arac; }, get secili() { return secili; }, get kayit() { return kayit; }, yukle, basla, durdur, sec, koy, kaydet, otoSimdi,
    ekran: (x, y) => ({x: (x - kam.x) * kam.z + (innerWidth - menuG()) / 2, y: (y - kam.y) * kam.z + innerHeight / 2})};
})();
