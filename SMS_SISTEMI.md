# 📱 SMS Gönderme Sistemi - Kendi Telefonunuzdan

## ✅ Kurulum Tamamlandı!

Artık randevu sisteminiz **kendi telefonunuzun SMS hakkını kullanarak** müşterilerinize SMS gönderebilir!

## 🎯 Özellikler

### 1. **Otomatik SMS Gönderimi**
- ✅ Randevu oluşturulduğunda onay SMS'i
- ✅ Randevu onaylandığında bilgilendirme SMS'i
- ✅ Randevu iptal edildiğinde bilgilendirme SMS'i
- ✅ Randevu hatırlatma SMS'i (manuel)

### 2. **Manuel SMS Gönderimi**
- ✅ Her randevu kartında SMS gönder butonu
- ✅ Tek tıkla hatırlatma SMS'i gönder
- ✅ Anında gönderim

### 3. **Maliyet**
- ✅ **Telefonunuzun kendi SMS hakkından kullanır**
- ✅ Operatörünüzün SMS ücretleri geçerlidir
- ✅ Genelde SMS başına 0.10-0.50 TL arası
- ✅ Paket SMS'leriniz varsa onlardan düşer

## 📋 SMS Şablonları

### Randevu Onay SMS'i
```
Sayın [Müşteri Adı],

Randevunuz başarıyla oluşturulmuştur.

Tarih: [Tarih]
Saat: [Saat]
İşlem: [Yapılacak İşlem]

Randevunuzdan önce size hatırlatma mesajı göndereceğiz.

Messem Motor
```

### Randevu Hatırlatma SMS'i
```
Sayın [Müşteri Adı],

[Tarih] tarihinde saat [Saat]'da randevunuz bulunmaktadır.

İşlem: [Yapılacak İşlem]

Randevunuza [X] saat kaldı. Lütfen zamanında gelmek için hazırlıklarınızı yapınız.

Messem Motor
```

### Randevu İptal SMS'i
```
Sayın [Müşteri Adı],

[Tarih] tarihli saat [Saat]'daki randevunuz iptal edilmiştir.

Yeni randevu oluşturmak için bizimle iletişime geçebilirsiniz.

Messem Motor
```

## 🚀 Kullanım

### Yeni Randevu Oluşturma
1. **Randevular** sekmesine gidin
2. **Yeni Randevu** butonuna tıklayın
3. Müşteri bilgilerini girin
4. **SMS Bildirimleri** bölümünde:
   - ✅ **Randevu onay SMS'i gönder** - Hemen SMS gönderir
   - ✅ **Hatırlatma bildirimi gönder** - Telefona bildirim zamanlar
5. **Oluştur** butonuna tıklayın

### Manuel SMS Gönderme
1. Randevu listesinde istediğiniz randevuyu bulun
2. Randevu kartındaki **telefon** (📱) ikonuna tıklayın
3. SMS anında gönderilir
4. Başarı/hata mesajı görürsünüz

### Randevu Durumu Değiştirme
1. Randevuyu **düzenle** (✏️) butonuna tıklayın
2. Durumu değiştirin (Bekliyor → Onaylandı)
3. **SMS gönder** seçeneğini işaretleyin
4. **Güncelle** butonuna tıklayın
5. Durum değişikliği SMS'i gönderilir

## 📱 Android İzinleri

Uygulama ilk SMS göndermeye çalıştığında Android otomatik olarak izin isteyecek:

```
"Messem Motor" uygulamasının SMS göndermesine izin veriyor musunuz?
[İzin Ver] [Reddet]
```

**İzin Ver** butonuna tıklayın.

## ⚙️ Teknik Detaylar

### SMS Formatı
- Telefon numaraları otomatik olarak Türkiye formatına çevrilir
- `0555 123 45 67` → `+905551234567`
- Boşluk, tire, parantez otomatik temizlenir

### SMS Gönderme Süreci
1. Kullanıcı SMS gönder butonuna tıklar
2. Uygulama telefon numarasını formatlar
3. Android SMS Manager API'si kullanılır
4. SMS telefonun kendi hattından gönderilir
5. Operatör SMS'i müşteriye iletir

### Güvenlik
- ✅ SMS izni kullanıcı tarafından verilmelidir
- ✅ Her SMS gönderimi loglanır
- ✅ Hatalı numaralar otomatik engellenir

## 🔧 Sorun Giderme

### SMS Gönderilmiyor
**Kontrol Listesi:**
1. ✅ Android izni verildi mi?
   - Ayarlar → Uygulamalar → Messem Motor → İzinler → SMS
2. ✅ Telefon numarası doğru mu?
   - 10 haneli olmalı (0555 123 45 67)
3. ✅ Telefonunuzda SMS hakkı var mı?
   - Operatörünüzü arayıp kontrol edin
4. ✅ İnternet bağlantısı var mı?
   - SMS göndermek için internet gerekmez ama uygulama için gerekir

### "İzin Reddedildi" Hatası
1. Android Ayarlar'a gidin
2. Uygulamalar → Messem Motor
3. İzinler → SMS
4. **İzin Ver** seçeneğini seçin

### SMS Geç Gidiyor
- Normal! SMS'ler operatör ağı üzerinden gider
- Genelde 1-5 saniye içinde ulaşır
- Yoğun saatlerde 1-2 dakika sürebilir

### SMS Ücreti Yüksek
**Çözümler:**
1. Operatörünüzden SMS paketi alın
2. Aylık sınırsız SMS paketleri var
3. Veya sadece önemli randevular için SMS gönderin

## 💡 İpuçları

### Maliyet Optimizasyonu
- ✅ Sadece onaylanan randevular için SMS gönderin
- ✅ Hatırlatma SMS'ini manuel gönderin (gerektiğinde)
- ✅ İptal edilen randevular için SMS göndermeyin

### Profesyonel Kullanım
- ✅ SMS şablonlarını özelleştirin
- ✅ İşletme adınızı ekleyin
- ✅ İletişim bilgilerinizi ekleyin

### Müşteri Memnuniyeti
- ✅ Randevu 24 saat öncesinde hatırlatma gönderin
- ✅ Onay SMS'i hemen gönderin
- ✅ İptal durumunda mutlaka bilgilendirin

## 📊 SMS vs Bildirim Karşılaştırması

| Özellik | SMS | Telefon Bildirimi |
|---------|-----|-------------------|
| **Ücret** | Ücretli (SMS başına) | Ücretsiz |
| **Ulaşım** | %100 (telefon açıksa) | Uygulama yüklüyse |
| **Zamanlama** | Anında | Zamanlanabilir |
| **İnternet** | Gerekmez | Gerekmez |
| **Uygulama** | Gerekmez | Gerekli |

## 🎉 Sonuç

Artık müşterilerinize profesyonel SMS bildirimleri gönderebilirsiniz! 

- ✅ Kendi telefonunuzdan
- ✅ Anında
- ✅ Otomatik
- ✅ Profesyonel şablonlarla

**Not:** SMS'ler telefonunuzun kendi hattından gönderilir, operatör ücretleri geçerlidir.

## 📞 Destek

Sorun yaşarsanız:
1. `RANDEVU_SISTEMI.md` dosyasını okuyun
2. Android izinlerini kontrol edin
3. Telefon numarası formatını kontrol edin
