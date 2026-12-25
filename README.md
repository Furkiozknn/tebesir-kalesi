# Tebeşir Kalesi

*English:* free browser game, [play it here](https://furkiozknn.github.io/tebesir-kalesi/). The menu has a Türkçe/English button.

Tahtaya yol çiz, gülleyi kaydır, kaleyi yık. Üstten görünümlü 2'ye 2 arena oyunu; bir maç 3 dakika sürer.
Tek kişi botlarla ya da iki kişi tek klavyede oynanır.

A top-down 2v2 arena game on a chalkboard: draw chalk roads that make everyone slide (friends, foes and the
cannonball) and knock down the enemy castle. Solo with bots or two players on one keyboard. Plain HTML5 Canvas
and JavaScript, no dependencies.

**Oyna / Play:** https://furkiozknn.github.io/tebesir-kalesi/ · [itch.io](https://furkiozknn.itch.io/tebesir-kalesi)

![Tebeşir Kalesi](yayin-gorsel/afis.png)

## Nasıl oynanır

- Ortada doğan gülleyi karşı kaleye vur: hızlı çarpan gülle burçları yıkar. Dört burcu yıkan kazanır; süre biterse sağlam kalan kale kazanır.
- **Yol tuşunu basılı tutunca arkanda tebeşir yol kalır.** Yolun üstündeki herkes kayar: sen, takım arkadaşın, rakip ve gülle. Çizdiğin yönde hızlı, ters yönde yavaş ama kaygan.
- Kaleye açtığın otoyolu rakip de kullanır. Tebeşir sınırlıdır, yol 14 saniyede silinir.
- **Özel tebeşirler:** orta çizgide sırayla çıkar, üstünden geçen alır ve sonraki çizimi değişir. **Duvar** gülleyi geri sektirir, **ateş** üstünden geçen gülleyi tutuşturur (daha çok hasar), **silgi** başkasının yolunu siler.
- Kahramanın 3 canı var; nakavt olan 3 saniye sonra kendi kalesinde doğar.

## Kontroller

| Eylem | 1. oyuncu | 2. oyuncu | Oyun kolu |
|---|---|---|---|
| Yürü | W A S D | Ok tuşları ya da I J K L | Sol çubuk |
| Vur | F ya da Boşluk | Enter ya da O | A / X |
| Yol çiz (basılı tut) | G ya da Sol Shift | Sağ Shift ya da U | RB / B |
| Duraklat | Esc | Esc | |

Tek oyunculu modda ok tuşları da 1. oyuncuyu yürütür.

**Telefon ve tablet:** oyun bütün ekranı kaplar; dik tutunca tahta uzunlamasına döner. Solda parmağını koyduğun yerde çubuk belirir, sağda Vur ve Yol çiz (basılı tut), eldeyse Ateş ve Zil düğmeleri durur. İki oyunculu modlar klavye ister, telefonda gizlidir.

## Modlar

- **Öğretici:** altı adımda yol çizme, kayma ve kale yıkma; ilk oyunda Oyna düğmesi bununla başlar, sonra menüden yeniden açılır
- **Tek oyuncu:** sen ve bir bot, iki bota karşı
- **Birlikte:** iki kişi aynı takımda
- **Karşı karşıya:** iki kişi karşı takımlarda, yanlarında birer bot
- **İzle:** botlar oynar
- Üç zorluk: Kolay, Normal, Zor
- Üç arena: Kayalık, Geçit, Dağınık (varsayılan "Karışık" her maçta birini seçer)

## Market

Menüdeki Market satırından, B tuşundan ya da maç sonundan açılır. Gerçek parayla satış yoktur.
Ürünler standart, nadir, altın ve efsane diye ayrılır; efsane parayla alınmaz, yalnız oyundaki bir başarıyla açılır.

- **Tebeşir**: kaleye verdiğin her hasar 1, her nakavt 2 tebeşir verir; galibiyet zorluğa göre 8, 14 ya da 20 ekler.
- **Yıldız**: kalenin dörtte üçü ayaktayken kazanmak 1, Zor rakibi yenmek 1, turnuvada tur atlamak 1, kupa 3 yıldız verir.
- **Sınıf**: kazanılan toplam tebeşirle yükselir; ürünler belli sınıflarda açılır.
- Kalem kutusu (Uzun tebeşir, Spor ayakkabı, Kale harcı), cebindekiler (Cep ateşi E, Teneffüs zili Q, Nöbetçi öğrenci; maç başına birer tane, stok sınırlı), yol tebeşirleri, tahtalar ve şapkalar.
- Gökkuşağı tebeşir turnuva kupası ister, Mezuniyet kepi sekizinci sınıfta açılır.
- Donanım yalnız botlara karşı çalışır; karşı karşıya kipinde herkes eşittir ve kazanç yoktur.

## Yerelde çalıştırma

```
python -m http.server 8767 --bind 127.0.0.1
```

Sonra tarayıcıda `http://127.0.0.1:8767/` adresini aç. Testler: `node tests/test.js`

## Yapı

- `mantik.js`: oyun kuralları ve botlar (girdiden ve çizimden bağımsız, tohumlu)
- `oyun.js`: çizim, ses, girdi, kayıt
- `tests/`, `tools/`: testler, oyuncu profilleri, ölçüm ve ekran görüntüsü araçları
- `DURUM.md`: durum

## Bilinen eksikler

Prototip. Çevrimiçi oyun yok. İki gerçek kişiyle, gerçek oyun koluyla denenmedi. Dar ve çentikli gerçek telefonda denenmedi.

## Sürüm

- `v0.14.2`: ilk maç artık Kolay zorlukta başlar, eski oyuncunun seçtiği zorluk değişmez. Öğreticide sıradaki hedefin üstünde ok var ve her adım okunacak kadar ekranda durur. Nakavt olunca kaç saniye sonra döneceğin yazar.
- `v0.14.1`: "Yol çiz" basılıyken Zil ya da Ateş kullanınca çizim artık yarıda kesilmez. Ses kapalıyken çalınmayan efektler bellekte birikmez. Bozulmuş bir kayıt menüyü dondurmaz.
- `v0.14.0`: marketteki her ürünün artık resmi var. Kalem kutusunun, cebindekilerin, yol tebeşirlerinin, tahtaların ve şapkaların ne yaptığı okumadan anlaşılır; kilit, kademe ve stok resmin üstünde görünür.
- `v0.13.1`: yan tutulan telefonda maç sonundaki Menü düğmesi artık Skoru paylaş düğmesinin altında kalmaz, dik tutulan küçük telefonda başlık ayar düğmesine değmez.
- `v0.13.0`: ana menüde en üstte tek büyük Oyna düğmesi var, ilk açılışta bir dakikalık öğreticiyle başlar; menüde sağ ve sol ok da çalışır. İlk galibiyet en ucuz ürüne yetecek kadar tebeşir verir. Süre bitince kaybedene artık kalen yıkıldı yazmaz. Markette ürün alınca düğme yerinden oynamaz.
- `v0.12.0`: telefon ve tablet için yeni düzen: oyun bütün ekranı kaplar, dik tutunca tahta uzunlamasına döner; düğmeler büyüdü, devam edince üçten geri sayar. Yarıda bırakılan maçın tebeşiri kaydedilir. Müzik dosyası küçüldü, İngilizcede kalan yazılar çevrildi.
- `v0.11.0`: market ürünleri standart, nadir, altın ve efsane diye ayrıldı; her kademenin kendi rozeti ve çerçevesi var. Gökkuşağı tebeşir artık parayla değil, turnuva kupasıyla açılır.
- `v0.10.0`: oyun içi market: tebeşir ve yıldızla kalem kutusu, cep ateşi, teneffüs zili, nöbetçi öğrenci, yol tebeşirleri, tahtalar ve şapkalar; sınıf, stok ve kupa kilitleriyle. Karşı karşıya kipinde donanım kapalı.
- `v0.9.0`: gerçek kayıt sesler: yol çizerken tahtada tebeşir, kaleye vuran gülle ve yıkılan burçta tuğla, maç başında okul zili.
- `v0.8.0`: kısa ara sahneler: boş sınıfta iki kale, yıkılan ilk burç, turnuva finali ve maçın iki sonu. Dokunuş ya da tuş hemen geçer; girişi menüdeki Hikâye düğmesi yeniden oynatır.
- `v0.7.2`: izleme kipinden ekrana dokunarak menüye dönülür.
- `v0.7.1`: öğretici bitince ekrana dokunmak tek oyunculu maçı başlatır; telefonda orada takılıp kalma düzeldi.
- `v0.7.0`: tahtada solgun tebeşir karalamaları. Menüdeki sürüm yazısına dokununca hazır varlıkların kaynakları açılır.
- `v0.6.1`: dokunmatik menü iki sütun ve büyük; duraklatma panelinde Devam ve Ana menü düğmeleri; dik tutunca uyarı oyunu durdurur, girmeyi engellemez. Android geri tuşu oyunu duraklatır, sayfadan çıkarmaz; duraklatınca dil ve ses düğmeleri skoru örtmez, menüde sürüm yazar.
- `v0.6.0`: Turnuva: sekiz takım, üç tur, kura tablosu; her rakip takımın kendi huyu var, kaybeden elenir. Ayrıca telefonda dokunmatik anlatım ve yerleşim, İngilizce arayüzde kalan Türkçeler, ses düzeyi dengesi.
- `v0.5.1`: itch.io tam ekran düğmesi sağ alttaki ses ve paylaş düğmelerini örtmüyor.
- `v0.5.0`: İngilizce arayüz (menüdeki düğme), genel ses seviyesi ve oyun sonunda skor paylaşma.
- `v0.4.0`: telefon ve tablette ekran tuşları (yön çubuğu, düğmeler, duraklatma).
- `v0.3.0`: özel tebeşirler (duvar, ateş, silgi), botlar da kullanır; müzik ve menüde müzik ayarı.
- `v0.2.0`: öğretici (6 adım), üç arena (Kayalık, Geçit, Dağınık; varsayılan Karışık), duraklatmadan dönüşte boşa vuruş düzeltildi.
- `v0.1.0`: ilk oynanabilir prototip.

## Lisans

Kod MIT. Bkz. [LICENSE](LICENSE).

Müzik: "Sketchbook 2024-01-24_02", Abstraction (Tallbeard Studios), [FREE Music Loop Bundle](https://tallbeard.itch.io/music-loop-bundle), CC0. Ayrıntı: `muzik/KAYNAK.txt`.

Tahtadaki karalamalar: Kenney, [Scribble Dungeons](https://kenney-assets.itch.io/scribble-dungeons), CC0. Ayrıntı: `doku/KAYNAK.txt`.

Tebeşir sesi: Tomproberts, [Chalkboard writing](https://commons.wikimedia.org/wiki/File:Chalkboard-writing.ogg); tuğla ve yıkım: ci, [400 Sounds Pack](https://ci.itch.io/400-sounds-pack); okul zili: Qvantor, [Alarm & Siren SFX](https://qvantor.itch.io/alarm-siren-sfx), hepsi CC0. Ayrıntı: `ses/KAYNAK.txt`.
