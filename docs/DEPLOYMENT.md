# Deployment

Frontend (berkas statis) dan backend dipasang terpisah. `Dockerfile` disediakan tetapi **belum diuji**
karena Docker tidak tersedia di mesin pengembangan.

## Backend

```bash
docker build -t bantudata-api backend
docker run -p 8000:8000 \
  -e APP_ENV=production \
  -e FRONTEND_URL=https://domain-anda \
  -e DATABASE_URL=postgresql://... \
  -e FORWARDED_ALLOW_IPS=<IP reverse proxy> \
  bantudata-api
```

Container menjalankan `alembic upgrade head` lalu uvicorn. Tanpa Docker, jalankan dua perintah yang sama.

## Frontend

```bash
cd frontend
VITE_API_URL=https://api.domain-anda npm run build   # hasil di dist/
```

Layani `dist/` dengan penyedia statis apa pun. Arahkan semua path yang tidak dikenal ke `index.html`.
Jika API berada di domain yang sama (reverse proxy `/api` dan `/health`), `VITE_API_URL` tidak perlu diisi.

## Daftar periksa produksi

- [ ] HTTPS di frontend dan backend (tambahkan HSTS di reverse proxy).
- [ ] `FORWARDED_ALLOW_IPS` diisi, agar batas permintaan dihitung per pengguna, bukan per proxy.
- [ ] Satu proses backend. Batas permintaan disimpan di memori; untuk banyak instance pindahkan ke proxy atau Redis.
- [ ] Header `Content-Security-Policy` di hosting frontend, misalnya
      `default-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self' https://api.domain-anda`.
- [ ] Log akses diberi masa simpan (berisi alamat IP dan UUID kasus).
- [ ] Cadangan database mengikuti masa retensi yang dijanjikan.
- [ ] Nama pengelola, kontak, dan prosedur insiden ditambahkan ke halaman privasi, lalu ditinjau ahli hukum (UU PDP).
- [ ] Sumber dan prosedur di `app/sources.py` diverifikasi ulang.
