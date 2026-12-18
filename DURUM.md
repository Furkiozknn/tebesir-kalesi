# Tebeşir Kalesi — durum

Çalışma adı: Kale Yıkma (BESINCI-GRUP madde 20). HTML5 Canvas + saf JavaScript; kurulum ve bağımlılık yok. Görsel ve ses tamamen kodla üretiliyor.

- **Sürüm:** 0.1 (2026-12-18), ilk oynanabilir prototip.
- **Oyun:** üstten 2'ye 2 arena, 3 dakika (berabere biterse 1 dakika uzatma). Amaç karşı kalenin 4 burcunu yıkmak.
  - Ortada doğan gülle vurulunca yuvarlanır; hızlı çarparsa kaleye 2–7 hasar verir. Yakın vuruş 1 hasar, kahraman başına saniyede bir.
  - **Özgün kural:** yol tuşu basılı tutulunca arkanda tebeşir yol kalır (tebeşir sınırlı, yol 14 sn sonra silinir).
    - Yol üstündeki herkes kayar: dost, düşman ve gülle.
    - Çizim yönünde itme tam, ters yönde zayıf ama yol iki yönde de kaygan. Kaleye açtığın otoyolu rakip de kullanır.
  - Kahramanın 3 canı var; vuruş iter ve can götürür. Nakavt olan 3 sn sonra kalesinde doğar. Dosta vuruş yok.
- **Modlar:**
  - Tek oyuncu: sen + bot, 2 bota karşı.
  - Birlikte: 2 kişi aynı takım.
  - Karşı karşıya: 2 kişi karşı takımlarda, yanlarında birer bot.
  - İzle.
  - Zorluk Kolay/Normal/Zor: rakip botların tepki süresi, nişan hatası ve yol kullanımı; Kolay %15 daha yavaş yürür.
- **Kontroller:**
  - 1P: WASD, vur F/Boşluk, yol G/Sol Shift.
  - 2P: Oklar/IJKL, vur Enter/O, yol Sağ Shift/U.
  - Tek modda 1P ok tuşlarını da kullanabilir.
  - Oyun kolu: sol çubuk, A/X vur, RB/B yol.
- **Dosyalar:**
  - `mantik.js`: saf mantık ve botlar, tohumlu ve belirlenimci.
  - `oyun.js`: görünüm, ses, girdi, kayıt (`localStorage` `tebesir_v1`).
  - `index.html`
  - `tests/test.js`
  - Araçlar:
    - `tools/olcum.js`: yol kuralı ölçümü.
    - `tools/profiller.js`: 8 oyuncu profili.
    - `tools/tempo.js`: maç temposu.
    - `tools/girdi.js`: tarayıcı olay hattından tuş testi.
    - `tools/fps.js`: Intel UHD'de kare süresi.
    - `tools/cek.sh` + `tools/sahneler.sh`: ekran görüntüleri.
    - `tools/kilitli.sh`: ortak kilitle çalıştırma.
    - `tools/yayin_gorsel.py`: yayın görselleri.
  - Sunucu: `python -m http.server 8767 --bind 127.0.0.1` (oyun klasöründe).
- **Geliştirici parametreleri:** `?mod=tek|birlikte|karsi|izle`, `?demo=1` (herkes bot), `?tohum=N`, `?ileri=sn`, `?sahne=yardim|son`, `?fps=1`.

## Ölçümler
- Testler: `node tests/test.js` → 15 geçti, 0 kaldı.
- Profiller (`node tools/profiller.js 20`, 1. oyuncunun yerine davranışı ayarlı bot), kazanma oranı:

| Profil | Kolay | Normal | Zor |
|---|---|---|---|
| acemi | 7/20 | 0/20 | 0/20 |
| ortalama | 20/20 | 9/20 | 1/20 |
| usta | 20/20 | 17/20 | 6/20 |

- Düzeltilen açık: gülleyle uğraşmayıp kaleye koşan oyuncu Zor'a karşı 18/20 kazanıyordu. Kaleye yakın vuruşa 1 sn bekleme eklendi ve savunma botu kaleye dayanan düşmanı önce karşılıyor. Şimdi Normal'e karşı 7/20, Zor'a karşı 1/20.
- Tuş testi (`node tools/girdi.js`, DevTools klavye olayları): 13 geçti, 0 kaldı.
  - Kapsananlar: menüden giriş, 1P yürüme, yol ve vuruş, Esc ile duraklatma ve devam, 2P ok tuşları, Sağ Shift ve Enter, karşı karşıya modunda 2P kırmızı kahraman.
- Performans (`node tools/fps.js`, başlıksız Chrome, Intel UHD Graphics, ANGLE D3D11):
  - Kare başına güncelleme + çizim ortalama 1.33–1.43 ms, p99 3.7–4.4 ms.
  - Başlıksız Chrome'da 53–58 FPS; 960×540 dahil.
- Tempo (`node tools/tempo.js`, medyan): ilk kale hasarı 17.8 sn, ilk burç yıkımı 80 sn; kale hasarsız en uzun süre 43 sn (en kötü 115 sn).
- Yayın görselleri: `yayin-gorsel/` (kapak 630×500, ikon 512, afiş 1280×640, ekran-1..4). Ham ekranlar `ekran/ham-*.png`.

## Test edilmeyen
- İnsan eliyle oynama ve iki kişinin tek klavyede gerçek denemesi (Chrome uzantısı bağlı değildi). Tuşlar yalnız DevTools olaylarıyla sınandı.
- Gerçek oyun kolu.
- Ses kulakla dinlenmedi.

## Önerilen yayın
- Sürüm v0.1.0. README için tek satır: "Tebeşir Kalesi v0.1.0: tahtaya yol çiz, gülleyi kaydır, kaleyi yık; tek kişi botlarla ya da iki kişi tek klavyede."
- Yayın, git ve README üst oturumda.

## Yedek
- `_yedek/kale-yikma_20261218-223629_ilk-surum.zip` (son)
