# Kentang Key Bot

Bot Discord buat kelola key Kentang Admin langsung dari HP, tanpa buka web app.
Semua data tetap disimpan di GitHub Gist yang sama dengan admin panel — jadi bot ini
dan admin panel akan selalu sinkron.

## Command yang tersedia

- `/addkey hash:<sha256> tier:<free|vip> label:<opsional>` — tambah key baru
- `/listkeys tier:<all|free|vip> page:<opsional>` — lihat daftar key
- `/delkey hash:<sha256 atau awalannya>` — hapus key
- `/promote hash:<sha256 atau awalannya>` — ubah key jadi VIP
- `/demote hash:<sha256 atau awalannya>` — ubah key jadi FREE

Semua command hanya bisa dipakai oleh member yang punya role dengan ID sesuai
`ADMIN_ROLE_ID` di environment variable. Semua balasan bot bersifat **ephemeral**
(cuma kelihatan oleh yang menjalankan command), jadi hash key gak keliatan orang lain
di channel.

## Setup lokal (opsional, buat testing)

```bash
npm install
cp .env.example .env
# isi semua value di .env
npm run deploy-commands   # daftarkan slash command ke server Discord (sekali aja / tiap ada command baru)
npm start                 # jalankan bot
```

## Deploy ke Railway (rekomendasi, gratis buat mulai)

1. Buka **https://railway.app**, daftar/login pakai akun GitHub.
2. Push folder project ini ke repo GitHub baru (bisa **private repo**, gapapa).
   ```bash
   git init
   git add .
   git commit -m "init kentang key bot"
   git branch -M main
   git remote add origin <url-repo-github-kamu>
   git push -u origin main
   ```
3. Di Railway, klik **New Project** → **Deploy from GitHub repo** → pilih repo yang barusan di-push.
4. Railway otomatis detect Node.js dan install dependency.
5. Masuk ke tab **Variables** di project Railway, tambahkan satu-satu:
   - `DISCORD_TOKEN` — token bot dari Discord Developer Portal
   - `CLIENT_ID` — Application ID (lihat di Developer Portal → General Information)
   - `GUILD_ID` — ID server Discord kamu (klik kanan nama server → Copy Server ID)
   - `ADMIN_ROLE_ID` — ID role admin
   - `GIST_ID` — ID Gist yang dipakai admin panel
   - `GITHUB_TOKEN` — GitHub token yang sama dengan admin panel
   - `GIST_KEYS_FILENAME` — biasanya `kentang_keys.json`
   - `GIST_LABELS_FILENAME` — biasanya `labels.json`
   - `HMAC_SECRET` — sama dengan field HMAC secret di admin panel
6. Di tab **Settings**, set **Start Command** ke `npm start` (biasanya otomatis kedetect dari package.json).
7. Sebelum bot bisa dipakai, jalankan `deploy-commands.js` **sekali** biar slash command
   muncul di server. Caranya di Railway:
   - Buka tab **Deployments** → klik deployment terbaru → cari opsi terminal/shell
     (di Railway namanya biasanya lewat **Railway CLI**, lihat langkah di bawah), atau
   - Paling gampang: jalankan `npm run deploy-commands` dari **laptop/PC kamu** sekali
     aja (pakai file `.env` lokal yang isinya sama dengan Variables di Railway).
     Ini cukup dilakukan sekali kecuali kamu nambah command baru di masa depan.
8. Setelah deploy jalan dan command sudah didaftarkan, buka Discord, ketik `/` di server —
   command `addkey`, `listkeys`, `delkey`, `promote`, `demote` harusnya sudah muncul.

## Catatan keamanan

- **Jangan pernah share `DISCORD_TOKEN`, `GITHUB_TOKEN`, atau `HMAC_SECRET`** ke siapa pun
  atau paste di chat/log publik. Kalau kebocor, langsung reset/regenerate.
- Semua reply bot bersifat ephemeral supaya hash key gak nongol ke member lain di channel.
- Role `ADMIN_ROLE_ID` adalah satu-satunya gate akses — pastikan cuma orang yang kamu
  percaya yang dikasih role itu di server.
