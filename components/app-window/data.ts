// The example data the window shows: four sites, three emails, the log files, the databases and New project's
// templates. Each feature was checked against Devid 0.23's README and guide; pids, dates and versions of other
// tools are examples.

export const DEFAULT_PHP = '8.5';

export type SiteKey = 'app' | 'blog' | 'client' | 'shop';
export type Mode = 'php' | 'static' | 'proxy';

export interface Command {
  name: string;
  run: string;
  pid: number;
  idle?: number;
}

export interface Site {
  name: SiteKey;
  host: string;
  type: string;
  path: string;
  mode: Mode;
  php?: string;
  root?: string;
  upstream?: number;
  linked?: boolean;
  /** A command started by the site's first visit (dev). */
  od?: boolean;
  cmds: Command[];
}

export const SITES: Record<SiteKey, Site> = {
  app: { name: 'app', host: 'app.test', type: 'Vite', path: '~/Projects/app', mode: 'proxy', upstream: 5173, od: true, cmds: [{ name: 'dev', run: 'npm run dev', pid: 5120, idle: 2 }] },
  blog: { name: 'blog', host: 'blog.test', type: 'WordPress', path: '~/Projects/blog', mode: 'php', php: '8.5', root: '.', cmds: [] },
  client: { name: 'client', host: 'client.test', type: 'Laravel', path: '~/Work/client', linked: true, mode: 'php', php: '8.5', root: 'public', cmds: [] },
  shop: { name: 'shop', host: 'shop.test', type: 'Laravel', path: '~/Projects/shop', mode: 'php', php: '8.4', root: 'public', cmds: [{ name: 'queue', run: 'php artisan queue:work', pid: 4812 }] },
};
export const SITE_ORDER: SiteKey[] = ['app', 'blog', 'client', 'shop'];

export type FeatureKey = 'sites' | 'subdomains' | 'newproject' | 'ondemand' | 'php' | 'node' | 'server' | 'mail' | 'db' | 'share' | 'logs' | 'updates';

export interface Feature {
  key: FeatureKey;
  name: string;
  line: string;
  /** The CLI command for it, or a note where there is nothing to run. */
  cli?: string;
  note?: string;
}

export const FEATURES: Feature[] = [
  { key: 'sites', name: 'Sites', line: 'Every folder at https://name.test', cli: 'devid park ~/Projects' },
  { key: 'subdomains', name: 'Subdomains', line: 'acme.shop.test reaches shop.test', note: 'Nothing to turn on' },
  { key: 'newproject', name: 'New project', line: 'Laravel, WordPress, Ghost, Node.js and more', cli: 'devid new laravel shop' },
  { key: 'ondemand', name: 'Dev servers', line: 'Started by a visit, stopped when idle', cli: 'devid cmd on-demand dev' },
  { key: 'php', name: 'PHP', line: '8.3 to 8.6, extensions from a catalog', cli: 'devid php install 8.6' },
  { key: 'node', name: 'Node.js', line: 'Your own, or 22, 24 and 26 from Devid', cli: 'devid node install' },
  { key: 'server', name: 'Web server', line: 'nginx, Caddy or Apache', cli: 'devid server use caddy' },
  { key: 'mail', name: 'Mail', line: 'An inbox for the mail your apps send', cli: 'devid mail on' },
  { key: 'db', name: 'Databases', line: 'MySQL, MariaDB, PostgreSQL, MongoDB and Valkey', cli: 'devid db user add mysql shop' },
  { key: 'share', name: 'Share', line: 'A public link, or a local port', cli: 'devid share' },
  { key: 'logs', name: 'Logs', line: 'Every log, with search and Follow', cli: 'devid logs' },
  { key: 'updates', name: 'Updates', line: 'Newer builds of Devid, PHP and the servers', cli: 'devid update' },
];

export interface Mail {
  id: number;
  kind: 'laravel' | 'plain';
  from: string;
  fromFull: string;
  to: string;
  time: string;
  sec: string;
  when: string;
  size: string;
  subject: string;
  mid: string;
  text: string;
  hello?: string;
  p1?: string;
  cta?: string;
  p2?: string;
  p3?: string;
  att?: { name: string; size: string };
}

export const MAILS: Mail[] = [
  {
    id: 1, kind: 'laravel', from: 'Shop', fromFull: 'Shop <hello@shop.test>', to: 'ana@example.com', time: '09:41', sec: '07', when: 'Today at 09:41', size: '6.2 KB',
    subject: 'Reset Password Notification', hello: 'Hello!', p1: 'You are receiving this email because we received a password reset request for your account.', cta: 'Reset Password',
    p2: 'This password reset link will expire in 60 minutes.', p3: 'If you did not request a password reset, no further action is required.', mid: '<5c0e2b7f9a41d3e8@shop.test>',
    text: 'Shop: https://shop.test\n\n# Hello!\n\nYou are receiving this email because we received a password reset request for your account.\n\nReset Password: https://shop.test/reset-password/8f1c2a…\n\nThis password reset link will expire in 60 minutes.\n\nIf you did not request a password reset, no further action is required.\n\nRegards,\nShop\n\n© 2026 Shop. All rights reserved.',
  },
  {
    id: 2, kind: 'laravel', from: 'Shop', fromFull: 'Shop <hello@shop.test>', to: 'ana@example.com', time: '09:38', sec: '12', when: 'Today at 09:38', size: '54 KB',
    subject: 'Your invoice #1042', hello: 'Hi Ana,', p1: 'Thanks for your order. Your invoice #1042 is attached.', cta: 'View order', mid: '<91d4f0a2c7e85b36@shop.test>',
    att: { name: 'invoice-1042.pdf', size: '48 KB' },
    text: 'Shop: https://shop.test\n\n# Hi Ana,\n\nThanks for your order. Your invoice #1042 is attached.\n\nView order: https://shop.test/orders/1042\n\nRegards,\nShop\n\n© 2026 Shop. All rights reserved.',
  },
  {
    id: 3, kind: 'plain', from: 'WordPress', fromFull: 'WordPress <wordpress@blog.test>', to: 'admin@blog.test', time: '09:12', sec: '30', when: 'Today at 09:12', size: '3.1 KB',
    subject: '[Blog] Please moderate: "Hello world!"', mid: '<b3a8e1d64f0c2971@blog.test>',
    text: 'A new comment on the post "Hello world!" is waiting for your approval\nhttps://blog.test/hello-world/\n\nAuthor: Ana (IP address: 127.0.0.1, localhost)\nEmail: ana@example.com\nComment:\nThanks, this helped.\n\nApprove it: https://blog.test/wp-admin/comment.php?action=approve&c=2\nTrash it: https://blog.test/wp-admin/comment.php?action=trash&c=2\nSpam it: https://blog.test/wp-admin/comment.php?action=spam&c=2',
  },
];

export interface LogSource {
  name: string;
  label: string;
  group?: string;
  site?: SiteKey;
  /** The site command that writes it, or the site's share tunnel. */
  cmd?: string;
  share?: boolean;
  lines: string[];
}

export const LOGS: LogSource[] = [
  { name: 'daemon.log', label: 'Daemon', group: 'Devid', lines: ['devid: started shop · queue again after the restart', 'devid: started app · dev again after the restart'] },
  {
    name: 'nginx-error.log', label: 'nginx · errors', group: 'Web server', lines: [
      '2026/11/30 09:12:44 [warn] 815#0: *41 an upstream response is buffered to a temporary file while reading upstream, client: 127.0.0.1, server: blog.test, request: "GET /wp-admin/ HTTP/2.0"',
      '2026/11/30 09:20:03 [error] 815#0: *57 FastCGI sent in stderr: "PHP message: PHP Warning:  Undefined variable $total in /Users/ana/Projects/shop/app/Http/Controllers/CartController.php on line 42" while reading response header from upstream, client: 127.0.0.1, server: shop.test, request: "GET /cart HTTP/2.0"',
    ],
  },
  { name: 'php85-fpm.log', label: 'PHP 8.5 · php-fpm', group: 'PHP', lines: ['[30-Nov-2026 08:02:11] NOTICE: fpm is running, pid 1208', '[30-Nov-2026 08:02:11] NOTICE: ready to handle connections'] },
  { name: 'php84-fpm.log', label: 'PHP 8.4 · php-fpm', group: 'PHP', lines: ['[30-Nov-2026 08:02:11] NOTICE: fpm is running, pid 1206', '[30-Nov-2026 08:02:11] NOTICE: ready to handle connections'] },
  { name: 'php83-fpm.log', label: 'PHP 8.3 · php-fpm', group: 'PHP', lines: ['[30-Nov-2026 08:02:11] NOTICE: fpm is running, pid 1204', '[30-Nov-2026 08:02:11] NOTICE: ready to handle connections'] },
  {
    name: 'mailpit.log', label: 'Mailpit', group: 'Mail', lines: [
      'INFO[2026/11/30 08:02:12] [smtpd] starting on 127.0.0.1:2525 (no encryption)',
      'INFO[2026/11/30 09:12:30] [smtpd] received (127.0.0.1:51734) from:wordpress@blog.test subject:"[Blog] Please moderate: \\"Hello world!\\""',
      'INFO[2026/11/30 09:38:12] [smtpd] received (127.0.0.1:51902) from:hello@shop.test subject:"Your invoice #1042"',
      'INFO[2026/11/30 09:41:07] [smtpd] received (127.0.0.1:51955) from:hello@shop.test subject:"Reset Password Notification"',
    ],
  },
  { name: 'app-app-dev.log', label: 'dev', site: 'app', cmd: 'dev', lines: ['> app@0.0.0 dev', '> vite', '', '  VITE v7.2.4  ready in 287 ms', '', '  ➜  Local:   http://localhost:5173/', '  ➜  Network: use --host to expose', '9:41:07 AM [vite] (client) hmr update /src/App.tsx'] },
  {
    name: 'share-client.log', label: 'share', site: 'client', share: true, lines: [
      '2026-11-30T09:30:01Z INF Requesting new quick Tunnel on trycloudflare.com...',
      '2026-11-30T09:30:03Z INF |  Your quick Tunnel has been created! Visit it at (it may take some time to be reachable):  |',
      '2026-11-30T09:30:03Z INF |  https://lonely-harbor-spice-tiger.trycloudflare.com                                       |',
      '2026-11-30T09:30:04Z INF Registered tunnel connection connIndex=0 location=sin08 protocol=quic',
    ],
  },
  {
    name: 'app-shop-queue.log', label: 'queue', site: 'shop', cmd: 'queue', lines: [
      '   INFO  Processing jobs from the [default] queue.', '',
      '  2026-11-30 09:38:12 App\\Jobs\\SendInvoice ................................ RUNNING',
      '  2026-11-30 09:38:13 App\\Jobs\\SendInvoice .......................... 812.40ms DONE',
      '  2026-11-30 09:39:40 App\\Jobs\\SyncStock .................................. RUNNING',
      '  2026-11-30 09:39:41 App\\Jobs\\SyncStock ................................ 1.02s FAIL',
      '  2026-11-30 09:41:07 Illuminate\\Notifications\\SendQueuedNotifications .... RUNNING',
      '  2026-11-30 09:41:07 Illuminate\\Notifications\\SendQueuedNotifications  96.11ms DONE',
    ],
  },
];
export const LOG_GROUPS = ['Devid', 'Web server', 'PHP', 'Mail'];
export const LOG_SITES: SiteKey[] = ['app', 'client', 'shop'];

/** PHP's extension catalog: name, what it is, and whether it is installed already. */
export const EXTENSIONS: [string, string, boolean?][] = [
  ['apcu', 'In-memory cache'], ['igbinary', 'Serializer for Redis and cache'], ['imagick', 'Image processing with ImageMagick', true], ['ldap', 'LDAP client'],
  ['memcached', 'Memcached client'], ['mongodb', 'MongoDB driver'], ['msgpack', 'MessagePack serializer'], ['swoole', 'Async server for Laravel Octane'],
];

export const PHP_VERSIONS: [string, number][] = [['8.3', 1204], ['8.4', 1206], ['8.5', 1208], ['8.6', 0]];

// Node.js: each version and tool, Devid's copy next to the user's own.
export const NODE_VERSIONS: { v: string; mine?: string; own?: string; size?: string }[] = [
  { v: '26', mine: '26.15.1' },
  { v: '24', own: '24.24.0 (nvm)' },
  { v: '22', size: '26 MB' },
];
export const NODE_TOOLS: { badge: string; name: string; mine?: string; own?: string; size?: string }[] = [
  { badge: 'B', name: 'Bun', size: '68 MB' },
  { badge: 'p', name: 'pnpm', own: '12.31.0 (Homebrew)' },
  { badge: 'Y', name: 'Yarn', mine: '· the version each project names' },
];

export type DbKey = 'mysql' | 'mariadb' | 'postgresql' | 'mongodb' | 'valkey';

export interface Database {
  label: string;
  port: number;
  /** The engine's usual port, when another server has it. */
  usual?: number;
  tile: string;
  series?: string;
  client?: string;
  clients?: string;
  main?: string;
  data?: string;
  users?: [string, string][];
}

export const DATABASES: Record<DbKey, Database> = {
  mysql: {
    label: 'MySQL', series: '8.4', port: 3306, tile: '#2F7FB5', client: 'mysql', clients: 'mysql · mysqldump', main: 'root', data: '~/.devid/data/mysql-8.4',
    users: [['root', 'Main account'], ['blog', 'Database blog'], ['shop', 'Database shop · makes databases']],
  },
  mariadb: {
    label: 'MariaDB', series: '11.8', port: 3307, usual: 3306, tile: '#8A5A3C', client: 'mariadb', clients: 'mariadb · mariadb-dump', main: 'root', data: '~/.devid/data/mariadb-11.8',
    users: [['root', 'Main account · no password from this Mac'], ['store', 'Database store']],
  },
  postgresql: {
    label: 'PostgreSQL', series: '18', port: 5432, tile: '#4A67B0', client: 'psql', clients: 'psql · pg_dump · pg_restore', main: 'postgres', data: '~/.devid/data/postgresql-18',
    users: [['postgres', 'Main account · no password from this Mac']],
  },
  mongodb: { label: 'MongoDB', port: 27017, tile: '#2F9E5B' },
  valkey: { label: 'Valkey', series: '9.1', port: 6379, tile: '#7A4FB0', client: 'valkey-cli', clients: 'valkey-cli', data: '~/.devid/data/valkey-9.1' },
};
export const DB_ORDER: DbKey[] = ['mysql', 'mariadb', 'postgresql', 'mongodb', 'valkey'];

// New project: the templates in the app's order, the tool each one runs, and the dev server port of the Node.js ones.
export type Template = 'laravel' | 'wordpress' | 'symfony' | 'codeigniter' | 'php' | 'static' | 'react' | 'vue' | 'svelte' | 'vite' | 'next' | 'nuxt' | 'sveltekit' | 'astro' | 'express' | 'ghost';

export const TEMPLATE_GROUPS: [string, Template[]][] = [
  ['PHP', ['laravel', 'wordpress', 'symfony', 'codeigniter', 'php', 'static']],
  ['JavaScript · Node.js', ['react', 'vue', 'svelte', 'vite', 'next', 'nuxt', 'sveltekit', 'astro', 'express', 'ghost']],
];

export const TEMPLATE_LABEL: Record<Template, string> = {
  laravel: 'Laravel', wordpress: 'WordPress', symfony: 'Symfony', codeigniter: 'CodeIgniter 4', php: 'PHP (blank)', static: 'Static HTML',
  react: 'React (Vite)', vue: 'Vue (Vite)', svelte: 'Svelte (Vite)', vite: 'Vanilla (Vite)', next: 'Next.js', nuxt: 'Nuxt', sveltekit: 'SvelteKit', astro: 'Astro', express: 'Express API', ghost: 'Ghost',
};

export const TEMPLATE_TOOL: Record<Template, string> = {
  laravel: 'composer create-project laravel/laravel',
  wordpress: 'WP-CLI: core download, config create, core install',
  symfony: 'composer create-project symfony/skeleton, then composer require webapp',
  codeigniter: 'composer create-project codeigniter4/appstarter',
  php: 'a folder with index.php',
  static: 'a folder with index.html',
  react: 'npm create vite@latest -- --template react-ts',
  vue: 'npm create vite@latest -- --template vue-ts',
  svelte: 'npm create vite@latest -- --template svelte-ts',
  vite: 'npm create vite@latest -- --template vanilla-ts',
  next: 'npx create-next-app@latest',
  nuxt: 'npm create nuxt@latest',
  sveltekit: 'npx sv create',
  astro: 'npm create astro@latest',
  express: 'package.json and server.js from Devid, then npm install express',
  ghost: 'npx ghost-cli@latest install local',
};

export const TEMPLATE_PORT: Partial<Record<Template, number>> = { react: 5173, vue: 5173, svelte: 5173, vite: 5173, next: 3000, nuxt: 3000, sveltekit: 5173, astro: 4321, express: 3000, ghost: 2368 };

export const PAGE_TITLE = { sites: 'Sites', php: 'PHP', node: 'Node.js', server: 'Web Server', mail: 'Mail', databases: 'Databases', logs: 'Logs', settings: 'Settings' } as const;
export type Page = keyof typeof PAGE_TITLE;

export const PAGE_SUBTITLE: Record<Page, string> = {
  sites: 'Every site is served at https://name.test with a local certificate.',
  php: 'PHP 8.3 to 8.6 side by side; pick one per site.',
  node: 'Node.js, Bun, pnpm and Yarn for your sites and your terminal.',
  server: 'Status, engine choice and configuration.',
  mail: 'SMTP 127.0.0.1:2525 · 3 messages',
  databases: 'MySQL, MariaDB, PostgreSQL, MongoDB and Valkey, run by Devid on this Mac.',
  logs: 'Log files in ~/.devid/log.',
  settings: 'Preferences for Devid on this Mac.',
};

export const SHARE_URL = 'https://lonely-harbor-spice-tiger.trycloudflare.com';
