# Randevu Sistemi Kurulum Rehberi

## ✅ Eklenen Özellikler

### 1. **Randevu Yönetimi**
- ✅ Yeni randevu oluşturma
- ✅ Randevu düzenleme
- ✅ Randevu silme
- ✅ Randevu durumu takibi (Bekliyor, Onaylandı, Tamamlandı, İptal)
- ✅ Tarihe göre randevu listeleme
- ✅ Durum filtreleme

### 2. **Otomatik Hatırlatma Sistemi**
- ✅ Randevu saatinden önce otomatik bildirim
- ✅ Hatırlatma süresi seçimi (1, 2, 3, 6, 12, 24, 48 saat önce)
- ✅ Uygulama kapalı olsa bile bildirim gönderimi
- ✅ Android ve iOS desteği

### 3. **Müşteri Bilgileri**
- ✅ Müşteri adı
- ✅ Telefon numarası
- ✅ Araç plakası
- ✅ Yapılacak işlem
- ✅ Ek notlar

## 🔧 Firestore Index Kurulumu

Randevu sisteminin çalışması için Firestore'da bir **composite index** oluşturmanız gerekiyor.

### Adım 1: Firebase Console'a Gidin
1. [Firebase Console](https://console.firebase.google.com/) açın
2. Projenizi seçin
3. Sol menüden **Firestore Database** seçin
4. Üst menüden **Indexes** (İndeksler) sekmesine tıklayın

### Adım 2: Yeni Index Oluşturun
**Create Index** butonuna tıklayın ve şu bilgileri girin:

```
Collection ID: appointments
Fields to index:
  1. userId (Ascending)
  2. appointmentDate (Ascending)
  3. appointmentTime (Ascending)

Query scope: Collection
```

### Adım 3: Index'in Oluşmasını Bekleyin
- Index oluşturma işlemi 5-10 dakika sürebilir
- Status: "Building" → "Enabled" olduğunda hazır

### Alternatif: Otomatik Index Oluşturma
Uygulamayı çalıştırdığınızda Firebase Console'da bir hata mesajı göreceksiniz. Bu mesajda **otomatik index oluşturma linki** olacak. O linke tıklayarak da index'i oluşturabilirsiniz.

## 📱 Bildirim İzinleri (Android)

Android için bildirim izinleri zaten `AndroidManifest.xml` dosyasına eklenmiş durumda:

```xml
<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
<uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" />
<uses-permission android:name="android.permission.USE_EXACT_ALARM" />
```

## 🚀 Kullanım

### Yeni Randevu Oluşturma
1. Sol menüden **Randevular** sekmesine gidin
2. **Yeni Randevu** butonuna tıklayın
3. Formu doldurun:
   - Müşteri Adı
   - Telefon Numarası
   - Plaka
   - Randevu Tarihi
   - Randevu Saati
   - Yapılacak İşlem
   - Hatırlatma Süresi (kaç saat önce bildirim gönderilsin)
   - Notlar (opsiyonel)
4. **Oluştur** butonuna tıklayın

### Randevu Düzenleme
1. Randevu kartındaki **düzenle** (kalem) ikonuna tıklayın
2. Bilgileri güncelleyin
3. Randevu durumunu değiştirin (Bekliyor → Onaylandı → Tamamlandı)
4. **Güncelle** butonuna tıklayın

### Randevu Silme
1. Randevu kartındaki **sil** (çöp kutusu) ikonuna tıklayın
2. Onay verin
3. Randevu ve bildirimi silinir

### Filtreleme
Üst kısımdaki durum butonlarıyla randevuları filtreleyebilirsiniz:
- **Tümü**: Tüm randevular
- **Bekliyor**: Henüz onaylanmamış randevular
- **Onaylandı**: Onaylanmış randevular
- **Tamamlandı**: Tamamlanmış randevular
- **İptal**: İptal edilmiş randevular

## 🔔 Bildirim Sistemi Nasıl Çalışır?

1. **Randevu Oluşturulduğunda**:
   - Sistem randevu tarih ve saatini alır
   - Seçilen hatırlatma süresini (örn: 24 saat) çıkarır
   - O zamana bildirim zamanlar

2. **Örnek**:
   - Randevu: 5 Temmuz 2026, Saat 14:00
   - Hatırlatma: 24 saat önce
   - Bildirim Zamanı: 4 Temmuz 2026, Saat 14:00

3. **Bildirim İçeriği**:
   ```
   Başlık: Randevu Hatırlatması - Ahmet Yılmaz
   İçerik: 24 saat sonra randevunuz var: Yağ değişimi
   ```

4. **Uygulama Kapalı Olsa Bile**:
   - Android sistem bildirimleri kullanır
   - Uygulama açık olmasa bile bildirim gelir
   - Telefonun kapalı olması durumunda açıldığında bildirim gösterilir

## 📊 Veri Yapısı

### Appointment Tipi
```typescript
interface Appointment {
  id: string;
  userId: string;
  customerName: string;
  customerPhone: string;
  plate: string;
  appointmentDate: string; // ISO date: "2026-07-05"
  appointmentTime: string; // Format: "14:30"
  service: string;
  notes?: string;
  reminderHours: number; // 1, 2, 3, 6, 12, 24, 48
  reminderSent: boolean;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  createdAt: string;
  updatedAt?: string;
}
```

## 🎨 Özellikler

- ✅ Modern ve kullanıcı dostu arayüz
- ✅ Responsive tasarım (mobil uyumlu)
- ✅ Animasyonlu geçişler
- ✅ Durum renk kodlaması
- ✅ Tarihe göre gruplama
- ✅ Saat sırasına göre sıralama
- ✅ Gerçek zamanlı veri senkronizasyonu

## 🔐 Güvenlik

- ✅ Her kullanıcı sadece kendi randevularını görebilir
- ✅ Firebase Authentication ile korumalı
- ✅ Firestore Security Rules ile veri güvenliği

## 📝 Notlar

- Geçmiş tarihler için bildirim zamanlanamaz
- Bildirimler sadece native platformlarda (Android/iOS) çalışır
- Web versiyonunda bildirimler desteklenmez
- Her randevu için benzersiz bir bildirim ID'si oluşturulur

## 🐛 Sorun Giderme

### "Index not found" Hatası
- Firestore index'ini oluşturmayı unutmadınız mı?
- Index'in durumu "Enabled" mi?

### Bildirimler Gelmiyor
- Uygulama izinlerini kontrol edin
- Android ayarlarından bildirim izni verilmiş mi?
- Randevu zamanı geçmişte mi?

### Randevular Görünmüyor
- İnternet bağlantınızı kontrol edin
- Firebase Authentication'da oturum açık mı?
- Firestore Security Rules doğru mu?

## 🎉 Başarıyla Kuruldu!

Artık randevu sisteminiz hazır! Müşterileriniz için randevu oluşturabilir ve otomatik hatırlatmalar gönderebilirsiniz.
