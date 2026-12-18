# Tebeşir Kalesi (çalışma adı: Kale Yıkma) — rekabet incelemesi

Tarih: 2026-12-18. Kaynak: salt okunur web araştırması (alt ajan). Steam yorumları her oyunda yalnız "en çok beğenilen" ilk 10 yorumdan okundu; oranlar kaba tahmindir.

## Referans
- Threads @fatgoblinsgame gönderisi açılamadı (giriş istiyor).
- Steam'de "Fat Goblins" var ([app 2450350](https://store.steampowered.com/app/2450350)), ama Threads'teki oyunla aynı olduğu doğrulanmadı. Sayfada yol çizme mekaniği geçmiyor.
  - 16'ya 16 kale kuşatma, Erken Erişim, $14.99, %92 olumlu (176 yorum).
  - Yerel çok oyunculu yok.

## Rakipler
| Oyun | Tür / fiyat | Puan (adet) | Döngü | Maç | Yerel çok oyunculu | Kaynak |
|---|---|---|---|---|---|---|
| Doodle & Destroy | itch, tarayıcı, ücretsiz | 3,4/5 (5) | kule kur, rakip binalarını yık | — | 2 kişi tek klavye | https://spierek.itch.io/doodle-destroy |
| Major Miners | itch, tarayıcı, ücretsiz | — | asimetrik saldırı/kule savunma | — | 1–2 kişi tek klavye | https://mark-keeble.itch.io/major-miners |
| Tile Battle | Steam, $7.99 | skor yok (8) | yön karolarıyla birimleri düşman üssüne yönlendir | — | 2–4 kişi, her birine kol | https://store.steampowered.com/app/682180 |
| League of Foes | Steam, $1.99 | skor yok (5) | yerel MOBA, hat it, kule yık | 5–10 dk | 1v1, 2v2, botlu | https://store.steampowered.com/app/3575670 |
| Line War | Steam, $12.49 | %80 (1.078) | çizgi çizerek birim yönlendiren RTS | — | yok (çevrimiçi) | https://store.steampowered.com/app/1309610 |
| CastleStorm | Steam, $9.99 | %89 (1.263) | birlik gönder, fizikli yıkım | — | 1v1 bölünmüş ekran, co-op | https://store.steampowered.com/app/241410 |
| KnightOut | Steam, $14.99 | %69 (13) | kale kur, topla yık, kralı devir | kısa raund | 1–4 kişi, kol önerilir | https://store.steampowered.com/app/700360 |
| Tacticell Arena | Steam, $2.99 | skor yok (5) | üstten 3'lü takım, bayrak | kısa | 2 kişi, yalnız kol | https://store.steampowered.com/app/4364660 |

Dost ve düşmanı birlikte taşıyan çizilmiş yol kuralına sahip bir oyun bulunamadı. En yakın akrabalar Line War (çizgiyle komut) ve Tile Battle (yön karosu).

## Yorumlar (örneklem küçük)
- **Line War (10 yorum):**
  - Övülen: mikro yönetimsiz RTS (3–4 yorum).
  - Şikâyet: tek kişilik mod ve yapay zekâ yok (~7), öğretici yok (2).
  - Alıntı: "nice game but still waiting for an AI to play against".
- **CastleStorm (10 yorum):**
  - Övülen: fizikli yıkım (3–4), mizah ve görsel (2–3).
  - Şikâyet: tekrarlayan görevler (3), çok oyunculu modda oyuncu kalmamış (3).
  - Alıntı: "Multiplayer seems quite dead even during sales...".
- **KnightOut (10 yorum):**
  - Övülen: kanepede 2'ye 2 (5–6), kolay öğrenilmesi (3).
  - Şikâyet: içerik azlığı ve hatalar (3); co-op'ta dost ateşi (1).
  - Alıntı: "The game has friendly fire in co-op. Which makes the experience a joke."

## Çıkan dersler
1. Botlara karşı tek kişilik mod ve kısa bir öğretici şart. Line War'ın en büyük şikâyeti bu.
2. Dost da yoldan etkileniyor: bu kural okunur ve oyuncunun kontrolünde olmalı. KnightOut'taki dost ateşi şikâyeti uyarı niteliğinde.
3. Kurma ile yıkma arasındaki emek dengesi korunmalı. KnightOut'ta kale 2 dakikada kuruluyor, 10 saniyede yıkılıyor.
4. Çevrimiçi moda güvenme. Yerel oyun ve botlar oyunu ayakta tutar (CastleStorm'da çok oyunculu modda oyuncu kalmamış).
5. Okunurluk: iki takım için zıt renk (sıcak ve soğuk), yol için üçüncü parlak bir renk, büyük ve sade kaleler. Uzaktan bulanık kamera şikâyeti var (KnightOut).

## Ad
- "Kale Yıkma" adıyla ticari oyun bulunamadı. Unity Play'de kullanıcı yapımı bir "kale yıkma oyunu" sayfası var.
- Castle Crashers adı karışabilir.
- Son ad **Tebeşir Kalesi**. "Tebeşir Kalesi" ve "Chalk Castle" aramalarında aynı adlı oyun çıkmadı. Yakın adlar: Chalk Wizard (itch, game jam), Castle Grayscale (Steam, çıkmadı).

## Tasarım kararları (derslerden)

| Ders | Karar |
|---|---|
| Line War: botsuz oyun ölü | Tek kişilik mod tam: bot takım arkadaşı ve 2 rakip bot, 3 zorluk. İzle modu da var. |
| KnightOut: dost ateşi şikâyeti | Dosta vuruş yok. Dosta etki yalnız yolun kaydırması; bu kural ekranda ve ilk maç ipucunda yazıyor. |
| KnightOut: 2 dk kur, 10 sn yık | Kurma yok. Yol 1–2 saniyede çizilir, 14 saniye kalır; emek ve sonuç kısa döngüde. |
| CastleStorm: çevrimiçi boş | Çevrimiçi yok. Tek klavyede 2 kişi (birlikte ya da karşı karşıya), oyun kolu desteği. |
| KnightOut: uzak kamera bulanık | Sabit tek ekran 1280×720. Büyük, sade kaleler; takımlar mavi ve mercan (renk körlüğünde ayrılan çift). Yol sarı. |
| Okunurluk | Yolda çizim yönü oklarla gösteriliyor. Yolun kenarında çizen takımın rengi var. Tebeşir yayı her kahramanın altında. |

## Yol kuralının ölçümü (bot maçları, `tools/olcum.js`)

| Durum (60 maç, normal botlar) | Mavi–Kırmızı |
|---|---|
| İki takım yol kullanıyor | 31–29 |
| Yalnız mavi yol kullanıyor | 33–27 |
| Yalnız kırmızı yol kullanıyor | 20–40 |
| Yol kapalı | 27–33 |

- İlk sürümde yol iki yönde eşit itiyordu. Yol çizen takım **kaybediyordu** (3–17): otoyolu rakip kullanıyordu.
- Ayar: yol iki yönde de kaygan, ama itme çizim yönünde tam, tersinde %35. Gülle ters yönde normal hızda yavaşlıyor.
- Bot yolu güllenin kale tarafından başlatıyor.
- Sonuç: yolu iyi kullanan takım yaklaşık %55–65 kazanıyor; rakip yine aynı yolu kullanabiliyor.
- Yol açıkken kaleye verilen hasar yaklaşık 1,7 kat: maç daha hareketli.

## 4b / 6b. Görsel yön

- **Tek cümle:** okul tahtasında tebeşirle oynanan bir kuşatma. Koyu yeşil tahta, titreyen el çizgisi (saniyede 10 kare), taralı dolgu, silgi izleri, ahşap çerçeve.
- **Diğer oyunlardan farkı:** Işık Kafesi koyu mor neon, Dizgi krem riso, Issız Ada kâğıt kesiği. Tebeşir tahtası listede kullanılmamıştı.
- **Palet:** tek yer `oyun.js` içindeki `PAL`.

| Ad | Hex | Kullanım | Tahtaya (`#22332f`) kontrast |
|---|---|---|---|
| tahta / koyu / açık | `#22332f` / `#16211e` / `#2d433c` | zemin geçişi | — |
| tebeşir | `#eeeadf` | çizgi, metin | 11.04 |
| soluk | `#a9b9b1` | ikincil metin | 6.48 |
| mavi takım | `#8fd3ff` | takım | 8.17 |
| kırmızı takım | `#ff9f8a` | takım | 6.68 |
| **yol (vurgu)** | `#f3dc6b` | yol, seçili menü, önemli yazı | 9.64 |
| gülle | `#d6cfbf` | gülle | 8.55 |
| kaya | `#7f9389` | kaya taraması (grafik) | 4.07 |

- Tahtanın açık merkezinde (`#2d433c`) en düşük metin kontrastı 5.18 (soluk).
- Koyu takım tonları yalnız dolgu; kontrastı tebeşir dış çizgisi taşıyor.
- **Ağır son işlem yok.** Zemin açılışta bir kez önceden çiziliyor (gren, silgi izleri); oyun sırasında yalnız çizgiler çiziliyor.

## Rapor (2026-12-18)
- Rakip araştırması: 8 oyun (2'si tarayıcıda ücretsiz, 6'sı Steam). Yorum analizi 3 ticari oyunda, örneklem küçük.
- Ortaya çıkan oyun: **Tebeşir Kalesi** v0.1. Ayrıntılar `DURUM.md`, değerlendirme `DEGERLENDIRME.md`.
- **Üstün olabileceğimiz alan:**
  - Ücretsiz ve tarayıcıda anında açılıyor.
  - Tek klavyede 2 kişi oynanıyor, botlarla tek kişilik oyun tam.
  - Dost ve düşmanı birlikte kaydıran yol, bakılan rakiplerde yok.
- Gerçek girdiyle insan testi yapılmadı (Chrome uzantısı bağlı değildi). Tuşlar DevTools olaylarıyla, denge botlarla sınandı.
