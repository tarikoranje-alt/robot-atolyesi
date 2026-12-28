// Arayüz testi: ekransız tarayıcıda gerçek fare/klavye olayları. node dev/arayuz-test.js <chrome-headless-shell> <resim klasörü>
const {spawn} = require('child_process'), fs = require('fs'), path = require('path'), os = require('os');
const [, , CH, RES] = process.argv, prof = fs.mkdtempSync(os.tmpdir() + '/rob'); let kaldi = 0;
const ok = (ad, k, ek) => { console.log((k ? 'GEÇTİ ' : 'KALDI ') + ad + (ek !== undefined ? '  (' + JSON.stringify(ek) + ')' : '')); if (!k) kaldi++; };
const bek = ms => new Promise(r => setTimeout(r, ms));
(async () => {
    const p = spawn(CH, ['--remote-debugging-port=0', '--user-data-dir=' + prof, '--window-size=1240,800', '--mute-audio', 'file://' + path.resolve(__dirname, '../web/index.html')]);
    const port = await new Promise(r => { let s = ''; p.stderr.on('data', d => { s += d; const m = s.match(/127\.0\.0\.1:(\d+)/); if (m) r(m[1]); }); });
    await bek(500); const t = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x => x.type === 'page'), ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
    let id = 0; const bekle = new Map(), hata = []; ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { bekle.get(m.id)(m.result || m); } else if (m.method === 'Runtime.exceptionThrown') hata.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); };
    const cdp = (method, params = {}) => new Promise(r => { bekle.set(++id, r); ws.send(JSON.stringify({id, method, params})); });
    await cdp('Runtime.enable'); await cdp('Page.enable');
    const js = async s => { const r = await cdp('Runtime.evaluate', {expression: s, returnByValue: true, awaitPromise: true}); if (r.exceptionDetails) hata.push(s + ' → ' + r.exceptionDetails.exception?.description); return r.result?.value; };
    const fare = (type, x, y, o = {}) => cdp('Input.dispatchMouseEvent', {type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1, ...o});
    const yer = (x, y) => js(`ROBOT.ekran(${x},${y})`);
    const surukle = async (a, b) => { await fare('mousePressed', a.x, a.y); for (let i = 1; i <= 6; i++) await fare('mouseMoved', a.x + (b.x - a.x) * i / 6, a.y + (b.y - a.y) * i / 6); await fare('mouseReleased', b.x, b.y); };
    const tikla = async a => { await fare('mousePressed', a.x, a.y); await fare('mouseReleased', a.x, a.y); };
    const orta = s => js(`(()=>{const e=document.querySelector(${JSON.stringify(s)});e.scrollIntoView({block:'nearest'});const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);
    const al = async k => tikla(await orta(`#menu [data-arac=${k}]`));
    const tus = async (key, code, up = true, mod = 0) => { await cdp('Input.dispatchKeyEvent', {type: 'keyDown', key, code, modifiers: mod}); if (up) await cdp('Input.dispatchKeyEvent', {type: 'keyUp', key, code, modifiers: mod}); };
    const resim = async ad => { await bek(150); const r = await cdp('Page.captureScreenshot'); fs.writeFileSync(`${RES}/${ad}.png`, Buffer.from(r.data, 'base64')); };
    const M = () => js('JSON.parse(JSON.stringify(ROBOT.M))');
    await resim('1-bos');
    // 1) elle araba kur
    await al('cubuk'); await surukle(await yer(0, -3), await yer(6, -3)); await al('teker'); await tikla(await yer(0, -3)); await tikla(await yer(6, -3));
    let m = await M(); ok('çubuk + 2 tekerlek takıldı', m.parca.length === 3 && m.bag.length === 2 && m.bag.every(b => b.tur === 'mil'), m.bag.map(b => b.tur));
    await al('motor'); await tikla(await yer(0, -3)); await tikla(await yer(6, -3)); m = await M(); ok('motorlar yerinde', m.bag.length === 2 && m.bag.every(b => b.tur === 'motor' && b.parca.length === 2));
    await surukle(await orta('#menu [data-arac=pil]'), await yer(2, -3)); await surukle(await orta('#menu [data-arac=kol]'), await yer(4, -3)); m = await M(); ok('menüden sürükleyip bırakma', m.parca.length === 5 && m.bag.length === 4, m.bag.length);
    await al('kablo'); const pil = await yer(2.5, -3), kol = await yer(4, -3);
    await surukle(pil, kol); await surukle(kol, await yer(0, -3)); await surukle(kol, await yer(6, -3)); m = await M(); ok('3 kablo çekildi', m.kablo.length === 3, m.kablo.length);
    await resim('2-araba-yapim'); await tus('Escape', 'Escape');
    // 2) çalıştır, sür
    await tus(' ', 'Space'); ok('başladı', await js('!!ROBOT.D')); const x0 = await js('ROBOT.D.nokta(ROBOT.D.m.parca[0].id,{x:3,y:-3}).x');
    await tus('ArrowRight', 'ArrowRight', false); await bek(1800); await resim('3-araba-surus'); const x1 = await js('ROBOT.D.nokta(ROBOT.D.m.parca[0].id,{x:3,y:-3}).x'); await cdp('Input.dispatchKeyEvent', {type: 'keyUp', key: 'ArrowRight', code: 'ArrowRight'}); ok('→ ile gitti', x1 - x0 > 4, +(x1 - x0).toFixed(1));
    const kd = await orta('#kumanda button'); await fare('mousePressed', kd.x, kd.y); await bek(100); ok('ekrandaki ◀ düğmesi', await js('Object.values(ROBOT.D.durum)[0]') === -1); await fare('mouseReleased', kd.x, kd.y); ok('bırakınca durur', await js('Object.values(ROBOT.D.durum)[0]') === 0);
    { const q = await js('(()=>{const n=ROBOT.D.nokta(ROBOT.D.m.parca[0].id,{x:1,y:-3});return ROBOT.ekran(n.x,n.y)})()'), y0 = await js('ROBOT.D.nokta(ROBOT.D.m.parca[0].id,{x:3,y:-3}).y'); await fare('mousePressed', q.x, q.y); const cek = await js('!!ROBOT.D.el'); for (let i = 1; i < 8; i++) { await fare('mouseMoved', q.x, q.y - i * 25); await bek(60); } const y1 = await js('ROBOT.D.nokta(ROBOT.D.m.parca[0].id,{x:3,y:-3}).y'); await fare('mouseReleased', q.x, q.y - 175); ok('fareyle kaldırılır', cek && y1 < y0 - 1, +(y1 - y0).toFixed(1)); }
    await tus(' ', 'Space'); ok('durunca yapım aynen durur', JSON.stringify(await M()) === JSON.stringify(m));
    // 3) taşı, geri al, kopyala, sök, tür değiştir
    await tikla(await yer(3, -3)); await resim('4-secim'); await surukle(await yer(1, -3), await yer(3, -5)); let n = await M(); ok('bütün makine birlikte taşınır', n.parca[0].x === 2 && n.parca[0].y === -5 && n.bag.length === 4, [n.parca[0].x, n.parca[0].y]);
    await tus('z', 'KeyZ', true, 2); ok('geri al', (await M()).parca[0].x === 0); await tus('y', 'KeyY', true, 2); ok('yinele', (await M()).parca[0].x === 2); await tus('z', 'KeyZ', true, 2);
    await tikla(await yer(1, -3)); await tus('d', 'KeyD', true, 2); n = await M(); ok('kopya kablolarıyla', n.parca.length === 10 && n.kablo.length === 6, [n.parca.length, n.kablo.length]); await tus('z', 'KeyZ', true, 2);
    await tikla(await yer(0, -3)); await js(`[...document.querySelectorAll('.turler button')].find(b=>b.textContent==='Kol motoru').click()`); n = await M(); ok('motor → kol motoru', n.bag.some(b => b.tur === 'servo' && b.aci === 60 && b.parca.length === 2)); await resim('5-kolmotoru'); await tus('z', 'KeyZ', true, 2);
    // 4) kaydet, yeni, aç
    await js(`document.querySelector('[data-is=kaydet]').click()`); await cdp('Input.insertText', {text: 'Deneme araba'}); await tus('Enter', 'Enter'); ok('kaydedildi', await js(`!!ROBOT.kayit['Deneme araba']`)); await js(`document.querySelector('[data-is=yeni]').click()`); ok('yeni boş', (await M()).parca.length === 0);
    await js(`document.querySelector('[data-is=liste]').click()`); await resim('6-makinelerim'); await js(`[...document.querySelectorAll('.kart button')].find(b=>b.textContent==='Aç').click()`); ok('kayıttan açıldı', (await M()).parca.length === 5 && (await M()).kablo.length === 3);
    await bek(700); await cdp('Page.reload'); await bek(700); ok('kapat-aç: son hali geldi', (await M()).parca.length === 5 && await js(`document.title`) === 'Deneme araba · Robot Atölyesi');
    // 5) örnekler
    await js(`document.querySelector('[data-is=ornek]').click()`); await resim('7-ornekler'); await js(`document.querySelector('#pencere').close()`);
    for (const k of ['yuruyen', 'kol', 'krank']) { await js(`ROBOT.yukle(ORNEK.${k}.yap(),null);ROBOT.basla()`); await bek(1500); await resim('8-' + k); await js('ROBOT.durdur()'); }
    // 6) sınır durumlar
    await js(`document.querySelector('[data-is=yeni]').click()`); await al('cubuk'); await surukle(await yer(2, 3), await yer(6, 3)); n = await M(); ok('zeminin altına konan yukarı alınır', n.parca[0].y <= 0, n.parca[0].y);
    await al('vida'); await tikla(await yer(3, -6)); ok('boşlukta vida reddedilir', (await M()).bag.length === 0); await al('motor'); await tikla(await yer(3, -6)); ok('boşlukta motor duvara', (await M()).bag[0]?.duvar === true);
    await cdp('Emulation.setDeviceMetricsOverride', {width: 700, height: 520, deviceScaleFactor: 1, mobile: false}); await bek(200); await resim('9-kucuk');
    ok('JS hatası yok', !hata.length, hata.slice(0, 3)); console.log(kaldi ? kaldi + ' KALDI' : 'hepsi geçti'); p.kill(); fs.rmSync(prof, {recursive: true, force: true}); process.exit(kaldi ? 1 : 0);
})();
