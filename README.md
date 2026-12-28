# WEB-CPNS

Simulasi tryout dan drilling SKD serta SKB CPNS. Dibuat dengan Next.js 16, TypeScript, Tailwind CSS 4, dan PostgreSQL.

## Menjalankan di komputer sendiri

Butuh Node.js 22.18 atau lebih baru.

```bash
npm install
cp .env.example .env.local   # isi ADMIN_EMAIL dan ADMIN_PASSWORD (minimal 8 karakter)
npm run db                   # PostgreSQL lokal, biarkan terbuka di terminal ini
```

Di terminal kedua:

```bash
npm run seed:contoh          # opsional, mengisi soal berlabel [CONTOH]
npm run dev
```

`npm run db` menjalankan PostgreSQL dari paket npm dan menyimpan datanya di `data/postgres`, jadi tidak perlu memasang apa pun. Kalau sudah punya PostgreSQL sendiri, cukup ganti `DATABASE_URL`. Tabel dibuat otomatis.

Akun admin pertama dibuat dari `.env.local` saat database pertama kali dibuka. Setelah itu, akun lain dibuat dari menu **Pengguna**.

| Perintah | Kegunaan |
| --- | --- |
| `npm test` | Tes rotasi soal dan penilaian |
| `npm run typecheck` | Pemeriksaan tipe |
| `npm run lint` | ESLint |

## Cara kerjanya

Satu codebase dipasang di dua tempat:

- **VPS** menjalankan aplikasi lengkap. Data ada di PostgreSQL (`DATABASE_URL`), gambar soal di folder `DATA_DIR`.
- **Vercel** menyajikan halaman dan meneruskan semua `/api/*` ke VPS lewat `BACKEND_URL`. Browser hanya berbicara dengan domain Vercel, jadi tidak perlu CORS.

```text
src/app/(peserta)     halaman peserta
src/app/(admin)       halaman admin
src/app/tryout        layar ujian
src/app/api           backend (hanya dijalankan di VPS)
src/lib/server        logika backend: akun, bank soal, rotasi, penilaian, Excel
```

### Aturan yang dipakai

- Lolos SKD berarti ketiga subtest **mencapai** passing grade (nilai sama dengan PG dihitung lolos).
- Rotasi soal dihitung per peserta dan per bank, dan dipakai bersama oleh tryout dan drilling. Kalau sisa soal kurang, sisanya dipakai dulu, lalu putaran baru dimulai.
- Waktu dihitung di server. Menutup halaman tidak menghentikan waktu.
- Durasi, jumlah soal, poin, passing grade, dan fitur tiap tier diubah di menu **Pengaturan**.

## Deploy backend ke VPS

Pasang PostgreSQL dan buat databasenya (Ubuntu/Debian):

```bash
sudo apt install postgresql
sudo -u postgres createuser --pwprompt cpns
sudo -u postgres createdb --owner=cpns cpns
```

Lalu pasang aplikasinya:

```bash
git clone <repo> /srv/web-cpns && cd /srv/web-cpns
npm ci
cat > .env.local <<'ENV'
ADMIN_EMAIL=...
ADMIN_PASSWORD=...
DATABASE_URL=postgresql://cpns:KATA_SANDI@localhost:5432/cpns
DATA_DIR=/srv/web-cpns-data
ENV
npm run build
npx pm2 start npm --name web-cpns -- start -- -p 3000 -H 127.0.0.1
npx pm2 save && npx pm2 startup
```

Jangan isi `BACKEND_URL` di VPS. Karakter khusus di kata sandi `DATABASE_URL` harus ditulis dalam bentuk URL-encoded, misalnya `@` menjadi `%40`. Port 5432 tidak perlu dibuka ke internet.

Contoh nginx, lalu pasang HTTPS dengan `certbot --nginx -d api.domainmu.com`:

```nginx
server {
    server_name api.domainmu.com;
    client_max_body_size 12m;

    location /api/ {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Cadangkan database setiap hari, misalnya lewat cron:

```bash
sudo -u postgres pg_dump -Fc cpns > /srv/backup/cpns-$(date +%F).dump
```

Folder `/srv/web-cpns-data/uploads` berisi gambar soal dan perlu ikut dicadangkan.

## Deploy frontend ke Vercel

1. Impor repo ini di Vercel.
2. Isi environment variable `BACKEND_URL=https://api.domainmu.com`.
3. Deploy. Kalau `BACKEND_URL` diubah, deploy ulang, karena nilainya dibaca saat build.
