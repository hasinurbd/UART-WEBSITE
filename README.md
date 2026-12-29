# UIU Aerial Robotics Team website

The UART website and its dashboard. React, Tailwind CSS and Framer Motion for the pages; plain PHP for the backend, with no database to set up.

## Put it online

Any web hosting with **PHP 8.1 or newer** works, including the usual cPanel hosting and university servers. PHP needs the `gd`, `fileinfo` and `mbstring` extensions, which most hosts have on.

1. Build the site. This makes a folder called `dist`.

   ```bash
   npm install
   ```

   ```bash
   npm run build
   ```

2. Upload everything **inside** `dist` to your web folder (often `public_html`). Include the hidden `.htaccess` files.
3. Open `https://your-site/admin`. It asks for a setup code.
4. In the hosting file manager, open `data/setup-code.php` and copy the code from its second line.
5. Create your account. The code stops working after that.

The site has to sit at the top of its domain or subdomain, not in a subfolder.

**Vercel, Netlify and GitHub Pages do not run PHP.** The pages work there with the built-in content, but the dashboard and forms do not.

### Updating later

Upload the new `dist` over the old one. Never delete these two folders on the server:

- `data/`: everything written in the dashboard, accounts, messages, version history
- `uploads/`: uploaded pictures and files

Copy both somewhere safe now and then. That is the whole backup.

Content published in the dashboard always wins over the content in the code.

### If the server is not Apache

`.htaccess` only works on Apache and LiteSpeed. On nginx, use:

```nginx
location ^~ /data/ { deny all; }
location ~ /\. { deny all; }
location ~* ^/uploads/.*\.(php|phtml|phar|html|svg|js)$ { deny all; }
location = /api/page.php { include fastcgi_params; fastcgi_param SCRIPT_FILENAME $document_root/api/page.php; fastcgi_pass unix:/run/php/php-fpm.sock; }
location ^~ /api/ { include fastcgi_params; fastcgi_param SCRIPT_FILENAME $document_root/api/index.php; fastcgi_pass unix:/run/php/php-fpm.sock; }
location = / { rewrite ^ /api/page.php last; }
location / { try_files $uri /api/page.php; }
client_max_body_size 68m;
```

This nginx block has not been tested. The Apache rules have.

## The dashboard

`/admin` edits everything on the site: projects, articles, news, team, advisors, gallery, home page, recruitment, sponsors, contact details and legal pages.

- **Publish** puts your changes online. Until then only you see them. Ctrl+S does the same.
- **History** keeps the last 40 versions, and any of them can be restored.
- **Inbox** collects the contact, join and sponsor forms, and downloads as a spreadsheet. No email is sent, so check it regularly.
- **Pictures & files** takes photos straight from a phone. They are made smaller and lose hidden data such as location.
- **Overview** counts page views without cookies and without storing who visited.
- **Settings** has the Google Maps key, your password, and accounts for other members.

**Forgot the password?** Another member with an account can remove yours and add it again. If nobody can get in, delete `data/users.php` on the server and set up again. Nothing else is lost.

**Articles** use simple Markdown: `## Heading`, `**bold**`, `*italic*`, `- list`, `[text](https://…)`, `![caption](/uploads/picture.webp)`. A YouTube link on a line of its own becomes a player.

**Videos** take a YouTube link or an MP4. A project without one shows a “Coming soon” placeholder.

## Work on the code

Needs Node 22+ and PHP 8.1+.

```bash
npm run dev
```

In a second terminal, for the backend:

```bash
npm run server
```

Its data goes to `local-data/`, which git ignores. The setup code is in `local-data/setup-code.php`. `npm start` builds and serves the finished site on <http://localhost:8787>, `npm test` runs the backend tests, `npm run lint` checks the code.

| Where | What |
| --- | --- |
| `src/data/siteData.json` | Content the site ships with, until something is published in the dashboard |
| `src/data/siteContent.js` | Maps content to sections; menus, search and page links |
| `src/pages/`, `src/sections/` | Pages, and the sections they are made of |
| `src/admin/schema.js` | Every field the dashboard can edit |
| `src/index.css` | Fonts and colors: `@theme` is the white theme, `[data-theme='dark']` the navy one |
| `public/api/` | The backend |
| `brand/uart-logo.svg` | The original logo. Its lettering is white, so it needs a dark background |

To add a field: put it in `siteData.json`, show it in a section, and list it in `schema.js`. Saved content gets the new field by itself.

## Picture sizes

| Picture | Shape | Size |
| --- | --- | --- |
| Home page opening, footer | wide | 1920 × 1080 |
| Project main picture | wide, subject near the center | 1800 × 1200 |
| Article and news covers | any, 3 : 2 fits best | 1300 px wide |
| Team | nearly square, white background | 760 × 800 |
| Advisors | 4 : 5 | 1000 × 1250 |
| Sponsor logos | transparent, light lettering | 500 px wide |
