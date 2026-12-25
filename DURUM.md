# Tebeşir Kalesi — durum

Çalışma adı: Kale Yıkma (BESINCI-GRUP madde 20). HTML5 Canvas + saf JavaScript; kurulum ve bağımlılık yok. Görsel ve ses tamamen kodla üretiliyor.

- **Sürüm:** 0.3 (2026-12-22): özel tebeşirler ve müzik. 0.2 (2026-12-19): öğretici, 3 arena, arayüz tuşu düzeltmesi. 0.1 (2026-12-18): ilk oynanabilir prototip.
- **0.3'te gelenler:** orta çizgide duvar/ateş/silgi tebeşiri doğar (`SPECIAL`, `KINDS`, `stepSpecial`, `collideWalls`, `b.hot`).
  - 24 bot maçı: 233 alma, 52 tutuşturma, 29 yanan gülle vuruşu, 76 silme, 39 duvardan sekme; galibiyet 10–14.
  - Kapalı şekil çizme denendi, olmadı: kahraman kendi yolunda kaydığı için çizgi kapanmıyor.
  - Müzik `muzik/tahta.ogg` (CC0, `muzik/KAYNAK.txt`); kulakla denenmedi. Testler 21/0.
- **0.2'de gelenler** (rekabet incelemesi dersleri: "öğretici şart", "içerik az"):
  - **Öğretici:** 6 adımlı kip. Adımlar: yürü, kuklaya vur, yol çiz, yolda kay, gülleye vur, gülleyi kaleye vur. Rakip yok, saat işlemez. İlk açılışta menüde öğretici seçili gelir; bitince Enter tek oyunculu maç açar. Kolay bot son adımı 20 denemenin 20'sinde 6–14 sn'de yaptı.
  - **Arenalar:** Kayalık (eski), Geçit (ortada kaya duvarı), Dağınık (yan kayalar). Menüde seçilir; varsayılan "Karışık", her maç başka arena. Kayalar noktaya göre simetrik, yani iki takım için adil (testli).
    - Bot-bot 30 maç (mavi-kırmızı): Kayalık 11-19, Geçit 15-15, Dağınık 15-15.
    - Yıkımla biten maç: Kayalık 11, Geçit 16, Dağınık 12.
    - Kare işi Geçit'te 0,73 ms, Dağınık'ta 0,67 ms.
  - **Düzeltme:** duraklatmadan Enter ile dönünce 1P boşa vuruyordu; arayüzün kullandığı tuş artık vuruş sayılmıyor (tuş testi var).
  - **Denenip geri alınan:** savunma amaçlı bot yolu (kaleye giden güllenin önüne çapraz yol). Ayrı denemede savunmacı tekme attığında kale 100 denemenin hiçbirinde vurulmadı; yol çizerken tekme oranı 100'den 33'e düştü. Maçlarda da yollu takım daha çok hasar aldı (30 maçta 8–13 galibiyet). Yol gülleyi frenleyemiyor, ancak yön değiştiriyor; tekme daha iyi.
  - **Testler:** mantık 18/0, tarayıcıda gerçek tuş 21/0.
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

## Dokunmatik (v0.4.0, 22.12.2026)
- `dokunmatik.js` dokunuşu klavye olayına çevirir; düğmeler oyun.js sonundaki `duzen` ile seçilir.
- 844x390 ve dik ekran benzetiminde denendi; gerçek telefonda denenmedi.

## Dil, ses, paylaşma (v0.5.0, 22.12.2026)
- `ortak.js` + `ceviri.js`. Kodda Türkçe metin anahtardır; yeni metin ekleyince `ceviri` tablosuna İngilizcesi de eklenir (`#` sayı, `{}` herhangi metin, sıra aynı kalmalı).
- Çevrilmemiş metinler: konsolda `Ortak.eksik`.

## v0.6.0 (22.12.2026)
- Turnuva: sekiz takım, üç tur, kura tablosu; her rakip takımın kendi huyu var, kaybeden elenir. Ayrıca telefonda dokunmatik anlatım ve yerleşim, İngilizce arayüzde kalan Türkçeler, ses düzeyi dengesi.
- Turnuva: `T.TAKIMLAR` (huy çarpanları), `T.Turnuva` (kura, tur, kayıt), `takimUygula`. Beceri: çeyrek ayarın bir altı, yarı ayarın kendisi, final bir üstü. Denge: `node tests/test.js turnuva` (normal botlara karşı 30 maçta 10-21 galibiyet).
- Dokunmatikte ayrı metin: çeviri tablosunda `DOKUNMA`. Paylaşma düğmesi tıklanarak denendi.

## v0.6.1 (23.12.2026)
- Dokunmatik menü iki sütun ve büyük; duraklatma panelinde Devam ve Ana menü düğmeleri; dik tutunca uyarı oyunu durdurur, girmeyi engellemez. Android geri tuşu oyunu duraklatır, sayfadan çıkarmaz; duraklatınca dil ve ses düğmeleri skoru örtmez, menüde sürüm yazar.

## v0.7.0 (23.12.2026)
- Tahtada solgun tebeşir karalamaları. Menüdeki sürüm yazısına dokununca hazır varlıkların kaynakları açılır.

## v0.7.1 (23.12.2026)
- Öğretici bitince ekrana dokunmak tek oyunculu maçı başlatır; telefonda orada takılıp kalma düzeldi.

## v0.7.2 (23.12.2026)
- İzleme kipinden ekrana dokunarak menüye dönülür.

## Ara sahneler
- `sahne.js` ortak katman (değiştirilmez); kareler `oyun.js` içinde "ara sahneler" bölümünde, ayrı bir `T.Game` nesnesinde oynar, bitince `app` geri konur. Kameralar: `ustten` ve tahtayı yere yatıran `alcaktan`. Sahnede tuval pencereyi doldurur (`genis`), dik telefonda da.
- Giriş ilk başlatmada bir kez, menüde "Hikâye" ile yeniden. İlk yıkılan burç, turnuva finali, ilk galibiyet ve ilk yenilgi birer kez; kupa her seferinde. Birlikte, karşı karşıya, izle ve geliştirici parametrelerinde orta ve son sahne yok.
- Deneme kancası: `__sahne.giris()`, `.burc(takım)`, `.final(takımNo)`, `.son(kazanan, 'yikim'|'sure', kupa)`. "Görüldü" kaydı: `localStorage` `fo_sahne_tebesir_*`.

## v0.8.0 (23.12.2026)
- Kısa ara sahneler: boş sınıfta iki kale, yıkılan ilk burç, turnuva finali ve maçın iki sonu. Dokunuş ya da tuş hemen geçer; girişi menüdeki Hikâye düğmesi yeniden oynatır.

## v0.9.0 (23.12.2026)
- Gerçek kayıt sesler: yol çizerken tahtada tebeşir, kaleye vuran gülle ve yıkılan burçta tuğla, maç başında okul zili.

## Market
- Kurallar ve ekran `market.js` (yedi web oyununda aynı dosya, asıl testi `yaris/test/market.test.mjs`). Ürünler ve cüzdan oyunun kendi kodunda, `market` başlığı altında.
- Kademe: üründe `kd` (yoksa standart, `n` nadir, `a` altın, `e` efsane). Efsanenin fiyatı `[{}]`, koşulu `kosul()`.
- `save.tebesir`, `save.toplam` (seviye buradan), `save.yildiz`, `save.market`. Eski kayıt oynanan maçlara ve kupalara göre bir kez tebeşir ve yıldız alır.
- Donanım `T.Game` seçeneği `ek` ile gider; verilmezse kurallar eskisiyle aynıdır. Süre bitince kaleler oranla karşılaştırılır, harçlı kale vurulmadan kazanmaz.
- Cep ateşi `cepAtes`, zil `zilCal`; dokunmatikte Ateş ve Zil düğmeleri yalnız eldeyken görünür.
- Tahta rengi değişince `buildBg` zemini yeniden çizer. Yol rengi ve şapka yalnız 1. oyuncunundur.
- Gerçek tablette denenmedi, sesler kulakla dinlenmedi.

## v0.10.0 (23.12.2026)
- Oyun içi market: tebeşir ve yıldızla kalem kutusu, cep ateşi, teneffüs zili, nöbetçi öğrenci, yol tebeşirleri, tahtalar ve şapkalar; sınıf, stok ve kupa kilitleriyle. Karşı karşıya kipinde donanım kapalı.

## v0.11.0 (23.12.2026)
- Market ürünleri standart, nadir, altın ve efsane diye ayrıldı; her kademenin kendi rozeti ve çerçevesi var. Gökkuşağı tebeşir artık parayla değil, turnuva kupasıyla açılır.

## v0.12.0 (23.12.2026)
- Telefon ve tablet için yeni düzen: oyun bütün ekranı kaplar, dik tutunca tahta uzunlamasına döner; düğmeler büyüdü, devam edince üçten geri sayar. Yarıda bırakılan maçın tebeşiri kaydedilir. Müzik dosyası küçüldü, İngilizcede kalan yazılar çevrildi.

## v0.13.0 (23.12.2026)
- Ana menüde en üstte tek büyük Oyna düğmesi var, ilk açılışta bir dakikalık öğreticiyle başlar; menüde sağ ve sol ok da çalışır. İlk galibiyet en ucuz ürüne yetecek kadar tebeşir verir. Süre bitince kaybedene artık kalen yıkıldı yazmaz. Markette ürün alınca düğme yerinden oynamaz.

## v0.13.1 (23.12.2026)
- Yan tutulan telefonda maç sonundaki Menü düğmesi artık Skoru paylaş düğmesinin altında kalmaz, dik tutulan küçük telefonda başlık ayar düğmesine değmez.

## v0.14.0 (24.12.2026)
- Marketteki her ürünün artık resmi var. Kalem kutusunun, cebindekilerin, yol tebeşirlerinin, tahtaların ve şapkaların ne yaptığı okumadan anlaşılır; kilit, kademe ve stok resmin üstünde görünür.
- GitHub ve itch.io'da yayında (24.12.2026), Google Play'e yüklenmedi. Resimler `market/`; üreten: `D:\Claude Code\yayin\araclar\market-gorsel.mjs`. Ürün, fiyat ve kural aynı.

## v0.14.1 (25.12.2026)
- "Yol çiz" basılıyken Zil ya da Ateş kullanınca çizim artık yarıda kesilmez. Ses kapalıyken çalınmayan efektler bellekte birikmez. Bozulmuş bir kayıt menüyü dondurmaz.

## v0.14.2 (25.12.2026)
- İlk maç artık Kolay zorlukta başlar, eski oyuncunun seçtiği zorluk değişmez. Öğreticide sıradaki hedefin üstünde ok var ve her adım okunacak kadar ekranda durur. Nakavt olunca kaç saniye sonra döneceğin yazar.

## Sonraki güncelleme (liste, 24.12.2026)

23.12.2026 karakter testi ve telefon boyu denemesinden kalanlar. Hiçbiri oyunu bozmuyor; işe başlarken önce hâlâ geçerli mi bak.

- Telefon, yan: kırmızı kale ve önündeki savunmacı "Vur" ile "Yol çiz" düğmelerinin altında kalıyor.
- Vuruşta kimin vurduğu belli olsun; gülleye yaklaşınca vuruş yönü çizgisi.
- Sonuç tablosu: "çizilen yol (m)", kendi kalesine verilen hasar ve sıradaki ürüne kaç tebeşir kaldığı.
- Anlaşılmayan yazılar: nakavt, burç, 1P, bot, "gülle 3", Rövanş.
- Kaya ve gülle dolgusu takılı tahtanın rengine uysun; şapkalar büyüsün; kilitli kartlarda kırmızı yazı azalsın.

## İlk dakika düzeltmeleri (25.12.2026, taslak PR, yayınlanmadı)
- Yeni kayıt Kolay zorlukta başlar (`loadSave`); eski kayıtların zorluğu değişmez.
- Öğretici: kukla telefonda yazının altında kalmıyor, sıradaki hedefin üstünde ok var (`drawHedef`), adımlar en az 2 saniye duruyor.
- Nakavt olunca kaç saniye sonra doğacağın yazıyor (`nakavtYazi`, yalnız tek kişilik kiplerde). Öğreticiden gelen ilk maçta özel tebeşir ipucu da çıkıyor.
- Tarayıcıda dokunma benzetimiyle (844x390 ve 390x844) ve tuşla (1280x720, İngilizce) denendi; gerçek telefonda denenmedi. `tools/girdi.js` bekleme süreleri uyarlandı ama Windows aracı olduğu için burada çalıştırılmadı.

## Android paketi (24.12.2026)
- Paket adı `io.github.furkiozknn.tebesirkalesi`, v0.14.0, sürüm kodu 1. Kaynak bu deponun dışında, `D:\Claude Code\android` klasöründe; oyun dosyaları buradan kopyalanır. Kancalar: `Ortak.geri()`, `Ortak.oyunda`, `window.GIZLILIK`, `__durum()`, `__ses()`.
- v0.14.0 paketi (24.12.2026): 0.13.1 üstüne yalnız market resimleri. Paketin içi depodaki dosyalarla aynı; yalnız kaynaklar listesine paketteki iki kütüphanenin lisans satırı eklenir. İzin yok, imza anahtarı aynı; APK 2,0 MB, AAB 2,5 MB. Bilgisayarda 0.13.1 paketinden güncelleme denendi: alınan ürünler duruyor, bütün resimler geliyor. Tablette 0.13.1 üstüne kuruldu: açılıyor, kayıt duruyor, market resimleri geliyor; bu paketle tur oynanmadı.
- Google Play'e yüklenecekler tek klasörde: `D:\Claude Code\android\tebesir-kalesi\yukleme` (AAB, ikon, kapak, ekran görüntüleri, mağaza metni, form cevapları, gizlilik metni). `python -X utf8 yukleme.py tebesir-kalesi` klasörü yeniden kurar ve Google'ın koşullarına göre denetler. Hedef yaş 13 ve üstü; gizlilik metni de öyle der, aynı metin oyunun içinde var, biri değişirse öteki de değişmeli. Gizlilik sayfası yayında (24.12.2026): `furkiozknn.github.io/tebesir-kalesi/gizlilik.html`; aynı metin Android paketinin içinde de var, biri değişirse öteki de değişmeli.
- Tablet (Galaxy Tab A7, Android 12) denemesi v0.13.0 ile 38/38, v0.13.1 ile 38/38: temiz kurulum, uçak kipinde ilk açılış, geri tuşu, arka plan, zorla kapatma, güncelleme, döndürme, kenar kaydırması, çentik payı, büyük yazı, paylaşma, İngilizce. 20 dakikada 60 kare, 28 derece, bellek 92 MB, dışarı giden istek yok.
- Boyut (v0.13.1): APK 1,8 MB, AAB 2,3 MB. Web paketi 0,9 MB (`muzik` yeniden sıkıştırıldı).
- Elde denenemeyen: gelen arama, dar ve çentikli gerçek telefon, kulaklık çıkınca ses.
