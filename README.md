# Deploy shia_family

A live quiz with a server, a database and web pages for hosts, players and the big screen.

**GitHub stores this app but cannot run it.** GitHub Pages only serves fixed files, and this app needs its own server and a PostgreSQL database for accounts, questions and live games. You run it on a small server; GitHub delivers the files to that server.

| Repository | Content |
|---|---|
| `shia_family` (private) | Source code |
| `shia_family_web` (public) | Built app, ready to run |

## What you need

- A Linux server with a public address, such as a small VPS. 2 GB of memory is a comfortable start.
- [Docker Engine with Compose](https://docs.docker.com/engine/install/) and Git on that server.
- A domain name with a DNS `A` record that points to the server's address.
- Ports 80 and 443 open in the firewall. Keep 3000 and 5432 closed.

## Install

1. Get the built app:

   ```bash
   git clone https://github.com/NiNejah/shia_family_web.git
   cd shia_family_web
   cp .env.example .env
   ```

2. Create a database password, and copy it:

   ```bash
   openssl rand -hex 24
   ```

3. Open `.env` (for example with `nano .env`) and set:

   ```bash
   POSTGRES_PASSWORD=the-password-from-step-2
   OWNER_EMAIL=you@example.com
   DOMAIN=quiz.example.com
   PUBLIC_URL=https://quiz.example.com
   ```

   Leave the other values as they are. Never put `.env` on GitHub. Do not change the password after the first start, because the database keeps the first one.

4. Start the app. Caddy gets the HTTPS certificate by itself:

   ```bash
   docker compose --profile https up -d --build
   ```

5. Open `https://quiz.example.com/api/health`. It should answer.

6. Get the owner's link, open it and choose a password. It works once, for 72 hours:

   ```bash
   docker compose logs app | grep setup
   ```

   If it has expired, `docker compose restart app` prints a new one.

## Update

On the development computer, in the source project:

```bash
npm run release
cd dist/release
git add -A
git commit -m "Update the app"
git push
```

If `dist/release` has no `.git` folder, for example on a new computer, run this once before `npm run release`:

```bash
git clone https://github.com/NiNejah/shia_family_web.git dist/release
```

Then on the server, when no game is being played, make a backup and run:

```bash
git pull
docker compose --profile https up -d --build
```

The database updates itself when the app starts.

## Back up

Run this on the server, and keep a copy somewhere else:

```bash
docker compose exec -T db pg_dump -U quiz -Fc quiz > quiz.dump
docker compose cp app:/data/media ./media-backup
```

## Move your existing questions to the server

1. On the old computer, run the two backup commands above. On Windows use Git Bash, because PowerShell damages the file.
2. Copy `quiz.dump` and `media-backup` into `shia_family_web` on the server.
3. On the server, after step 3 of the installation:

   ```bash
   docker compose up -d --wait db
   docker compose exec -T db pg_restore -U quiz -d quiz --clean --if-exists < quiz.dump
   docker compose --profile https up -d --build
   docker compose cp ./media-backup/. app:/data/media
   ```

Accounts and passwords move too, so you sign in as before.

## Problems

| Problem | What to do |
|---|---|
| The app does not start | `docker compose logs app` names the missing or wrong setting |
| No certificate | Check that the domain points to the server and that ports 80 and 443 are open, then read `docker compose logs https` |
| `PUBLIC_URL must start with https://` | A public address needs HTTPS. Use your domain, not the server's IP address |
| Phones cannot join | `PUBLIC_URL` must be exactly the address that people open |

- Run only one copy of the app: live games are kept in its memory. After a restart, running games return paused.
- `docker compose down` stops the app and keeps your data. **`docker compose down -v` deletes everything.**
- The volumes are named `quiz-platform_…`, the project's first name. Do not rename or delete them.
