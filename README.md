# X.Borg Companion (Mobile APK)

Aplikasi AI Companion + permainan ala Pou bersama karakter **X.Borg**.

## Ciri-ciri Utama
- **Bilik Interaktif X.Borg:** Sentuh/usap karakter X.Borg untuk reaksi animasi & partikel, bagi makan, tidur, cas Firaga, dan kumpul syiling.
- **Chat AI Percuma (BYO API Key):** Masukkan API key percuma (**Google Gemini**, **Groq**, atau **OpenRouter**) di tab **Tetapan** — disimpan dalam telefon sahaja.
- **3 Mini-Game Lawan X.Borg:**
  1. **Dam Ular (Snakes & Ladders)**
  2. **Carrom Meja** (fizik 2D, tarik & jentik striker)
  3. **Catur (Chess)** (peraturan penuh + AI X.Borg)

## Cara Hasilkan Fail `.apk`

### Cara 1: Tanpa Install Android Studio (GitHub Actions — Disyorkan)
1. Push folder projek ini ke repo GitHub anda.
2. Buka tab **Actions** → pilih **Build Android APK** → klik **Run workflow**.
3. Muat turun `xborg-companion-apk` (`app-debug.apk`) dan terus install pada telefon Android anda.

### Cara 2: Compile Lokal di PC (Jika ada Android Studio / JDK 17)
```powershell
npm install
npm run cap:sync
cd android
.\gradlew.bat assembleDebug
```
Fail APK akan keluar di: `android\app\build\outputs\apk\debug\app-debug.apk`.

## Cuba Terus di Browser / Telefon (Dev)
```powershell
npm run dev
```
