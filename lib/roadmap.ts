// The roadmap: /roadmap shows all of it, the landing page the latest release and what comes next.
// When a release ships, add it at the top of `releases` and update `latest`. `code` in backticks
// shows as code.

export type Plan = { title: string; note: string };
export type Release = { version: string; date: string; items: string[] };

export const next: Plan[] = [
  { title: 'macOS 15 up to the latest macOS', note: 'On Intel, tested as far as GitHub’s macOS runners allow.' },
  { title: 'A shorter install command', note: 'On Devid’s own domain.' },
];

export const later: Plan[] = [
  { title: 'More of Linux', note: 'Debian, Fedora and other distributions, and arm64.' },
  { title: 'Developer tools', note: 'A dump viewer.' },
];

/** The newest release, as the landing page sums it up. */
export const latest: Plan & { version: string } = {
  version: '0.29',
  title: 'Valkey, and what is in it',
  note: 'A server that works like Redis for Laravel’s cache, queue and sessions, and a page in the desktop app that shows what it holds, in plain words.',
};

/** Newest first. The first `RECENT` show; the rest fold under "Show earlier releases". */
export const releases: Release[] = [
  {
    version: '0.29',
    date: 'January 2027',
    items: [
      'Valkey 9.1, which works like Redis, on macOS, Linux and Windows, with `devid db start valkey`: for Laravel’s cache, queue and sessions, with about 3 MB of memory while it is empty',
      'What is in it, in the desktop app: each site’s cache, waiting jobs and sessions with the time they have left, values as tables, a search, and a Delete that says what happens',
      '`devid new laravel --valkey` for a new project, and `devid db env valkey` for the `.env` lines of one you have, with a prefix that keeps your sites apart',
      'A site whose folder is away for a while, such as on a disk you unplugged, keeps its on-demand setting',
    ],
  },
  {
    version: '0.28',
    date: '30 December 2026',
    items: [
      'Node.js 22, 24 and 26, Bun, pnpm and Yarn from Devid, on macOS, Linux and Windows. Your own, from nvm, fnm, Volta or Homebrew, is found and stays the default until you change it',
      'A Node.js version per site, from the site’s setting or its `.nvmrc`, `.node-version` or `package.json`, and a Node.js page in the desktop app and the TUI',
      '`devid new ghost`, on SQLite or MySQL 8.4, and `--pm` for the Node.js templates: npm, pnpm, Yarn or Bun',
      'Every dialog in the desktop app closes with an X, `Esc` or a click outside, and asks first if you changed something',
    ],
  },
  {
    version: '0.27',
    date: '27 December 2026',
    items: [
      'MariaDB 11.8 and 12.3 on macOS, Linux and Windows, with `devid db start mariadb`: next to MySQL, with a port, data and accounts of its own, and about half its memory at rest',
      'A MariaDB tab on the desktop app’s Databases page, `mariadb` and `mariadb-dump` in the terminal, and the same tools for coding agents in `devid mcp`',
      '`devid new --db mariadb` for Laravel, Symfony and WordPress, which could only use MySQL before',
    ],
  },
  {
    version: '0.26',
    date: '26 December 2026',
    items: [
      'The desktop app on Linux: Ubuntu 24.04 and 26.04, Arch Linux and the distributions built on it, with `devid setup --gui`',
      'A window from the application menu, with your desktop’s own folder dialog, notifications, file manager and terminal; closing it leaves your sites and databases running',
      'The Databases page shows its icons in color, on every system',
    ],
  },
  {
    version: '0.25',
    date: '24 December 2026',
    items: [
      'Windows 11 (x64), without WSL: the CLI, the TUI and the desktop app, with PHP 8.3 to 8.6, nginx or Caddy, MySQL, PostgreSQL, MongoDB and Mail',
      '`.test` through a Windows DNS rule, and Devid’s CA trusted by Edge, Chrome and Firefox, after one administrator prompt at setup',
      'On an administrator’s account, Devid runs from boot and stops its databases cleanly before Windows shuts down',
      'Each release goes through install, setup, a site over HTTPS, a self-update and uninstall on Windows, and a Microsoft Defender scan, before it ships',
    ],
  },
  {
    version: '0.24',
    date: '1 December 2026',
    items: [
      'An MCP server, `devid mcp`, that coding agents start themselves: the site of the folder they work in, PHP and its extensions, logs, the `.env` lines of Devid’s databases, and the mail your app sent',
      'Read-only unless added with `--allow-changes`, which also lets the agent serve a folder, turn Xdebug on, start dev servers and databases, and create projects',
      '`devid mcp add claude|codex` and the desktop app’s AI Agents page add it in one step, with the JSON for Cursor, VS Code and Claude Desktop',
    ],
  },
  {
    version: '0.23',
    date: '29 November 2026',
    items: [
      'Subdomains: every site also answers at `https://<sub>.<name>.test`, one level deep, with a certificate that covers them, on nginx, Caddy and Apache, proxy sites included',
      'Accounts that may make databases, one per tenant: MySQL by the account’s name as a prefix, PostgreSQL by `CREATEDB`',
      'WordPress Multisite with `devid new wordpress --multisite subdomain|subdir`; in the CLI, the TUI and the desktop app',
    ],
  },
  {
    version: '0.22',
    date: '27 November 2026',
    items: [
      '`devid new`: Laravel with its starter kits, WordPress, Symfony, CodeIgniter 4, PHP and static sites, made with each framework’s own tool and served at `https://<name>.test` right away',
      'Node.js projects with Vite (React, Vue, Svelte), Next.js, Nuxt, SvelteKit, Astro or Express, whose first visit starts their dev server',
      'The project’s MySQL or PostgreSQL account in the same step, WordPress installed with its admin login, and `wp` (WP-CLI) in the terminal; in the CLI, the TUI and the desktop app',
    ],
  },
  {
    version: '0.21',
    date: '26 November 2026',
    items: [
      'Databases: MySQL 8.4 and 9.7, PostgreSQL 15 to 19 and MongoDB 7.0 to 9.0, each off until `devid db start`, on 127.0.0.1 next to DBngin or Homebrew',
      'An account with its own database and password in one step, a new password in one more, and the `.env` lines to copy, in the CLI, the TUI and the desktop app',
      'The desktop app’s Databases page, with Open in Terminal for `mysql`, `psql` or `mongosh` in the terminal app you pick; uninstall keeps the data',
    ],
  },
  {
    version: '0.20.1',
    date: '25 November 2026',
    items: [
      'PHP 8.6 next to 8.3, 8.4 and 8.5, with `php8.6` in the terminal; 8.5 stays the default for new installs',
      'Xdebug 3.6.0alpha1 for 8.6, the only Xdebug that supports it so far, and pcov',
      'The catalog for 8.6 so far: imagick, ldap and mongodb',
    ],
  },
  {
    version: '0.20',
    date: '24 November 2026',
    items: [
      'Arch Linux and the distributions built on it (x86_64), tested by hand on Arch with KDE Plasma and on CachyOS with fish',
      'Where systemd-resolved is off, setup turns it on for `.test` and `devid uninstall` turns it off again; fish gets its own `PATH` file, on Linux and macOS',
      'Each release goes through setup, a site over HTTPS and uninstall on Arch too before it ships',
    ],
  },
  {
    version: '0.19',
    date: '24 November 2026',
    items: [
      'Linux: Devid on Ubuntu 24.04 and 26.04 (x86_64), with the CLI and the TUI',
      '`.test` through systemd-resolved, ports 80 and 443 through nftables, and Devid’s CA trusted by the system, Chrome and Firefox',
      'Each release goes through setup, a site over HTTPS and uninstall on Ubuntu before it ships',
    ],
  },
  {
    version: '0.18',
    date: '22 November 2026',
    items: [
      'Laravel and Vite: Vite started from Devid serves HTTPS with the site’s certificate, so Safari loads it, hot reload included',
      'When `APP_URL` names another address, `devid cmd`, the TUI and the desktop app say what to set',
    ],
  },
  {
    version: '0.17',
    date: '22 November 2026',
    items: [
      'Dev servers on demand: a site’s first visit starts its dev server, and Devid stops it when the site has been idle',
      'In the desktop app, the TUI and `devid cmd on-demand`; the menu bar counts sleeping sites',
      'Apache keeps hot-reload WebSockets open and no longer stalls after a config change',
    ],
  },
  {
    version: '0.16',
    date: '20 November 2026',
    items: [
      'Terminal commands: `php8.4`, `nginx -t`, `mailpit` and the rest from any shell, editor or script',
      'Add to PATH in the desktop app’s Settings, or `devid path on`',
      'Share with a cloudflared in `~/.local/bin`, without Homebrew',
    ],
  },
  {
    version: '0.15',
    date: '17 November 2026',
    items: ['Mail: an inbox for the mail your apps send, in the desktop app', 'A notification for new mail, with the sender and the subject'],
  },
  {
    version: '0.14',
    date: '16 November 2026',
    items: [
      'Apple silicon: Devid, PHP, the extensions and the web servers built for arm64',
      'Each release smoke-tested with the real PHP and nginx on both kinds of Mac',
      'Ports 80 and 443 checked live; `devid helper install` repairs them',
    ],
  },
  {
    version: '0.13',
    date: '14 November 2026',
    items: ['Logs by source, with levels and search', 'The Sites table and a quick menu in the desktop app', 'Update progress for Devid, PHP and the web servers'],
  },
  {
    version: '0.12',
    date: '9–12 November 2026',
    items: [
      'Share a site through a Cloudflare quick tunnel',
      'The desktop app updates Devid in the background',
      'A proxy site gets a free dev server port, passed to its commands as `PORT`',
    ],
  },
  {
    version: '0.10–0.11',
    date: '8 November 2026',
    items: ['Dev servers and other commands per site, started and stopped from Devid', 'A site’s details in the desktop app'],
  },
  {
    version: '0.8–0.9',
    date: '8 November 2026',
    items: ['App types detected per folder: Laravel, WordPress, Vite, Next.js, Node.js and more', 'A local port per site, for your own tunnel'],
  },
  {
    version: '0.5–0.7',
    date: '5–6 November 2026',
    items: ['Devid.app: a menu-bar icon and its window', 'Login settings and automatic update checks'],
  },
  {
    version: '0.3–0.4',
    date: '4–5 November 2026',
    items: ['PHP extensions from Devid’s catalog, prebuilt, several at once'],
  },
  {
    version: '0.1–0.2',
    date: '2–3 November 2026',
    items: ['*.test sites: park, link and a PHP version per site, over local HTTPS', 'PHP 8.3, 8.4 and 8.5; nginx, Caddy or Apache', 'The CLI and the TUI'],
  },
];

export const RECENT = 4;
