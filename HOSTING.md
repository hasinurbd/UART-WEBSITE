# Hosting the website anywhere

The website runs on Vercel, and on any host that has **Node.js 22.12 or newer** and can reach a
**PostgreSQL** database. Hosting that only takes PHP or plain files is not enough.

## The settings

Every host needs the same settings. Add them to the host's environment variables, or to a file named
`.env` next to `package.json`. Never put them on GitHub.

| Name | Value |
| --- | --- |
| `DATABASE_URL` | the address of the database: `postgresql://user:password@host:5432/name` |
| `ADMIN_EMAIL` | the email address you sign in with |
| `ADMIN_PASSWORD` | your password, at least 10 characters |
| `PORT` | only if the host asks for one. Without it the website uses 3000 |
| `CLIENT_IP_HEADER` | rarely needed, see [Problems](#problems) |

The connection to the database is encrypted. For a database on a private network without encryption,
add `?sslmode=disable` to the end of the address.

## Switching to another host

Content, pictures, messages and accounts are all in the database, not on the host. So the easiest
way to switch is to **keep the same database**:

1. Set up the new host with the same `DATABASE_URL`, `ADMIN_EMAIL` and `ADMIN_PASSWORD`.
2. Open the temporary address it gives you, sign in at `/admin`, and check the website.
3. Point the domain to the new host. Both hosts can run at the same time, so nothing goes down.
4. After a few days, turn the old host off.

### Changing the database too

You need a copy of this code on your computer, with `npm install` done.

1. Stop editing until you are finished. Put the **old** `DATABASE_URL` in `.env.local`, then run:

   ```bash
   npm run backup
   ```

   This saves one file in `backups/`.
2. Put the **new** `DATABASE_URL` in `.env.local`, then run this with the name of your file:

   ```bash
   npm run restore -- backups/uart-2027-01-01-10-00-00.gz
   ```

3. Give the new `DATABASE_URL` to the host and restart the website.

A backup can only go into an empty database, so it never overwrites anything. The file holds messages
and scrambled passwords: keep it private. Making one every month is a good habit on any host.

## Vercel

See the [README](README.md#put-it-online).

## Render or Railway

Create a **web service** from the GitHub repository. On Render, choose the language **Node**.

| Field | Value |
| --- | --- |
| Build command | `npm ci --include=dev && npm run build` |
| Start command | `npm start` |

Pick Singapore if it is offered, add the three settings, and add your domain in the service's
settings. Railway may choose the `Dockerfile` instead; that works too.

## cPanel with "Setup Node.js App"

1. On your computer, build the website:

   ```bash
   npm install
   ```

   ```bash
   npm run build
   ```

2. In cPanel's File Manager, make a folder **outside** `public_html`, for example `uart`. Upload these
   into it: `dist`, `server`, `src/data`, `package.json`, `package-lock.json` and `vercel.json`. Keep
   the folder names, and do not upload `node_modules`.
3. Open **Setup Node.js App** and create an application:

   | Field | Value |
   | --- | --- |
   | Node.js version | 24, or 22 |
   | Application mode | Production |
   | Application root | `uart` |
   | Application URL | your domain |
   | Application startup file | `server/start.js` |

4. Add the three settings under **Environment variables**. cPanel's own database is usually MySQL,
   which does not fit. If there is no PostgreSQL, use a free one from [Neon](https://neon.com).
5. Press **Run NPM Install**, then **Restart**.

To update the website later, build again, upload `dist` and `server` again, and press **Restart**.

## Your own server (VPS)

You need a server with [Docker](https://docs.docker.com/engine/install/), and a domain whose A record
points to it. Ports 80 and 443 must be open. The database and the https certificate are included.

1. Get the code:

   ```bash
   git clone https://github.com/hasinurbd/UART-WEBSITE.git
   ```

   ```bash
   cd UART-WEBSITE
   ```

2. Make a file named `.env` in that folder. Use only letters, numbers and dashes in the passwords:

   ```
   DOMAIN=example.org
   DB_PASSWORD=a-long-password-only-for-the-database
   ADMIN_EMAIL=you@example.org
   ADMIN_PASSWORD=your-own-password
   ```

3. Start it:

   ```bash
   docker compose up -d --build
   ```

To update it later:

```bash
git pull && docker compose up -d --build
```

To save a backup in `backups/`. Copy it to another computer, or it is lost if the server breaks:

```bash
docker compose exec -u root site npm run backup
```

To fill a new server from a backup, before you change anything on it:

```bash
docker compose exec -u root site npm run restore -- backups/uart-2027-01-01-10-00-00.gz
```

Do not change `DB_PASSWORD` after the first start: the database keeps the first one.

## Problems

| What you see | What to do |
| --- | --- |
| `/admin` lists steps instead of a sign-in form | A setting is missing. Add it and restart |
| "The website has not been built yet" | Run `npm run build` |
| "This request came from another website" | The web server in front must pass on the visitor's `Host`. In nginx: `proxy_set_header Host $host;` |
| "You have sent several messages already", but it was someone else | The website sees all visitors as one. Set `CLIENT_IP_HEADER` to the header in which your host puts the visitor's address: `X-Real-IP` on Railway. Ask your host for others |
