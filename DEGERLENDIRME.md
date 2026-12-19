# Tebeşir Kalesi — değerlendirme (2026-12-18)

Rakipler ve kaynaklar `REKABET.md` dosyasında: Line War, CastleStorm, KnightOut, League of Foes, Tile Battle, Doodle & Destroy, Major Miners.

## 10 ölçüt

| Ölçüt | Durum |
|---|---|
| Özgün kural (dost ve düşmanı kaydıran çizilmiş yol) | Önde: bakılan rakiplerde yok. Line War'da çizgi yalnız komut. |
| Okunurluk (tek ekran, büyük kale, renk çiftleri) | KnightOut'un önünde (onun uzak kamerası şikâyet alıyor) |
| Tek kişilik (botlar, 3 zorluk) | Line War'ın önünde (orada bot yok); CastleStorm'un gerisinde (seferi var) |
| Yerel çok oyunculu (tek klavyede 2 kişi, kol) | Eşit (KnightOut, League of Foes, CastleStorm'da da var) |
| İçerik (1 arena, 1 gülle türü, kalıcı ilerleme yok) | Geride |
| Vuruş hissi (duraksama, sarsıntı, toz, moloz) | Eşit (yargı; insanla denenmedi) |
| Ses (kodla, müzik yok) | Geride |
| Maç uzunluğu (medyan 2:52, en çok 4:00) | Uygun: League of Foes 5–10 dk; bizde tek ekranda kısa tur |
| Erişim (ücretsiz, tarayıcı, kurulumsuz) | Önde: ticari rakiplerin hepsi $2–15 ve indirme gerektiriyor |
| Zayıf donanım | Ölçülecek (tarayıcıda FPS) |

## Profiller (`tools/profiller.js`, 20 maç)

1. oyuncunun yerine davranışı ayarlı bir bot oynadı; takım arkadaşı normal bot. Değerler kazanılan maç sayısı.

| Profil | Kolay (önce → sonra) | Normal | Zor |
|---|---|---|---|
| acemi | 3 → 7 | 0 → 0 | 0 → 0 |
| ortalama | 20 → 20 | 13 → 9 | 1 → 1 |
| usta | 20 → 20 | 17 → 17 | 8 → 6 |
| yolcu (her fırsatta yol) | 19 → 20 | 13 → 12 | 4 → 3 |
| yolsuz (hiç yol) | 20 → 20 | 10 → 9 | 1 → 3 |
| savunmacı | 20 → 20 | 11 → 9 | 2 → 1 |
| dikkatsiz | 15 → 14 | 3 → 1 | 0 → 0 |
| sabırsız (kaleye koşar) | 20 → 20 | **20 → 7** | **18 → 1** |

## Sorunlar ve yapılanlar

1. **Yol çizen kaybediyordu** (bot maçında 3–17).
   - Neden: yol iki yönde eşit itiyordu; bot da yolu güllenin önünden değil rastgele yerden çiziyordu.
   - Yapılan: ters yönde itme %35, gülle ters yönde normal yavaşlıyor; bot yolu güllenin kale tarafından başlatıyor.
   - Sonuç: yol kullanan takım %55–65 kazanıyor.
2. **Kaleye koşma açığı:** sabırsız profil Zor'a karşı 18/20 kazanıyordu, maç 40 saniyede bitiyordu.
   - Yapılan: kaleye yakın vuruşa kahraman başına 1 sn bekleme; savunma botu kaleye dayanan düşmanı önce karşılıyor.
   - Sonuç: Normal'e karşı 7/20, Zor'a karşı 1/20.
3. **Kolay fazla zordu** (acemi 3/20).
   - Yapılan: Kolay botların tepkisi 0.42 → 0.55 sn, nişan hatası artırıldı, yürüyüş %15 yavaş.
   - Sonuç: 7/20.
   - Acemi profili insandan kötümser (0.9 sn tepki, yol yok); gerçek acemi bunu insanla test etmeden bilinemez.
4. **Tebeşir bitince tuş basılıyken yeni yol başlıyordu.** Artık tuşu bırakmak gerekiyor; test var.
5. **Görsel:** yol kenarındaki takım rengi bantı yolu bastırıyordu, ince noktalı çizgiye çevrildi. "KIRMIZI" yazısı can çubuğuna biniyordu, düzeltildi.

## Tempo (`tools/tempo.js`, normal botlar, 20 maç, medyan)

| Olay | Zaman |
|---|---|
| ilk gülle vuruşu | 2.3 sn |
| ilk yol | 4.8 sn |
| ilk nakavt | 5.4 sn |
| ilk kale hasarı | 17.8 sn |
| ilk burç yıkımı | 80 sn |

- Kale hasarı olmadan geçen en uzun süre: medyan 43 sn, en kötü 115 sn.
- Dakikada 7.3 kale vuruşu.
- Gerilim ve nefes sırası, gülle doğuşuyla (her kırılmadan 3.5 sn sonra) oluşuyor.

## Çözülmemiş
- İçerik: 0.2'de 3 arena ve öğretici geldi. Hâlâ tek gülle; kalıcı ilerleme yok.
- Müzik yok.
- Bot yolu yalnız gülle hattı için çiziyor. Savunma yolu 0.2'de denendi ve ölçüldü: tekmeden kötü, geri alındı (DURUM.md).

## Yapılmayan testler
- İnsan oyuncuyla his testi ve iki kişinin tek klavyede gerçek denemesi (Chrome uzantısı bu oturumda bağlı değildi).
- Gerçek oyun kolu.
- Ses kalitesinin kulakla dinlenmesi.
