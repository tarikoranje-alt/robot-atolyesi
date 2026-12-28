# Robot Atölyesi

Parçaları birleştirip kendi robotunu kurduğun, iki boyutlu bir fizik oyunu. Bir amacı ya da bölümleri yok; kur, çalıştır, bak ne oluyor.

- Bloklar, çubuklar, tekerlekler, ayaklar, yaylar ve ağırlıklar birbirine oturur
- Motor, kol motoru ve piston; pil, düğme ve kablolarla çalışır
- Hazır örnekler: araba, yürüyen robot, kol ve krank
- Makineler `~/Robotlarim` klasörüne kaydedilir

## Kurulum

Gerekenler: Python 3, PyGObject, GTK 4, WebKitGTK 6.0.

```
./install.sh
```

## Dosyalar

- `robot.py`: pencere ve kayıt
- `web/cekirdek.js`: parçalar, elektrik ve fizik
- `web/arayuz.js`, `web/cizim.js`: arayüz ve çizim
- `web/ornekler.js`: hazır makineler
- `dev/`: testler

Fizik motoru [planck.js](https://github.com/piqnt/planck.js) (MIT, lisansı `web/planck-LICENSE.txt` dosyasında).
