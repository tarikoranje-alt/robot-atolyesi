// Hazır makineler (Örnekler menüsü). Kullanıcının yaptığı işlemlerle aynı yoldan kurulur.
(function (kok) {
'use strict';
const C = typeof require === 'function' && typeof module === 'object' ? require('./cekirdek.js') : kok.C;
function usta() {
    const m = C.bos();
    const koy = (tur, x, y, x2, y2, ek) => { const p = C.yeniParca(m, tur, x, y, x2, y2); Object.assign(p, ek); C.otomatikTak(m, p); return p; };
    const bag = (tur, x, y, ek) => { const b = C.bagKoy(m, tur, {x, y}); if (!b) throw new Error(tur + ' ' + x + ',' + y); Object.assign(b, ek); return b; };
    const kab = (...l) => { for (let i = 1; i < l.length; i++) C.kablola(m, l[i - 1].id, l[i].id); };
    return {m, koy, bag, kab};
}
const ORNEK = {
    araba: {ad: 'Araba', acik: '← → tuşlarıyla sür', yap() {
        const {m, koy, bag, kab} = usta();
        koy('cubuk', 0, -3, 7, -3); koy('blok', 2, -5, 5, -4); koy('cubuk', 2, -4, 2, -3);
        const pil = koy('pil', 3, -3), kol = koy('kol', 5, -3);
        koy('cubuk', 0, -3, 0, -1); koy('cubuk', 7, -3, 7, -1);
        koy('teker', 0, -1); koy('teker', 7, -1);
        const a = bag('motor', 0, -1), b = bag('motor', 7, -1);
        kab(pil, kol, a, b); return m;
    }},
    yuruyen: {ad: 'Yürüyen robot', acik: 'Dört bacak, dört kol motoru', yap() {
        const {m, koy, bag, kab} = usta();
        koy('blok', 0, -6, 8, -5); const pil = koy('pil', 3, -6), d = koy('dugme', 6, -6, 0, 0, {acik: true});
        // Her bacak: kalçada sallanan motor + dizde uzayıp kısalan piston (ayak havadayken kısa)
        kab(pil, d);
        for (const [x, faz] of [[0, 0], [2, 50], [6, 0], [8, 50]]) {
            const p = koy('piston', x, -5, x, -1, {uzama: 22, hiz: 4, faz: faz + 25, guc: 10}); koy('ayak', x, -1);
            const s = bag('servo', x, -5, {aci: 44, hiz: 4, faz, guc: 10});
            kab(d, s, p);
        }
        return m;
    }},
    kol: {ad: 'Piston kol', acik: '1 ve 2 ile kaldır, uzat', yap() {
        const {m, koy, bag, kab} = usta();
        koy('agirlik', -1, -1, 4, 0); koy('cubuk', 0, -1, 0, -6); koy('cubuk', 4, -1, 0, -5);
        koy('cubuk', 0, -6, 7, -6); bag('mil', 0, -6);
        const k = koy('piston', 1, -1, 5, -6, {uzama: 50, mod: 'gitgel', hiz: 3, guc: 10});
        for (const u of [{x: 1, y: -1}, {x: 5, y: -6}]) C.bagTur(C.bagBul(m, u), 'mil');
        const pil = koy('pil', 2, 0), d1 = koy('dugme', -1, 0, 0, 0, {acik: true}), d2 = koy('dugme', 0, 0, 0, 0, {tus: '2', acik: true});
        const uz = koy('piston', 7, -6, 10, -6, {uzama: 80, hiz: 3, guc: 8}); koy('ayak', 10, -6);
        kab(pil, d1, k); kab(pil, d2, uz); return m;
    }},
    krank: {ad: 'Krank', acik: 'Dönen motor, çubuğu ileri geri iter', yap() {
        const {m, koy, bag, kab} = usta();
        const mo = bag('motor', 0, -6, {hiz: 3}); koy('teker', 0, -6, 0, 0, {r: 2.5});
        koy('cubuk', 2, -6, 9, -6); C.bagTur(C.bagBul(m, {x: 2, y: -6}), 'mil');
        koy('cubuk', 9, -6, 9, -1); C.bagTur(C.bagBul(m, {x: 9, y: -6}), 'mil');
        bag('mil', 9, -1);   // sarkacın duvardaki mili
        const pil = koy('pil', -5, -1); kab(pil, mo); return m;
    }},
};
if (typeof module === 'object' && module.exports) module.exports = ORNEK; else kok.ORNEK = ORNEK;
})(typeof window === 'object' ? window : globalThis);
