// Robot Atölyesi çekirdeği: model (parçalar, bağlantılar, kablolar), elektrik ve fizik.
// Ekrandan bağımsızdır; node ile de çalışır (dev/test.js).
// Birim: 1 = bir ızgara karesi. y AŞAĞI doğru artar (ekran gibi), zemin y=0.
(function (kok) {
'use strict';
const pl = typeof require === 'function' && typeof module === 'object' ? require('./planck.min.js') : kok.planck;
const V = (x, y) => new pl.Vec2(x, y);
const G = 25;                         // yerçekimi
const KAL = 0.31;                     // çubuk yarı kalınlığı
const YAKIN = 0.33;                   // delik toleransı

// ------------------------------------------------------------------ tanımlar
// bicim: 'cizgi' iki uçlu, 'alan' ızgara dikdörtgeni, 'nokta' tek delikli
const PARCA = {
    cubuk:  {ad: 'Çubuk', bicim: 'cizgi', renk: '#4a90d9', yog: 0.8},
    blok:   {ad: 'Blok', bicim: 'alan', renk: '#f2a33a', yog: 0.7, en: 1, boy: 1},
    teker:  {ad: 'Tekerlek', bicim: 'nokta', renk: '#4b5563', yog: 0.7, r: 1.5, surt: 1.6},
    ayak:   {ad: 'Ayak', bicim: 'nokta', renk: '#374151', yog: 1, surt: 2},
    agirlik:{ad: 'Ağırlık', bicim: 'alan', renk: '#6b7280', yog: 6, en: 1, boy: 1},
    piston: {ad: 'Piston', bicim: 'cizgi', renk: '#d9534f', yog: 0.9, elek: true, enAz: 3,
        uzama: 60, hiz: 5, faz: 0, mod: 'gitgel', guc: 6, ters: false},
    yay:    {ad: 'Yay', bicim: 'cizgi', renk: '#22a06b', sert: 5, govdesiz: true, enAz: 1},
    pil:    {ad: 'Pil', bicim: 'alan', renk: '#2fb457', yog: 1.2, en: 1, boy: 0, elek: true},
    dugme:  {ad: 'Düğme', bicim: 'nokta', renk: '#e5484d', yog: 0.8, elek: true, tus: '1', basili: false, acik: false},
    kol:    {ad: 'Yön kolu', bicim: 'nokta', renk: '#8b5cf6', yog: 0.8, elek: true, tuslar: 'oklar'},
    lamba:  {ad: 'Lamba', bicim: 'nokta', renk: '#facc15', yog: 0.5, elek: true},
    kutu:   {ad: 'Kutu', bicim: 'alan', renk: '#c08a52', yog: 0.35, en: 2, boy: 2, oyuncak: true},
    top:    {ad: 'Top', bicim: 'nokta', renk: '#ef6fa8', yog: 0.25, r: 1, oyuncak: true, sek: 0.7},
};
const BAG = {
    vida:  {ad: 'Vida', acik: 'Sıkıca tutar, dönmez'},
    mil:   {ad: 'Mil', acik: 'Serbest döner', duvar: false},
    motor: {ad: 'Motor', acik: 'Elektrikle sürekli döner', elek: true, hiz: 4, guc: 5, ters: false, duvar: false},
    servo: {ad: 'Kol motoru', acik: 'Elektrikle ileri geri sallanır', elek: true, hiz: 4, guc: 6, aci: 60, faz: 0,
        mod: 'gitgel', ters: false, duvar: false},
    civi:  {ad: 'Çivi', acik: 'Duvara sabitler'},
};
const ZEMIN = {
    duz: [[-200, 0], [200, 0]],
    tepe: [[-200, 0], [12, 0], [20, -2], [26, -2], [34, 0], [42, -1], [47, 0], [52, -1.5], [58, 0], [70, -4], [80, -4], [92, 0], [200, 0]],
    basamak: [[-200, 0], [14, 0], [14, -0.6], [20, -0.6], [20, -1.2], [26, -1.2], [26, -1.8], [36, -1.8], [36, -1.2],
        [42, -1.2], [42, -0.6], [48, -0.6], [48, 0], [200, 0]],
};

// Zemin yarım kare aşağıdadır: y=0'a konan parça tam üstüne oturur
const zeminNokta = m => (ZEMIN[m.zemin] || ZEMIN.duz).map(([x, y]) => [x, y + .5]);
function zeminUst(m, x1, x2) {         // aralıktaki en yüksek zemin (en küçük y)
    const z = zeminNokta(m); let en = 1e9;
    for (let i = 1; i < z.length; i++) {
        const [a, b] = [z[i - 1], z[i]]; if (b[0] < x1 || a[0] > x2) continue;
        for (const x of [Math.max(x1, a[0]), Math.min(x2, b[0])]) en = Math.min(en, b[0] === a[0] ? Math.min(a[1], b[1]) : a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]));
    }
    return en;
}
// ------------------------------------------------------------------ model
const bos = () => ({v: 1, parca: [], bag: [], kablo: [], zemin: 'duz', son: 1});
const kopya = o => JSON.parse(JSON.stringify(o));
const yeniId = m => m.son++;
const ESIT = (a, b) => Math.abs(a.x - b.x) < 1e-6 && Math.abs(a.y - b.y) < 1e-6;

function uzaklik(p, a, b) {           // noktanın doğru parçasına uzaklığı
    const dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy;
    const t = l ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l)) : 0;
    return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
}
const uclar = p => [{x: p.x, y: p.y}, {x: p.x2, y: p.y2}];

function yeniParca(m, tur, x, y, x2, y2) {
    const T = PARCA[tur], p = {id: yeniId(m), tur, x, y, renk: T.renk};
    if (T.bicim === 'cizgi') { p.x2 = x2; p.y2 = y2; }
    if (T.bicim === 'alan') {
        if (x2 === undefined) { x2 = x + T.en; y2 = y + T.boy; }
        p.x = Math.min(x, x2); p.y = Math.min(y, y2); p.x2 = Math.max(x, x2); p.y2 = Math.max(y, y2);
    }
    for (const k of ['r', 'uzama', 'hiz', 'faz', 'mod', 'guc', 'ters', 'sert', 'tus', 'basili', 'acik', 'tuslar'])
        if (T[k] !== undefined) p[k] = T[k];
    m.parca.push(p);
    return p;
}
// Parçanın delikleri (ızgara noktaları). alt: pistonda 0=gövde ucu, 1=mil ucu
function delikler(p) {
    const T = PARCA[p.tur], d = [];
    if (T.oyuncak) return d;
    if (p.tur === 'piston' || p.tur === 'yay') return uclar(p);
    if (T.bicim === 'cizgi') {
        const [a, b] = uclar(p);
        for (let x = Math.min(a.x, b.x); x <= Math.max(a.x, b.x); x++)
            for (let y = Math.min(a.y, b.y); y <= Math.max(a.y, b.y); y++)
                if (uzaklik({x, y}, a, b) <= YAKIN - 0.08) d.push({x, y});
    } else if (T.bicim === 'alan') {
        for (let x = p.x; x <= p.x2; x++) for (let y = p.y; y <= p.y2; y++) d.push({x, y});
    } else if (p.tur === 'teker') {
        const n = Math.ceil(p.r);
        for (let x = -n; x <= n; x++) for (let y = -n; y <= n; y++)
            if (Math.hypot(x, y) <= p.r - 0.4) d.push({x: p.x + x, y: p.y + y});
    } else d.push({x: p.x, y: p.y});
    return d;
}
const delikVar = (p, n) => delikler(p).some(d => ESIT(d, n));
const altUc = (p, n) => p.tur === 'piston' && ESIT(n, {x: p.x2, y: p.y2}) ? 1 : 0;
const bul = (m, id) => m.parca.find(p => p.id === id) || m.bag.find(b => b.id === id);
const bagBul = (m, n) => m.bag.find(b => ESIT(b, n));
// Noktadaki bağlanabilir parçalar, alttan üste
const noktadakiler = (m, n) => m.parca.filter(p => p.tur !== 'yay' && delikVar(p, n));

class Birlik {                         // birleşik küme (union-find)
    constructor() { this.u = new Map(); }
    bul(a) { if (!this.u.has(a)) this.u.set(a, a); let r = a; while (this.u.get(r) !== r) r = this.u.get(r); this.u.set(a, r); return r; }
    bir(a, b) { this.u.set(this.bul(a), this.bul(b)); }
}
function gruplar(m, haric) {
    const B = new Birlik();
    for (const p of m.parca) B.bul(p.id);
    for (const b of m.bag) {
        const l = b.parca.filter(i => i !== haric);
        for (let i = 1; i < l.length; i++) B.bir(l[0], l[i]);
    }
    for (const y of m.parca) if (y.tur === 'yay' && y.id !== haric) for (const u of uclar(y)) {
        const l = noktadakiler(m, u); if (l.length && l[l.length - 1].id !== haric) B.bir(y.id, l[l.length - 1].id);
    }
    return B;
}
function grup(m, id) {                 // id'nin bağlı olduğu bütün makine
    const b0 = m.bag.find(b => b.id === id);
    if (b0) { if (!b0.parca.length) return {parca: [], bag: [b0]}; id = b0.parca[0]; }
    const B = gruplar(m), r = B.bul(id), parca = m.parca.filter(p => B.bul(p.id) === r);
    const s = new Set(parca.map(p => p.id));
    return {parca, bag: m.bag.filter(b => b.parca.some(i => s.has(i)))};
}

function yeniBag(m, tur, n, parca) {
    const b = {id: yeniId(m), tur, x: n.x, y: n.y, parca};
    bagTur(b, tur); m.bag.push(b); return b;
}
function bagTur(b, tur) {              // bağlantı türünü değiştir; ortak ayarlar kalsın
    const eski = b.tur; b.tur = tur;
    for (const k of ['hiz', 'guc', 'ters', 'duvar', 'aci', 'faz', 'mod'])
        if (BAG[tur][k] === undefined) delete b[k];
        else if (b[k] === undefined || eski !== tur && k === 'mod') b[k] = BAG[tur][k];
}
// Bir şey değişince: deliği kalmayan parçaları bağlantıdan, sahipsiz kabloları listeden düş
function dogrula(m) {
    const P = new Map(m.parca.map(p => [p.id, p]));
    for (const b of m.bag) b.parca = b.parca.filter(i => P.has(i) && delikVar(P.get(i), b));
    m.bag = m.bag.filter(b => b.parca.length >= (b.tur === 'vida' ? 2 : b.tur === 'mil' ? (b.duvar ? 1 : 2) : b.tur === 'civi' ? 1 : 0));
    const e = new Set([...m.parca.filter(p => PARCA[p.tur].elek), ...m.bag.filter(b => BAG[b.tur].elek)].map(o => o.id));
    m.kablo = m.kablo.filter(k => e.has(k.a) && e.has(k.b));
}
// Yeni konan parçayı değdiği parçalara "lego gibi" tak
function otomatikTak(m, p, sadece) {
    if (PARCA[p.tur].oyuncak || p.tur === 'yay') return 0;
    const onceB = gruplar(m, p.tur === 'piston' ? p.id : undefined);
    const bagli = new Set(); let n = 0;
    for (const b of m.bag) if (b.parca.includes(p.id)) b.parca.forEach(i => bagli.add(i));
    const D = delikler(p);
    if (PARCA[p.tur].bicim === 'cizgi' && D.length > 2) {      // önce uçlar
        const [a, b] = uclar(p); D.sort((q, w) => (ESIT(w, a) || ESIT(w, b)) - (ESIT(q, a) || ESIT(q, b)));
    }
    if (p.tur === 'teker') D.sort((q, w) => Math.hypot(q.x - p.x, q.y - p.y) - Math.hypot(w.x - p.x, w.y - p.y));
    const mil = p.tur === 'teker';
    for (const d of D) {
        let b = bagBul(m, d);
        if (b && !b.parca.includes(p.id)) {                     // hazır bağlantı: motorun ucuna takıl
            if (b.parca.some(i => bagli.has(i))) continue;
            if (sadece && b.parca.some(i => !sadece(i))) continue;
            b.parca.push(p.id); b.parca.forEach(i => bagli.add(i)); n++;
            if (mil && b.tur === 'vida' && ESIT(d, p)) bagTur(b, 'mil');
            continue;
        }
        if (b) continue;
        const l = noktadakiler(m, d).filter(q => q.id !== p.id && !bagli.has(q.id) && (!sadece || sadece(q.id)));
        if (!l.length) continue;
        const q = l[l.length - 1];
        const donen = mil && ESIT(d, p) || q.tur === 'teker' && ESIT(d, q);
        yeniBag(m, donen ? 'mil' : 'vida', d, [q.id, p.id]); bagli.add(q.id); n++;
    }
    if (p.tur === 'piston') {          // iki ucu aynı makineye bağlı piston vidalıysa sıkışır → mil
        const u = uclar(p).map(e => bagBul(m, e));
        const o = u.map(b => b && b.parca.find(i => i !== p.id));
        if (o[0] && o[1] && onceB.bul(o[0]) === onceB.bul(o[1])) for (const b of u) if (b.tur === 'vida') bagTur(b, 'mil');
    }
    return n;
}
// Kullanıcı bir noktaya bağlantı koydu
function bagKoy(m, tur, n) {
    const l = noktadakiler(m, n);
    let b = bagBul(m, n);
    if (tur === 'vida' && l.length < 2 || (tur === 'civi' || tur === 'mil') && !l.length) return null;
    const ids = l.map(p => p.id);
    if (b) { bagTur(b, tur); for (const i of ids) if (!b.parca.includes(i)) b.parca.push(i); }
    else b = yeniBag(m, tur, n, ids);
    if (!ids.length || tur === 'mil' && ids.length === 1) b.duvar = true;   // boşluğa konan motor, tek parçadaki mil duvara sabitlenir
    if (tur === 'mil' || tur === 'motor' || tur === 'servo') {
        // aynı iki parçayı başka yerden tutan otomatik vidalar dönmeyi kilitler: kaldır
        const s = new Set(b.parca);
        m.bag = m.bag.filter(o => o === b || o.tur !== 'vida' || o.parca.filter(i => s.has(i)).length < 2);
    }
    return b;
}
function sil(m, id) {
    m.parca = m.parca.filter(p => p.id !== id);
    m.bag = m.bag.filter(b => b.id !== id);
    m.kablo = m.kablo.filter(k => k.id !== id);
    dogrula(m);
}
function sok(m, id) {                  // parçayı makineden ayır
    for (const b of m.bag) if (b.parca.length > 1) b.parca = b.parca.filter(i => i !== id);
    m.bag = m.bag.filter(b => !(b.tur === 'civi' && b.parca.length === 1 && b.parca[0] === id));
    dogrula(m);
}
function donusum(g, f, ayna) {         // gruptaki her noktayı dönüştür
    for (const p of g.parca) {
        const a = f(p.x, p.y);
        if (p.x2 !== undefined) {
            const b = f(p.x2, p.y2);
            if (PARCA[p.tur].bicim === 'alan') {
                p.x = Math.min(a.x, b.x); p.y = Math.min(a.y, b.y); p.x2 = Math.max(a.x, b.x); p.y2 = Math.max(a.y, b.y); continue;
            }
            p.x2 = b.x; p.y2 = b.y;
        }
        p.x = a.x; p.y = a.y;
    }
    for (const b of g.bag) { const a = f(b.x, b.y); b.x = a.x; b.y = a.y; if (ayna && b.ters !== undefined) b.ters = !b.ters; }
}
function kablola(m, a, b) {
    if (a === b || m.kablo.some(k => k.a === a && k.b === b || k.a === b && k.b === a)) return null;
    const k = {id: yeniId(m), a, b}; m.kablo.push(k); return k;
}
const elektrikli = o => !!((PARCA[o.tur] || BAG[o.tur] || {}).elek);

function kutula(p) {
    if (p.x2 !== undefined) return [Math.min(p.x, p.x2) - .5, Math.min(p.y, p.y2) - .5, Math.max(p.x, p.x2) + .5, Math.max(p.y, p.y2) + .5];
    const r = p.r || (p.tur === 'ayak' ? .9 : .5); return [p.x - r, p.y - r, p.x + r, p.y + r];
}
function sinir(l) {
    const s = [1e9, 1e9, -1e9, -1e9];
    for (const p of l) { const k = p.parca && !p.renk ? [p.x - .5, p.y - .5, p.x + .5, p.y + .5] : kutula(p);
        s[0] = Math.min(s[0], k[0]); s[1] = Math.min(s[1], k[1]); s[2] = Math.max(s[2], k[2]); s[3] = Math.max(s[3], k[3]); }
    return s;
}

// ------------------------------------------------------------------ elektrik
// Pilden başlayıp kablolardan yayılır. Kapalı düğme ve boştaki kol akımı keser;
// yön kolu akımın işaretini değiştirir (motor ters döner).
function akim(m, durum) {
    const g = new Map(), kom = new Map();
    for (const k of m.kablo) for (const [a, b] of [[k.a, k.b], [k.b, k.a]]) (kom.get(a) || kom.set(a, []).get(a)).push(b);
    const T = new Map(m.parca.map(p => [p.id, p.tur])), kuyruk = [];
    for (const p of m.parca) if (p.tur === 'pil') { g.set(p.id, 1); kuyruk.push(p.id); }
    while (kuyruk.length) {
        const a = kuyruk.shift();
        for (const b of kom.get(a) || []) {
            if (g.has(b)) continue;
            let v = g.get(a); const t = T.get(b);
            if (t === 'dugme') v *= durum[b] ? 1 : 0;
            if (t === 'kol') v *= durum[b] || 0;
            if (!v) continue;
            g.set(b, v); kuyruk.push(b);
        }
    }
    return g;
}

// ------------------------------------------------------------------ fizik
class Dunya {
    constructor(model) {
        const m = this.m = kopya(model); dogrula(m);
        this.w = new pl.World({gravity: V(0, G)});
        this.t = 0; this.durum = {}; this.uyari = []; this.surucu = [];
        for (const p of m.parca) if (p.tur === 'dugme') this.durum[p.id] = p.acik ? 1 : 0; else if (p.tur === 'kol') this.durum[p.id] = 0;
        this.zemin = this.w.createBody();
        const z = zeminNokta(m);
        for (let i = 1; i < z.length; i++) this.zemin.createFixture(new pl.Edge(V(...z[i - 1]), V(...z[i])), {friction: 1});
        for (const x of [-200, 200]) this.zemin.createFixture(new pl.Edge(V(x, 0), V(x, -200)), {});
        this.kur();
        this.elektrik();
    }
    kur() {
        const m = this.m, P = new Map(m.parca.map(p => [p.id, p])), B = new Birlik(), an = (id, a) => id + ':' + a;
        const dug = (b, i) => an(i, altUc(P.get(i), b));
        // vidalı parçalar TEK katı cisim olur (gevşemez, esnemez)
        for (const p of m.parca) if (p.tur !== 'yay') { B.bul(an(p.id, 0)); if (p.tur === 'piston') B.bul(an(p.id, 1)); }
        for (const b of m.bag) if (b.tur === 'vida' || b.tur === 'civi') for (let i = 1; i < b.parca.length; i++) B.bir(dug(b, b.parca[0]), dug(b, b.parca[i]));
        const sabit = new Set(m.bag.filter(b => b.tur === 'civi').map(b => B.bul(dug(b, b.parca[0]))));
        const Gr = gruplar(m), cis = new Map(); this.govde = new Map();
        const al = (id, a) => {
            const k = an(id, a), r = B.bul(k);
            if (!cis.has(r)) cis.set(r, this.w.createBody({type: sabit.has(r) ? 'static' : 'dynamic', angularDamping: 0.15, bullet: false}));
            this.govde.set(k, cis.get(r)); return cis.get(r);
        };
        const no = new Map();
        for (const p of m.parca) {
            if (p.tur === 'yay') continue;
            const T = PARCA[p.tur], g = Gr.bul(p.id); if (!no.has(g)) no.set(g, no.size + 1);
            const o = {density: T.yog, friction: T.surt || 0.6, restitution: T.sek || 0.05, filterGroupIndex: -no.get(g), userData: p.id};
            const govde = al(p.id, 0), kutu = (b, cx, cy, w, h, a) => b.createFixture(new pl.Box(w, h, V(cx, cy), a || 0), o);
            if (p.tur === 'piston') {
                const [a, b] = uclar(p), L = Math.hypot(b.x - a.x, b.y - a.y), ac = Math.atan2(b.y - a.y, b.x - a.x), c = Math.cos(ac), s = Math.sin(ac);
                const bl = L * 0.62; kutu(govde, a.x + c * bl / 2, a.y + s * bl / 2, bl / 2 + .2, .36, ac);
                kutu(al(p.id, 1), a.x + c * (L + bl * .4) / 2, a.y + s * (L + bl * .4) / 2, (L - bl * .4) / 2 + .2, .18, ac);
            } else if (T.bicim === 'cizgi') {
                const [a, b] = uclar(p), L = Math.hypot(b.x - a.x, b.y - a.y);
                kutu(govde, (a.x + b.x) / 2, (a.y + b.y) / 2, L / 2, KAL, Math.atan2(b.y - a.y, b.x - a.x));
                for (const u of [a, b]) govde.createFixture(new pl.Circle(V(u.x, u.y), KAL), o);
            } else if (T.bicim === 'alan') {
                const k = T.oyuncak ? 0 : .45; kutu(govde, (p.x + p.x2) / 2, (p.y + p.y2) / 2, (p.x2 - p.x) / 2 + k, (p.y2 - p.y) / 2 + k);
            } else if (p.r) govde.createFixture(new pl.Circle(V(p.x, p.y), p.r), o);
            else if (p.tur === 'ayak') { kutu(govde, p.x, p.y + .05, .4, .4); kutu(govde, p.x, p.y + .5, .85, .2);
                for (const s of [-1, 1]) govde.createFixture(new pl.Circle(V(p.x + s * .85, p.y + .5), .2), o); }
            else kutu(govde, p.x, p.y, .45, .45);
        }
        for (const p of m.parca) if (p.tur === 'piston') {
            const [a, b] = uclar(p), L = Math.hypot(b.x - a.x, b.y - a.y), A = this.govde.get(an(p.id, 0)), C = this.govde.get(an(p.id, 1));
            if (A === C) { this.uyari.push({id: p.id, m: 'Piston sıkıştı: iki ucu aynı yere vidalı'}); continue; }
            const boy = L * Math.min(100, p.uzama) / 100 * .95;
            const j = this.w.createJoint(new pl.PrismaticJoint({enableMotor: true, enableLimit: true, lowerTranslation: 0, upperTranslation: boy,
                maxMotorForce: 800, motorSpeed: 0}, A, C, V(b.x, b.y), V((b.x - a.x) / L, (b.y - a.y) / L)));
            this.surucu.push({o: p, j, tur: 'piston', boy});
        }
        for (const b of m.bag) {
            if (b.tur === 'vida' || b.tur === 'civi') continue;
            let l = b.parca.map(i => this.govde.get(dug(b, i)));
            const n = V(b.x, b.y), donen = b.tur !== 'mil';
            if (b.duvar || donen && !l.length) l = [this.zemin, ...l];
            if (l.length < 2) { if (donen) this.uyari.push({id: b.id, m: BAG[b.tur].ad + ' boşta: üstüne bir parça tak'}); continue; }
            const ust = l[l.length - 1]; let kuruldu = false;
            for (let i = 1; i < l.length; i++) {
                if (l[i] === l[0]) continue;
                const surer = donen && l[i] === ust;
                const j = this.w.createJoint(new pl.RevoluteJoint({enableMotor: true, motorSpeed: 0, maxMotorTorque: surer ? 100 : 0.4, collideConnected: false}, l[0], l[i], n));
                if (surer) { this.surucu.push({o: b, j, tur: b.tur}); kuruldu = true; break; }
            }
            if (donen && !kuruldu) this.uyari.push({id: b.id, m: BAG[b.tur].ad + ' sıkıştı: iki yanı birbirine vidalı'});
        }
        this.yaylar = [];
        for (const y of m.parca) if (y.tur === 'yay') {
            const u = uclar(y).map(n => { const l = noktadakiler(m, n), p = l[l.length - 1]; return p ? this.govde.get(an(p.id, altUc(p, n))) : this.zemin; });
            const [a, b] = uclar(y);
            if (u[0] !== u[1]) this.w.createJoint(new pl.DistanceJoint({frequencyHz: 0.6 + y.sert * 0.6, dampingRatio: 0.15, collideConnected: true}, u[0], u[1], V(a.x, a.y), V(b.x, b.y)));
            this.yaylar.push({o: y, a: [u[0], V(a.x, a.y)], b: [u[1], V(b.x, b.y)]});
        }
    }
    elektrik() { this.akim = akim(this.m, this.durum); }
    ayarla(id, v) { if (this.durum[id] === v) return; this.durum[id] = v; this.elektrik(); for (let b = this.w.getBodyList(); b; b = b.getNext()) if (b.isDynamic()) b.setAwake(true); }
    adim(dt) {
        this.t += dt;
        for (const s of this.surucu) {
            const o = s.o, v = this.akim.get(o.id) || 0, yon = (o.ters ? -1 : 1), j = s.j;
            s.v = v;
            if (s.tur === 'motor') {
                j.setMaxMotorTorque(v ? 350 * o.guc : 60);
                j.setMotorSpeed(v * yon * o.hiz * 1.1);
                continue;
            }
            // Git-gel saati yalnız akım varken ilerler; faz (%) bacakları sırayla oynatır
            const piston = s.tur === 'piston', max = piston ? o.hiz * 1.2 : o.hiz * .9;
            const yer = piston ? j.getJointTranslation() : j.getJointAngle();
            const guc = piston ? 400 * o.guc : 450 * o.guc;
            let hiz = 0;
            if (v) {
                if (o.mod === 'gitgel') {
                    s.saat = (s.saat || 0) + dt * o.hiz * .11 * v;
                    // piston: 0..boy; kol: -aci/2..+aci/2; ortadan yumuşak başla
                    const d = Math.sin(2 * Math.PI * (s.saat + (o.faz || 0) / 100)) * yon;
                    const hedef = piston ? s.boy * (.5 + .5 * d) : o.aci * Math.PI / 360 * d;
                    hiz = Math.max(-max * 1.6, Math.min(max * 1.6, (hedef - yer) * 14));
                } else if (piston) hiz = v * yon * max;
                else { const h = v * yon * o.aci * Math.PI / 360; hiz = Math.max(-max, Math.min(max, (h - yer) * 12)); }
            }
            piston ? j.setMaxMotorForce(guc) : j.setMaxMotorTorque(guc);
            j.setMotorSpeed(hiz);
        }
        this.w.step(dt, 12, 8);
    }
    // Model koordinatından o anki dünya dönüşümü (gövdeler 0,0'da kurulduğu için doğrudan)
    konum(id, alt) { const b = this.govde.get(id + ':' + (alt || 0)); if (!b) return null; const p = b.getPosition(); return {x: p.x, y: p.y, a: b.getAngle(), b}; }
    nokta(id, n, alt) { const b = this.govde.get(id + ':' + (alt || 0)); return b ? b.getWorldPoint(V(n.x, n.y)) : V(n.x, n.y); }
    tut(x, y) {                        // fareyle çekmek için
        let bu = null; const n = V(x, y);
        this.w.queryAABB(new pl.AABB(V(x - .05, y - .05), V(x + .05, y + .05)), f => {
            if (f.getBody().isDynamic() && f.testPoint(n)) { bu = f; return false; } return true; });
        if (!bu) return null;
        const b = bu.getBody(); this.birak(); b.setAwake(true);
        this.el = this.w.createJoint(new pl.MouseJoint({maxForce: 90 * Math.max(4, b.getMass()) + 1500, frequencyHz: 5, dampingRatio: .8}, this.zemin, b, n));
        return bu.getUserData();
    }
    cek(x, y) { if (this.el) this.el.setTarget(V(x, y)); }
    birak() { if (this.el) { this.w.destroyJoint(this.el); this.el = null; } }
}

// Zemine giren grubu tam kare yukarı al
function yukari(m, g) {
    let k = 0;
    for (const p of g.parca) {
        const s = kutula(p), T = PARCA[p.tur], alt = T.oyuncak && p.x2 !== undefined ? s[3] - .5 : p.tur === 'ayak' ? p.y + .7 : s[3];
        k = Math.max(k, Math.ceil(alt - zeminUst(m, s[0] + .1, s[2] - .1) - .01));
    }
    if (k > 0) donusum(g, (x, y) => ({x, y: y - k}));
    return k;
}
const API = {zeminNokta, yukari, kutula, PARCA, BAG, ZEMIN, KAL, bos, kopya, yeniParca, yeniBag, bagTur, delikler, delikVar, altUc, bul, bagBul, noktadakiler, gruplar, grup,
    dogrula, otomatikTak, bagKoy, sil, sok, donusum, kablola, elektrikli, akim, sinir, uclar, uzaklik, ESIT, yeniId, Dunya, pl};
if (typeof module === 'object' && module.exports) module.exports = API; else kok.C = API;
})(typeof window === 'object' ? window : globalThis);
