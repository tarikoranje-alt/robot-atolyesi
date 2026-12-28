// Parçaların görünüşü. Bütün çizimler model biriminde (1 = bir kare).
(function () {
'use strict';
const C = window.C, TAU = Math.PI * 2;
const koyu = (h, k = .72) => '#' + [1, 3, 5].map(i => Math.round(parseInt(h.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
function kutu(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function boya(c, renk, kalin = .07) { c.fillStyle = renk; c.fill(); c.lineWidth = kalin; c.strokeStyle = koyu(renk); c.stroke(); }
function delik(c, x, y, r = .13) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = 'rgba(255,255,255,.85)'; c.fill(); c.lineWidth = .04; c.strokeStyle = 'rgba(0,0,0,.35)'; c.stroke(); }
function hap(c, a, b, k) { c.lineCap = 'round'; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.lineWidth = k; c.stroke(); }
function simsek(c, x, y, b, renk) { c.beginPath(); for (const [i, [u, v]] of [[.12, -.5], [-.3, .08], [-.02, .08], [-.12, .5], [.3, -.1], [.03, -.1]].entries()) c[i ? 'lineTo' : 'moveTo'](x + u * b, y + v * b); c.closePath(); c.fillStyle = renk; c.fill(); }

// d: {deger: elektrik (-1..1), acik, yon, mil: piston milinin kayması}
function parca(c, p, d = {}) {
    const r = p.renk;
    c.lineJoin = 'round';
    switch (p.tur) {
    case 'cubuk': {
        const a = {x: p.x, y: p.y}, b = {x: p.x2, y: p.y2};
        c.strokeStyle = koyu(r); hap(c, a, b, .66); c.strokeStyle = r; hap(c, a, b, .52);
        for (const h of C.delikler(p)) delik(c, h.x, h.y); break;
    }
    case 'blok': kutu(c, p.x - .45, p.y - .45, p.x2 - p.x + .9, p.y2 - p.y + .9, .16); boya(c, r); for (const h of C.delikler(p)) delik(c, h.x, h.y); break;
    case 'agirlik': {
        kutu(c, p.x - .45, p.y - .45, p.x2 - p.x + .9, p.y2 - p.y + .9, .12); boya(c, r); for (const h of C.delikler(p)) delik(c, h.x, h.y);
        c.fillStyle = '#fff'; c.font = '600 .5px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle';
        if (p.x2 > p.x || p.y2 > p.y) c.fillText('KG', (p.x + p.x2) / 2 + (p.x2 - p.x) % 2 * 0, (p.y + p.y2) / 2 + ((p.x2 - p.x) % 2 || (p.y2 - p.y) % 2 ? 0 : .32)); break;
    }
    case 'teker': {
        c.beginPath(); c.arc(p.x, p.y, p.r - .03, 0, TAU); boya(c, r);
        c.beginPath(); c.arc(p.x, p.y, p.r * .74, 0, TAU); c.fillStyle = '#e5e7eb'; c.fill();
        c.strokeStyle = koyu(r, 1); c.lineWidth = .1;
        for (let i = 0; i < 3; i++) { const a = i * TAU / 6 + .5, u = Math.cos(a) * p.r * .74, v = Math.sin(a) * p.r * .74; c.beginPath(); c.moveTo(p.x - u, p.y - v); c.lineTo(p.x + u, p.y + v); c.stroke(); }
        for (const h of C.delikler(p)) delik(c, h.x, h.y); break;
    }
    case 'ayak': c.beginPath(); c.moveTo(p.x - .4, p.y - .35); c.lineTo(p.x + .4, p.y - .35); c.lineTo(p.x + .5, p.y + .35); c.lineTo(p.x - .5, p.y + .35); c.closePath(); boya(c, '#9ca3af');
        kutu(c, p.x - 1.05, p.y + .3, 2.1, .4, .2); boya(c, r); delik(c, p.x, p.y); break;
    case 'pil': {
        const w = p.x2 - p.x + .9, h = p.y2 - p.y + .9; kutu(c, p.x - .45, p.y - .45, w, h, .14); boya(c, '#374151');
        const yat = w >= h; c.fillStyle = r; if (yat) { kutu(c, p.x - .45, p.y - .45, w * .7, h, .14); } else kutu(c, p.x - .45, p.y - .45 + h * .3, w, h * .7, .14); c.fill();
        simsek(c, (p.x + p.x2) / 2 - (yat ? .13 : 0), (p.y + p.y2) / 2 + (yat ? 0 : .13), .78, '#fff');
        for (const q of C.delikler(p)) delik(c, q.x, q.y, .1); break;
    }
    case 'dugme': kutu(c, p.x - .45, p.y - .45, .9, .9, .16); boya(c, '#e5e7eb');
        c.beginPath(); c.arc(p.x, p.y, .31, 0, TAU); boya(c, d.acik ? '#22c55e' : r);
        c.fillStyle = '#fff'; c.font = '700 .36px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(tusAd(p.tus), p.x, p.y + .02); break;
    case 'kol': { kutu(c, p.x - .45, p.y - .1, .9, .55, .14); boya(c, '#d1d5db');
        const a = (d.yon || 0) * .55; c.strokeStyle = '#4b5563'; hap(c, {x: p.x, y: p.y + .1}, {x: p.x + Math.sin(a) * .5, y: p.y + .1 - Math.cos(a) * .5}, .13);
        c.beginPath(); c.arc(p.x + Math.sin(a) * .5, p.y + .1 - Math.cos(a) * .5, .19, 0, TAU); boya(c, r); break; }
    case 'lamba': if (d.deger) { const g = c.createRadialGradient(p.x, p.y, .2, p.x, p.y, 1.6); g.addColorStop(0, r + 'cc'); g.addColorStop(1, r + '00'); c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y, 1.6, 0, TAU); c.fill(); }
        kutu(c, p.x - .24, p.y + .1, .48, .35, .06); boya(c, '#9ca3af'); c.beginPath(); c.arc(p.x, p.y - .08, .36, 0, TAU); boya(c, d.deger ? r : '#f3f4f6'); break;
    case 'kutu': { const w = p.x2 - p.x, h = p.y2 - p.y; kutu(c, p.x + .04, p.y + .04, w - .08, h - .08, .08); boya(c, r, .09); c.strokeStyle = koyu(r, .82); c.lineWidth = .09;
        c.strokeRect(p.x + .28, p.y + .28, w - .56, h - .56); c.beginPath(); c.moveTo(p.x + .28, p.y + .28); c.lineTo(p.x2 - .28, p.y2 - .28); c.stroke(); break; }
    case 'top': c.beginPath(); c.arc(p.x, p.y, p.r - .03, 0, TAU); boya(c, r); c.beginPath(); c.arc(p.x, p.y, p.r * .6, -.9, .9); c.lineWidth = .1; c.strokeStyle = 'rgba(255,255,255,.8)'; c.stroke(); break;
    }
}
// Piston iki parçadır: gövde ve kayan mil ayrı dönüşümle çizilir
function pistonMil(c, p) {
    const L = Math.hypot(p.x2 - p.x, p.y2 - p.y), a = Math.atan2(p.y2 - p.y, p.x2 - p.x);
    c.save(); c.translate(p.x, p.y); c.rotate(a); kutu(c, L * .25, -.15, L * .75, .3, .1); boya(c, '#d1d5db'); c.beginPath(); c.arc(L, 0, .33, 0, TAU); boya(c, '#9ca3af'); delik(c, L, 0); c.restore();
}
function pistonGovde(c, p, d = {}) {
    const L = Math.hypot(p.x2 - p.x, p.y2 - p.y), a = Math.atan2(p.y2 - p.y, p.x2 - p.x), g = L * .62;
    c.save(); c.translate(p.x, p.y); c.rotate(a); kutu(c, -.38, -.38, g + .5, .76, .18); boya(c, p.renk); delik(c, 0, 0);
    kutu(c, g - .12, -.38, .24, .76, .08); boya(c, koyu(p.renk)); simsek(c, g / 2 + .05, 0, .6, d.deger ? '#fde047' : '#fff'); c.restore();
}
function yay(c, p, a, b) {
    const L = Math.hypot(b.x - a.x, b.y - a.y) || .01; c.save(); c.translate(a.x, a.y); c.rotate(Math.atan2(b.y - a.y, b.x - a.x));
    const n = Math.max(5, Math.round(Math.hypot(p.x2 - p.x, p.y2 - p.y) * 2.2)); c.beginPath(); c.moveTo(0, 0); c.lineTo(L * .08, 0);
    for (let i = 0; i < n; i++) c.lineTo(L * (.08 + .84 * (i + .5) / n), i % 2 ? .3 : -.3);
    c.lineTo(L * .92, 0); c.lineTo(L, 0); c.lineWidth = .13; c.lineJoin = 'round'; c.lineCap = 'round'; c.strokeStyle = p.renk; c.stroke();
    for (const x of [0, L]) { c.beginPath(); c.arc(x, 0, .17, 0, TAU); boya(c, '#fff', .08); } c.restore();
}
// Bağlantı: a = dönen parçanın açısı
function bag(c, b, x, y, a = 0, deger = 0) {
    c.save(); c.translate(x, y);
    if (b.duvar || b.tur === 'civi') { c.beginPath(); c.moveTo(-.55, .62); c.lineTo(0, -.1); c.lineTo(.55, .62); c.closePath(); boya(c, '#d1d5db'); }
    if (b.tur === 'vida') { c.beginPath(); c.arc(0, 0, .2, 0, TAU); boya(c, '#9ca3af', .06); c.strokeStyle = '#374151'; c.lineWidth = .06; c.beginPath(); c.moveTo(-.11, -.11); c.lineTo(.11, .11); c.moveTo(.11, -.11); c.lineTo(-.11, .11); c.stroke(); }
    else if (b.tur === 'mil') { c.beginPath(); c.arc(0, 0, .24, 0, TAU); boya(c, '#fff', .1); c.beginPath(); c.arc(0, 0, .08, 0, TAU); c.fillStyle = '#374151'; c.fill(); }
    else if (b.tur === 'civi') { c.beginPath(); c.arc(0, 0, .22, 0, TAU); boya(c, '#1f2937'); }
    else {
        const s = b.tur === 'servo', r = s ? '#8b5cf6' : '#f97316';
        c.beginPath(); c.arc(0, 0, .43, 0, TAU); boya(c, deger ? r : koyu(r, .88), .08);
        c.rotate(a); c.strokeStyle = '#fff'; c.fillStyle = '#fff'; c.lineWidth = .08; c.lineCap = 'butt';
        if (s) { c.beginPath(); c.arc(0, .1, .27, Math.PI * 1.17, Math.PI * 1.83); c.stroke(); for (const k of [-1, 1]) ok(c, k * .25, -.02, k * .75 + (k < 0 ? Math.PI : 0)); c.beginPath(); c.arc(0, .1, .08, 0, TAU); c.fill(); }
        else { const t = b.ters ? -1 : 1; c.scale(t, 1); c.beginPath(); c.arc(0, 0, .24, -2.4, 1.6); c.stroke(); ok(c, 0, .24, Math.PI); c.beginPath(); c.arc(0, 0, .08, 0, TAU); c.fill(); }
    }
    c.restore();
}
function ok(c, x, y, a) { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(.14, 0); c.lineTo(-.05, -.12); c.lineTo(-.05, .12); c.closePath(); c.fill(); c.restore(); }
function kablo(c, a, b, renk, t) {
    const o = {x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + Math.min(1.4, .25 + Math.hypot(a.x - b.x, a.y - b.y) * .16)};
    c.lineCap = 'round'; c.beginPath(); c.moveTo(a.x, a.y); c.quadraticCurveTo(o.x, o.y, b.x, b.y); c.lineWidth = .2; c.strokeStyle = '#fff'; c.stroke(); c.lineWidth = .11; c.strokeStyle = renk; c.stroke();
    for (const u of [a, b]) { c.beginPath(); c.arc(u.x, u.y, .12, 0, TAU); c.fillStyle = renk; c.fill(); }
    if (t !== undefined) for (let i = 0; i < 3; i++) { const s = (t + i / 3) % 1, q = 1 - s; c.beginPath(); c.arc(q * q * a.x + 2 * q * s * o.x + s * s * b.x, q * q * a.y + 2 * q * s * o.y + s * s * b.y, .1, 0, TAU); c.fillStyle = '#fff'; c.fill(); }
    return o;
}
const tusAd = t => ({' ': '␣', enter: '⏎', shift: '⇧'}[t] || (t || '').toLocaleUpperCase('tr').slice(0, 2));
// Duran bir modeli çiz (küçük resim ve simgeler)
function model(c, m) {
    for (const p of m.parca) if (p.tur === 'piston') { pistonMil(c, p); pistonGovde(c, p); } else if (p.tur !== 'yay') parca(c, p, {acik: p.acik});
    for (const p of m.parca) if (p.tur === 'yay') yay(c, p, {x: p.x, y: p.y}, {x: p.x2, y: p.y2});
    for (const b of m.bag) bag(c, b, b.x, b.y);
}
function resim(m, w = 400, h = 220) {
    const k = document.createElement('canvas'); k.width = w; k.height = h; const c = k.getContext('2d');
    if (!m.parca.length && !m.bag.length) return k;
    const s = C.sinir([...m.parca, ...m.bag]), z = Math.min((w - 20) / (s[2] - s[0]), (h - 20) / (s[3] - s[1]), 60);
    c.translate(w / 2, h / 2); c.scale(z, z); c.translate(-(s[0] + s[2]) / 2, -(s[1] + s[3]) / 2); model(c, m); return k;
}
window.Cizim = {parca, pistonMil, pistonGovde, yay, bag, kablo, model, resim, tusAd, koyu};
})();
