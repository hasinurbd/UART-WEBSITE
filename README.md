# UIU Aerial Robotics Team website

The public website, a dashboard for editing it, and a PostgreSQL database behind both.
Built with React, Tailwind CSS and Framer Motion. Hosted on Vercel, and ready for other hosts:
see [HOSTING.md](HOSTING.md).

## Put it online

1. In [Vercel](https://vercel.com/new), import this repository. Leave the build settings as they are.
2. In the project, open **Storage**, choose **Neon** (PostgreSQL), pick the region **Singapore**, and connect it to the project. This sets `DATABASE_URL`. The tables create themselves.
3. Open **Settings, Environment Variables** and add these two for Production, marked as sensitive:

   | Name | Value |
   | --- | --- |
   | `ADMIN_EMAIL` | the email address you sign in with |
   | `ADMIN_PASSWORD` | your password, at least 10 characters |

4. Open **Deployments** and redeploy the latest one.
5. Sign in at `/admin`.

Never write the password into a file in this repository, because the repository is public.

**Forgot the password?** Put a new value in `ADMIN_PASSWORD` and redeploy. That resets it.
Other team members get their own accounts under Settings in the dashboard.

Until the database is connected, the website shows the content that comes with the code.

## Edit the website

Everything is in the dashboard: texts, projects, articles, news, people, sponsors, pictures and
forms. Nothing changes on the website until you press **Publish**, and the last 40 versions can be
restored under History. A change can take a few seconds to reach every visitor.

| Picture | Best size |
| --- | --- |
| Projects, articles, news | 1800 px wide or more, landscape |
| People | 800 × 1000 px, portrait |
| Sponsor logos | PNG or WebP with a transparent background, light lettering |

Photos are made smaller in your browser before upload. Videos and PDFs can be up to 4 MB; put longer
videos on YouTube and paste the link.

## Work on the code

You need Node 24.

```bash
npm install
```

```bash
cp .env.example .env.local
```

```bash
npm run dev
```

The website and the dashboard both run at the address it prints. A small PostgreSQL runs inside Node
and keeps its data in `local-data/`, so there is no database to install.

| Command | What it does |
| --- | --- |
| `npm run dev` | Website, dashboard and database, updating as you edit |
| `npm run preview` | The finished website, with the database on your computer |
| `npm run build`, then `npm start` | The finished website, as on a host. It needs `DATABASE_URL` |
| `npm run backup` | Saves everything in the database in one file |
| `npm test` | Checks the backend and the server |
| `npm run lint` | Checks the code for mistakes |

### Where things are

| Folder | What is in it |
| --- | --- |
| `src/data/siteData.json` | The starting content, and the shape saved content must have |
| `src/data/siteContent.js` | Turns the content into what each section needs |
| `src/sections/`, `src/pages/` | The parts of the page, and the pages made from them |
| `src/components/`, `src/lib/` | Shared pieces |
| `src/admin/` | The dashboard. `schema.js` lists every field it can edit |
| `server/` | The backend. `db.js` has the SQL tables, `app.js` the addresses it answers |
| `api/index.js` | Connects the backend to Vercel |
| `server/start.js` | Runs the website on any other host |
| `public/media/` | Pictures and videos that come with the code |

To add a field, add it to `siteData.json`, list it in `schema.js`, and use it in a section.
Content saved earlier gets the new field by itself.
