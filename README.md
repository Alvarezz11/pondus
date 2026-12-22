<div align="center">

# Pondus

**English** · [Español](README.es.md)

**Your gym records, your training calendar and your progress. Self-hosted.**

![Pondus on mobile](docs/screenshots/en/banner.png)

![Node.js](https://img.shields.io/badge/Node.js-22-339933?logo=node.js&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![SQLite](https://img.shields.io/badge/SQLite-003B57?logo=sqlite&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-arm64%20%7C%20amd64-2496ED?logo=docker&logoColor=white)
![MIT License](https://img.shields.io/badge/license-MIT-c6ff3d)

</div>

Pondus replaces the classic gym notebook (`Bench press - 70 kg x 8`) with a web app you install on your phone. It keeps your **personal record** for every exercise, tracks the **days you train** and turns everything into **progress statistics**. It runs on a Raspberry Pi with a single `docker compose up`.

## Features

- **Records notebook:** exercises grouped by muscle group, each with its PR (`70 kg × 8`), equipment type (barbell, dumbbells, cable, machine…) and full history. New marks are appended, never overwritten.
- **PR detection:** beat your best set during a session and the new record is saved automatically and you get a notification. The first set of an exercise is the starting point, not a record.
- **Estimated 1RM** (Epley formula) to compare sets with different rep counts.
- **Calendar:** mark the days you go to the gym and which muscle groups you trained. Duration, notes and the full session (sets × kg × reps) are optional.
- **Statistics:** weekly streak, consistency heatmap, days per week with an optional goal, muscle group split and the exercises that have progressed the most.
- **Technique catalogue:** 139 exercises with their variants (barbell, dumbbells, cable, machine…), start and movement images, muscles worked, steps and common mistake. Each of your exercises can be linked to its entry.
- **Tiered achievements:** consistency, workouts, records, strength and best month, computed from your data.
- **Importer:** paste your notes as they are and Pondus recognises groups, exercises and records, with a preview.
- **Multi-user:** everyone has their own account and only sees their own data. A single administrator can open or close sign-ups.
- **Installable (PWA):** on a phone it installs from the browser and opens full screen, even offline. On desktop it has its own layout with a sidebar.
- **Bilingual:** English and Spanish, following the device language or chosen in Settings.
- **Customisable:** light, dark or automatic theme and 5 accent colours.
- **Export** of all your data as JSON.

<p align="center">
  <img src="docs/screenshots/en/desktop.png" alt="Desktop layout" width="860">
</p>

## Stack

| Layer | Technology |
|---|---|
| Frontend | React 19 + Vite, no UI libraries; hand-made SVG charts |
| Backend | Node.js 22 + Express 5 |
| Database | SQLite encrypted with SQLCipher (`better-sqlite3-multiple-ciphers`), a single file |
| Authentication | bcrypt passwords, token session in an `HttpOnly` cookie; optional Google Sign-In |
| Deployment | Multi-stage Docker (arm64/amd64) + Cloudflare Tunnel |

## Architecture

```
Phone / PC ──HTTPS──▶ Cloudflare ──tunnel──▶ cloudflared ──▶ pondus (web + API) ──▶ data/pondus.db
                                             └────────── Raspberry Pi · Docker ──────────┘
```

No router ports are opened: the `cloudflared` container makes an outbound connection to Cloudflare, which provides HTTPS and filters traffic.

## Installation

Requirements: Docker with Compose and a domain on Cloudflare.

1. **Create a tunnel** in Cloudflare: *Zero Trust → Networks → Tunnels → Create a tunnel (Cloudflared)*. Copy the token and add a public route (e.g. `pondus.yourdomain.com`) to the service `http://pondus:8080`.
2. **Configure and start:**
   ```bash
   git clone https://github.com/Alvarezz11/pondus.git
   cd pondus
   cp .env.example .env    # set CLOUDFLARE_TUNNEL_TOKEN and PUBLIC_URL
   sed -i "s/^DB_ENCRYPTION_KEY=.*/DB_ENCRYPTION_KEY=$(openssl rand -hex 32)/" .env
   chmod 600 .env
   docker compose up -d --build
   ```
3. Open your URL. **The first account to sign up becomes the administrator.**

All data lives in `./data/pondus.db`, **encrypted with AES-256 (SQLCipher)**. Copying that folder is a full backup, but it is only useful together with `DB_ENCRYPTION_KEY`: keep the key in a password manager, because without it the data cannot be recovered.

<details>
<summary><b>Automatic backups</b></summary>

`scripts/backup.sh` takes a hot backup without stopping the app and stores it **encrypted** in `~/pondus-backups/pondus-YYYY-MM-DD.db` with `600` permissions. Before keeping it, it checks that it opens with the key and is not in plain text, and then deletes backups older than 14 days. Run it once by hand and then schedule it with `crontab -e`:

```bash
./scripts/backup.sh
# crontab -e  →  every day at 4:15
15 4 * * * /path/to/pondus/scripts/backup.sh
```

When run from cron, the result of each backup is logged to `~/pondus-backups/backup.log`. Change the folder and the number of days with `PONDUS_BACKUP_DIR` and `PONDUS_BACKUP_DAYS`.

**Restore:** `docker compose down`, copy the chosen backup to `./data/pondus.db`, delete `./data/pondus.db-wal` and `./data/pondus.db-shm` if they exist, and `docker compose up -d`. It only opens with the same `DB_ENCRYPTION_KEY`. Backups on the same disk are lost with it, so also copy them to another disk or to the cloud.
</details>

<details>
<summary><b>Sign in with Google (optional)</b></summary>

1. In [Google Cloud Console](https://console.cloud.google.com), create an OAuth client of type *Web application*.
2. Under *Authorized JavaScript origins* add your public URL, and under *Authorized redirect URIs* add `https://YOUR_URL/api/auth/google/redirect`.
3. Add `GOOGLE_CLIENT_ID=...` to `.env` and run `docker compose up -d`.

An existing account can be linked from *Settings → Link with Google*.
</details>

## Security

- **Passwords:** bcrypt (cost 12), minimum 8 characters, constant-time comparison.
- **Sessions:** random 256-bit token in an `HttpOnly`/`SameSite` cookie. Only its SHA-256 hash is stored in the database. Changing the password signs out every other session.
- **Brute force:** per-IP rate limits and a 15-minute account lockout after 5 failed attempts.
- **CSRF, XSS and clickjacking:** mandatory custom header and `Origin` check, strict CSP and `frame-ancestors 'none'` (Helmet).
- **Data:** parameterised SQL queries, validation and limits on every input, per-user isolation.
- **Encrypted database:** SQLCipher (AES-256). Without the key the file is unreadable, and an older unencrypted database is encrypted automatically on start-up.
- **Container:** read-only filesystem, non-root process with no capabilities (`cap_drop: ALL`, `no-new-privileges`), database with `600` permissions and no network port.

## Development

```bash
cd server && npm install && npm run dev   # API on :8080
cd web && npm install && npm run dev      # frontend on :5173 (proxies /api → :8080)
```

```
├── server/src/
│   ├── index.js     REST API, security and logic (records, streaks, importer…)
│   └── db.js        SQLite schema, migrations, encryption and rules (PR, 1RM)
└── web/src/
    ├── App.jsx      Shell and router (sidebar on desktop, bottom bar on mobile)
    ├── pages/       Home, Exercises, Detail, Calendar, Statistics, Settings, Login
    ├── components/  Logging sheets, SVG charts, install screen…
    ├── i18n.js      Translations (English / Spanish)
    ├── theme.js     Themes and accent colours
    └── styles.css   Design system
```

## How it was built

Idea, product design and deployment are my own, with [Claude](https://claude.ai) as an AI assistant during development: frontend and backend code, UI iterations, security review and Docker/Cloudflare configuration.

## License

[MIT](LICENSE) © Iker Álvarez Caballero
