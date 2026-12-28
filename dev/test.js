// Çekirdek testi: ~/.local/lib/node/bin/node dev/test.js
const C = require('../web/cekirdek.js'), O = require('../web/ornekler.js');
let kaldi = 0; const ok = (ad, k, ek) => { console.log((k ? 'GEÇTİ ' : 'KALDI ') + ad + (ek !== undefined ? '  (' + ek + ')' : '')); if (!k) kaldi++; };
const kos = (d, sn, f) => { for (let i = 0; i < sn * 120; i++) { d.adim(1 / 120); f && f(d); } };
const f2 = x => +x.toFixed(2);
module.exports = {kos, C, O};
if (require.main !== module) return;
{ // lego takma
    const m = C.bos(), a = C.yeniParca(m, 'cubuk', 0, -4, 6, -4), b = C.yeniParca(m, 'cubuk', 6, -4, 6, -1);
    C.otomatikTak(m, b); ok('çubuk çubuğa vidalanır', m.bag.length === 1 && m.bag[0].tur === 'vida');
    const t = C.yeniParca(m, 'teker', 0, -4); C.otomatikTak(m, t); ok('tekerlek mile takılır', C.bagBul(m, t).tur === 'mil');
    C.bagKoy(m, 'motor', {x: 6, y: -4}); ok('vida motora dönüşür', m.bag.length === 2 && C.bagBul(m, {x: 6, y: -4}).tur === 'motor');
    ok('tek makine', C.grup(m, a.id).parca.length === 3); C.sok(m, t.id); ok('sökülünce ayrılır', C.grup(m, a.id).parca.length === 2);
}
{ // duvara motor, sonra çubuk; elektrik var/yok
    const m = C.bos(), mo = C.bagKoy(m, 'motor', {x: 0, y: -10}), c = C.yeniParca(m, 'cubuk', 0, -10, 4, -10); C.otomatikTak(m, c);
    ok('boş motora çubuk takılır', mo.parca.length === 1 && mo.duvar);
    const pil = C.yeniParca(m, 'pil', 10, -1), d = C.yeniParca(m, 'dugme', 14, 0);
    let w = new C.Dunya(m); kos(w, 3); ok('elektriksiz dönmez', Math.abs(w.konum(c.id).a) < 2.5, f2(w.konum(c.id).a));
    C.kablola(m, pil.id, d.id); C.kablola(m, d.id, mo.id); w = new C.Dunya(m); w.ayarla(d.id, 1); kos(w, 3); const a = w.konum(c.id).a;
    ok('elektrikle döner', Math.abs(a - 13.2) < 1, f2(a)); w.ayarla(d.id, 0); kos(w, 2); const b = w.konum(c.id).a; kos(w, 1);
    ok('düğme kapanınca durur', Math.abs(w.konum(c.id).a - b) < 1.6, f2(w.konum(c.id).a - b));
}
{ // piston uzar kısalır
    const m = C.bos(), p = C.yeniParca(m, 'piston', 0, -5, 4, -5), pil = C.yeniParca(m, 'pil', 0, -8); C.bagKoy(m, 'civi', {x: 0, y: -5}); C.kablola(m, p.id, pil.id);
    const w = new C.Dunya(m); let en = 1e9, ec = 0; kos(w, 5, w => { const x = w.nokta(p.id, {x: 4, y: -5}, 1).x; en = Math.min(en, x); ec = Math.max(ec, x); });
    ok('piston git-gel', en < 4.2 && ec > 6, f2(en) + '..' + f2(ec));
}
const yol = (m, id, sn, f) => { const w = new C.Dunya(m); f && f(w); const s = w.konum(id); let ay = 0, eg = 0; const p = C.bul(m, id);
    const x0 = p.x; kos(w, sn, w => { eg = Math.max(eg, Math.abs(w.konum(id).a)); }); const e = w.nokta(id, p); return {dx: f2(e.x - x0), dy: f2(e.y - p.y), eg: f2(eg), w}; };
for (const [ad, o] of Object.entries(O)) {
    const m = o.yap(), w = new C.Dunya(m); ok(ad + ': kurulum uyarısız', !w.uyari.length, JSON.stringify(w.uyari));
    const d = JSON.stringify(m); ok(ad + ': kayıt-yükleme aynı', JSON.stringify(JSON.parse(d)) === d);
    kos(w, 10, 0); const nan = m.parca.some(p => p.tur !== 'yay' && !isFinite(w.konum(p.id).x)); ok(ad + ': 10 sn sağlam', !nan);
}
{ const m = O.araba.yap(), g = m.parca.find(p => p.tur === 'blok').id, k = m.parca.find(p => p.tur === 'kol').id;
  let r = yol(m, g, 4); ok('araba boşta durur', Math.abs(r.dx) < 1, r.dx);
  r = yol(m, g, 4, w => w.ayarla(k, 1)); ok('araba sağa gider', r.dx > 8 && r.eg < 1, r.dx + ' eğim ' + r.eg);
  r = yol(m, g, 4, w => w.ayarla(k, -1)); ok('araba sola gider', r.dx < -8, r.dx);
  m.zemin = 'tepe'; r = yol(m, g, 12, w => w.ayarla(k, 1)); ok('araba tepeyi aşar', r.dx > 36, r.dx); }
{ const m = O.yuruyen.yap(), g = m.parca.find(p => p.tur === 'blok').id, r = yol(m, g, 15); ok('robot yürür', Math.abs(r.dx) > 6 && r.eg < 1, r.dx + ' eğim ' + r.eg); }
{ const m = O.kol.yap(), a = m.parca.filter(p => p.tur === 'piston')[1], w = new C.Dunya(m); let lo = 1e9, hi = -1e9, g0 = w.nokta(m.parca[0].id, {x: 0, y: 0}).x;
  kos(w, 10, w => { const y = w.nokta(a.id, a).y; lo = Math.min(lo, y); hi = Math.max(hi, y); }); ok('piston kol kalkar', hi - lo > 2, f2(hi - lo)); }
{ const m = O.krank.yap(), w = new C.Dunya(m); const c = m.parca.filter(p => p.tur === 'cubuk')[1]; let lo = 1e9, hi = -1e9;
  kos(w, 6, w => { const x = w.nokta(c.id, c).x; lo = Math.min(lo, x); hi = Math.max(hi, x); }); ok('krank iter çeker', hi - lo > 2.5, f2(hi - lo)); }
{ const m = O.araba.yap(); C.donusum(C.grup(m, m.parca[0].id), (x, y) => ({x: -x, y}), true); C.dogrula(m); const w = new C.Dunya(m); ok('aynalama bağları korur', !w.uyari.length && m.bag.length === O.araba.yap().bag.length); }
{ const t = Date.now(), m = O.yuruyen.yap(); kos(new C.Dunya(m), 10); ok('hız: 10 sn fizik', Date.now() - t < 2500, (Date.now() - t) + ' ms'); }
console.log(kaldi ? kaldi + ' KALDI' : 'hepsi geçti'); process.exit(kaldi ? 1 : 0);
