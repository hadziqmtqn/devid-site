'use client';
import {
  createContext,
  Fragment,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type RefObject,
} from 'react';
import './app-window.css';
import {
  DATABASES,
  DB_ORDER,
  DEFAULT_PHP,
  EXTENSIONS,
  FEATURES,
  LOG_GROUPS,
  LOG_SITES,
  LOGS,
  MAILS,
  NODE_TOOLS,
  NODE_VERSIONS,
  PAGE_SUBTITLE,
  PAGE_TITLE,
  PHP_VERSIONS,
  SHARE_URL,
  SITE_ORDER,
  SITES,
  TEMPLATE_GROUPS,
  TEMPLATE_LABEL,
  TEMPLATE_PORT,
  TEMPLATE_TOOL,
  type DbKey,
  type FeatureKey,
  type LogSource,
  type Page,
  type SiteKey,
  type Template,
} from './data';
import { DevidIcon, Ico } from './icons';
import { LOGOS } from './logos';

// The landing page's desktop-app section: the features on one side, and a working copy of Devid's window (devid's
// crates/gui/ui) that goes where each feature lives. Ported from the design canvas's App-window boards; the styles
// are app-window.css, the example data data.ts.

type MailTab = 'preview' | 'text' | 'headers' | 'raw';
type Level = 'all' | 'warn' | 'error';
type Switch = 'autostart' | 'login' | 'xdebug' | 'pcov';

interface State {
  page: Page;
  site: SiteKey | null;
  sheet: boolean;
  tpl: Template;
  npName: string;
  npValkey: boolean;
  addMenu: boolean;
  ext: string | null;
  extTab: 'catalog' | 'installed';
  extSel: Record<string, boolean>;
  mail: number;
  read: Record<number, boolean>;
  mailTab: MailTab;
  mailFilter: 'all' | 'unread';
  mailQ: string;
  db: DbKey;
  dbOn: Record<DbKey, boolean>;
  dbPort: Partial<Record<DbKey, string>>;
  log: string;
  level: Level;
  logQ: string;
  srcQ: string;
  open: Partial<Record<SiteKey, boolean>>;
  follow: boolean;
  sw: Record<Switch, boolean>;
  /** Commands that were stopped, as "site/command". */
  stopped: Record<string, boolean>;
  odOff: Partial<Record<SiteKey, boolean>>;
  shares: Partial<Record<SiteKey, string>>;
  ports: Partial<Record<SiteKey, string>>;
  roots: Partial<Record<SiteKey, string>>;
  ups: Partial<Record<SiteKey, string>>;
  /** The feature picked last, outlined in the window until the window moves elsewhere. */
  spot: FeatureKey | null;
  spotSeq: number;
  tip: { text: string; x: number; y: number; above: boolean } | null;
}
type Update = Partial<State> | ((s: State) => Partial<State>);
type SetState = (u: Update) => void;

const INITIAL: State = {
  page: 'sites', site: null, sheet: false, tpl: 'laravel', npName: 'crm', npValkey: false, addMenu: false,
  ext: null, extTab: 'catalog', extSel: {},
  mail: 1, read: { 1: true }, mailTab: 'preview', mailFilter: 'all', mailQ: '',
  db: 'mysql', dbOn: { mysql: true, mariadb: false, postgresql: false, mongodb: false, valkey: true }, dbPort: {},
  log: 'app-shop-queue.log', level: 'all', logQ: '', srcQ: '', open: {}, follow: true,
  sw: { autostart: true, login: true, xdebug: false, pcov: false },
  stopped: {}, odOff: {}, shares: { client: SHARE_URL }, ports: { client: '8080' }, roots: {}, ups: {},
  spot: null, spotSeq: 0, tip: null,
};

const FEATURE_PAGE: Partial<Record<FeatureKey, Page>> = { php: 'php', node: 'node', server: 'server', mail: 'mail', db: 'databases', logs: 'logs', updates: 'settings' };
const FEATURE_SITE: Partial<Record<FeatureKey, SiteKey>> = { subdomains: 'shop', ondemand: 'app', share: 'client' };
const SITE_FEATURE: Partial<Record<SiteKey, FeatureKey>> = { shop: 'subdomains', app: 'ondemand', client: 'share' };
const PAGE_FEATURE: Record<Page, FeatureKey> = { sites: 'sites', php: 'php', node: 'node', server: 'server', mail: 'mail', databases: 'db', logs: 'logs', settings: 'updates' };
const NAV: [Page, 'sites' | 'php' | 'node' | 'server' | 'mail' | 'database' | 'log' | 'settings'][] = [
  ['sites', 'sites'], ['php', 'php'], ['node', 'node'], ['server', 'server'], ['mail', 'mail'], ['databases', 'database'], ['logs', 'log'], ['settings', 'settings'],
];
const OD_TITLE = 'dev starts with the first visit and stops after 10 min idle';

/** Where the window goes for a feature. */
function featureState(key: FeatureKey): Partial<State> {
  const base: Partial<State> = { page: 'sites', site: null, sheet: false, addMenu: false, ext: null, tip: null };
  if (key === 'newproject') return { ...base, sheet: true, tpl: 'laravel' };
  const site = FEATURE_SITE[key];
  if (site) return { ...base, site };
  const page = FEATURE_PAGE[key];
  if (page) return key === 'db' ? { ...base, page, db: 'mysql' } : { ...base, page };
  return base;
}

/** The feature the window shows now, also after a click inside it. */
function activeFeature(s: State): FeatureKey {
  if (s.sheet) return 'newproject';
  if (s.page === 'sites' && s.site) return SITE_FEATURE[s.site] ?? 'sites';
  return PAGE_FEATURE[s.page];
}

const isOn = (s: State, k: SiteKey, name: string) => !s.stopped[k + '/' + name];
const odOf = (s: State, k: SiteKey) => !!SITES[k].od && !s.odOff[k];
const running = (s: State, k: SiteKey) => SITES[k].cmds.filter((c) => isOn(s, k, c.name)).length;
const cls = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** Arrow keys, Home and End in a radio group, tab list, list box or menu: focus the next item, and pick it if asked. */
function rove(e: KeyboardEvent<HTMLElement>, selector: string, pick?: (index: number) => void) {
  const items = Array.from(e.currentTarget.querySelectorAll<HTMLElement>(selector));
  const i = items.indexOf(document.activeElement as HTMLElement);
  if (i < 0) return;
  let n = -1;
  if (e.key === 'ArrowDown' || e.key === 'ArrowRight') n = (i + 1) % items.length;
  else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') n = (i - 1 + items.length) % items.length;
  else if (e.key === 'Home') n = 0;
  else if (e.key === 'End') n = items.length - 1;
  if (n < 0) return;
  e.preventDefault();
  items[n].focus();
  pick?.(n);
}

/** A control the preview shows but does not run: it stays out of the tab order and says it is unavailable. */
function Shown({ children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" tabIndex={-1} aria-disabled="true" {...rest}>
      {children}
    </button>
  );
}

const TipContext = createContext<{ show: (el: HTMLElement) => void; hide: () => void; current: string | null }>({
  show: () => {},
  hide: () => {},
  current: null,
});

/** An (i) with a longer explanation, shown on hover or focus. */
function Tip({ label }: { label: string }) {
  const { show, hide, current } = useContext(TipContext);
  return (
    <span
      className="aw-tip"
      tabIndex={0}
      role="img"
      aria-label={label}
      onMouseEnter={(e) => show(e.currentTarget)}
      onMouseLeave={hide}
      onFocus={(e) => show(e.currentTarget)}
      onBlur={hide}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && current === label) {
          e.stopPropagation();
          hide();
        }
      }}
    >
      <Ico name="info" />
    </span>
  );
}

interface PageProps {
  s: State;
  set: SetState;
  spot: (key: FeatureKey) => string | false;
}

function SitesPage({ s, set, spot }: PageProps) {
  const openSite = (k: SiteKey) => set({ page: 'sites', site: k, addMenu: false, spot: null, tip: null });
  return (
    <>
      <div className="aw-head">
        <div>
          <h4 className="aw-h2">Parked folders <span className="aw-light">(1)</span></h4>
          <div className="aw-sub">Every folder inside a parked folder is served automatically at <span className="aw-nowrap"><b>folder-name</b>.test</span></div>
        </div>
        <Shown className="aw-btn"><Ico name="plus" />Add folder</Shown>
      </div>
      <div className="aw-card">
        <div className="aw-row">
          <span className="aw-avatar folder"><Ico name="folder" /></span>
          <div className="aw-grow"><div><span className="aw-mono">~/Projects</span></div><div className="aw-sub">3 sites served from here</div></div>
          <Shown className="aw-btn ghost icon" aria-label="Actions for ~/Projects"><Ico name="more" /></Shown>
        </div>
      </div>
      <div className="aw-head">
        <h4 className="aw-h2">Sites</h4>
        <Shown className="aw-select" aria-label="Show sites"><span>Served ({SITE_ORDER.length})</span><Ico name="down" /></Shown>
      </div>
      <div className="st-grid st-cols" aria-hidden="true"><span></span><span>Site</span><span>Serves</span><span>Processes</span><span></span></div>
      <div className={cls('aw-card', spot('sites'))} role="list">
        {SITE_ORDER.map((k) => {
          const x = SITES[k], n = running(s, k), od = odOf(s, k), sleeping = od && !n, port = s.ports[k], share = s.shares[k];
          return (
            <div className="st-grid st-row" role="listitem" key={k}>
              <span className="aw-avatar" aria-hidden="true">{x.name.charAt(0).toUpperCase()}</span>
              <div className="st-site">
                <div className="aw-line">
                  <button className="aw-host" type="button" title={'Open https://' + x.host} onClick={() => openSite(k)}>{x.host}</button>
                  <span className="aw-chip muted">{x.type}</span>
                  {x.mode === 'php' && x.php !== DEFAULT_PHP && <span className="aw-chip accent" title="This site uses its own PHP version">Isolated</span>}
                  {share && <span className="aw-chip accent" title={'Shared at ' + share}>Shared</span>}
                  {od && !sleeping && <span className="aw-chip accent" title={OD_TITLE}>On demand</span>}
                  {sleeping && <span className="aw-chip muted" title={OD_TITLE}>Sleeping</span>}
                </div>
                <div className="aw-sub st-path" title={x.path}><span className="aw-mono aw-ellipsis">{x.path}</span>{x.linked && <span className="aw-nowrap">&nbsp;· Linked</span>}</div>
              </div>
              <div className="st-serve">
                {x.mode === 'php' && <Shown className="aw-select" aria-label={'PHP version for ' + x.host + ': ' + x.php}><span>PHP {x.php}</span><Ico name="down" /></Shown>}
                {x.mode === 'proxy' && <span>Proxy <span className="aw-mono">:{s.ups[k] ?? String(x.upstream ?? '')}</span></span>}
              </div>
              <div className="st-proc">
                {n > 0 && <span className="st-run"><i aria-hidden="true"></i>{n} running</span>}
                {!n && !sleeping && <span className="aw-sub">Not running</span>}
                {sleeping && <span className="aw-sub">Sleeping</span>}
                {port != null && <span className="aw-sub aw-mono" title={'Also served on http://127.0.0.1:' + port}>on :{port}</span>}
              </div>
              <div className="st-acts">
                <Shown className="aw-btn ghost icon" aria-label={'More actions for ' + x.host}><Ico name="more" /></Shown>
                <button className="aw-btn ghost icon" type="button" title="Details" aria-label={'Details for ' + x.host} onClick={() => openSite(k)}><Ico name="right" /></button>
              </div>
            </div>
          );
        })}
      </div>
      <p className="aw-sub aw-note">PHP sites pick their version; a change reloads only that site. Node sites are proxied to the port their dev server listens on.</p>
    </>
  );
}

function SiteDetail({ s, set, spot, k }: PageProps & { k: SiteKey }) {
  const x = SITES[k], host = x.host, n = running(s, k), od = odOf(s, k), port = s.ports[k], share = s.shares[k];
  const isProxy = x.mode === 'proxy';
  const setAll = (run: boolean) =>
    set((st) => {
      const m = { ...st.stopped };
      x.cmds.forEach((c) => { m[k + '/' + c.name] = !run; });
      return { stopped: m };
    });
  return (
    <>
      <h4 className="aw-h2">App</h4>
      <div className="aw-card">
        <div className={cls('aw-row', spot('subdomains'))}>
          <div className="aw-grow"><span>Subdomains</span><Tip label={'One level of subdomains, such as shop.' + host + ', reaches this site too, with the same certificate. Laravel’s Route::domain(), WordPress networks and tenancy packages use them; the app sees the name in the Host header.'} /></div>
          <span className="aw-mono aw-select-text">*.{host}</span>
        </div>
        <div className="aw-row">
          <div className="aw-grow"><span>Type</span><Tip label="Detected from the project files." /></div>
          <Shown className="aw-select" aria-label="Type"><span>{x.type} (detected)</span><Ico name="down" /></Shown>
        </div>
        <div className="aw-row">
          <div className="aw-grow"><span>Serve as</span><Tip label={(isProxy ? 'Every request goes to the dev server, WebSockets included.' : '.php files go to php-fpm; other files are served as they are.') + ' In every mode, https://' + host + ' keeps its certificate from the Devid CA.'} /></div>
          <div className="aw-seg" role="group" aria-label="Serve as">
            {([['php', 'PHP'], ['static', 'Static'], ['proxy', 'Proxy']] as const).map(([m, label]) => <Shown key={m} aria-pressed={x.mode === m}>{label}</Shown>)}
          </div>
        </div>
        {x.mode === 'php' && (
          <div className="aw-row">
            <div className="aw-grow"><span>PHP version</span><Tip label={x.php !== DEFAULT_PHP ? 'This site\'s own version.' : 'The default version.'} /></div>
            <Shown className="aw-select" aria-label={'PHP version for ' + host}><span>PHP {x.php}{x.php === DEFAULT_PHP ? ' (default)' : ''}</span><Ico name="down" /></Shown>
          </div>
        )}
        {!isProxy && (
          <div className="aw-row">
            <div className="aw-grow"><label htmlFor="aw-app-root">Web root</label><Tip label={'Inside the project folder; "." is the folder itself.'} /></div>
            <input className="aw-input aw-mono root" id="aw-app-root" type="text" value={s.roots[k] ?? x.root ?? ''} onChange={(e) => { const v = e.target.value; set((st) => ({ roots: { ...st.roots, [k]: v } })); }} spellCheck={false} autoComplete="off" />
          </div>
        )}
        {isProxy && (
          <div className="aw-row">
            <div className="aw-grow"><label htmlFor="aw-app-up">Forward to</label><Tip label="The port the dev server listens on. Commands get it as PORT." /></div>
            <span className="aw-sub aw-mono">localhost:</span>
            <input className="aw-input aw-mono port" id="aw-app-up" type="text" value={s.ups[k] ?? String(x.upstream ?? '')} onChange={(e) => { const v = e.target.value; set((st) => ({ ups: { ...st.ups, [k]: v } })); }} spellCheck={false} autoComplete="off" />
          </div>
        )}
      </div>

      <h4 className="aw-h2">Local port</h4>
      <div className="aw-card">
        <div className="aw-row">
          <div className="aw-grow"><label htmlFor="aw-app-porton">Also serve on a local port</label><Tip label="Plain HTTP on 127.0.0.1, for a tunnel or a tool that needs a fixed port." /></div>
          <input className="aw-switch" id="aw-app-porton" type="checkbox" role="switch" checked={port != null} onChange={() => set((st) => {
            const p = { ...st.ports };
            if (p[k] != null) delete p[k];
            else p[k] = String(8081 + Object.keys(p).length);
            return { ports: p };
          })} />
        </div>
        {port != null && (
          <div className="aw-row">
            <div className="aw-grow"><label htmlFor="aw-app-port">Port</label><Tip label={'http://127.0.0.1:' + port} /></div>
            <span className="aw-chip ok">Serving</span>
            <input className="aw-input aw-mono port" id="aw-app-port" type="text" value={port} onChange={(e) => { const v = e.target.value; set((st) => ({ ports: { ...st.ports, [k]: v } })); }} spellCheck={false} autoComplete="off" />
          </div>
        )}
      </div>

      <div className="aw-head">
        <h4 className="aw-h2">Commands <span className="aw-light">({x.cmds.length})</span><Tip label={'Commands run in ' + x.path + ' with your login shell\'s PATH (~/.cargo/bin) and its Node.js. They start when you press Start' + (od ? ', or with a visit when on demand,' : '') + ' and never at login. A command that asks a question stops with an error; its log says why.'} /></h4>
        <div className="aw-tools">
          {x.cmds.length > 0 && (
            <>
              <button className="aw-btn aw-wide" type="button" disabled={n === x.cmds.length} onClick={() => setAll(true)}><Ico name="play" />Start all</button>
              <button className="aw-btn aw-wide" type="button" disabled={n === 0} onClick={() => setAll(false)}><Ico name="stop" />Stop all</button>
            </>
          )}
          <Shown className="aw-btn primary"><Ico name="plus" />Add command</Shown>
        </div>
      </div>
      <div className="aw-card">
        {x.cmds.map((c) => {
          const on = isOn(s, k, c.name), isOd = od && c.name === 'dev';
          const toggle = () => set((st) => ({ stopped: { ...st.stopped, [k + '/' + c.name]: !st.stopped[k + '/' + c.name] } }));
          return (
            <div className="aw-row" key={c.name}>
              <span className={cls('aw-dot', on && 'ok')} aria-hidden="true"></span>
              <div className="aw-grow">
                <div className="aw-line">
                  <span className="aw-mono aw-strong">{c.name}</span>
                  {isOd && <span className="aw-chip accent" title={OD_TITLE}>On demand</span>}
                  <span className="aw-sub" role="status">{on ? 'Running · pid ' + c.pid + (isOd ? ' · idle ' + c.idle + ' min' : '') : isOd ? 'Sleeping' : 'Stopped'}</span>
                </div>
                <div className="aw-sub aw-mono aw-ellipsis">{c.run}</div>
              </div>
              {on
                ? <button className="aw-btn" type="button" aria-label={'Stop ' + c.name} onClick={toggle}><Ico name="stop" />Stop</button>
                : <button className="aw-btn" type="button" aria-label={'Start ' + c.name} onClick={toggle}><Ico name="play" />Start</button>}
              <Shown className="aw-btn ghost icon cmd-extra" aria-label={'Log of ' + c.name} title="Log"><Ico name="log" /></Shown>
              <Shown className="aw-btn ghost icon cmd-extra" aria-label={'More for ' + c.name}><Ico name="more" /></Shown>
            </div>
          );
        })}
        {!x.cmds.length && (
          <div className="aw-empty"><div className="aw-strong">No commands yet</div><div className="aw-sub">Add the commands you run in Terminal for this project, such as a dev server or a queue worker.</div></div>
        )}
      </div>

      {isProxy && (
        <>
          <h4 className="aw-h2">On demand<Tip label={'Devid starts a command when someone opens ' + host + ' and stops it when the site has been idle; while it sleeps it uses no memory. A page still waiting after 5 s shows a Starting page with the log. With nginx, Caddy and Apache.'} /></h4>
          <div className={cls('aw-card', spot('ondemand'))}>
            <div className="aw-row">
              <div className="aw-grow"><label htmlFor="aw-od-on">Start on the first visit</label></div>
              <input className="aw-switch" id="aw-od-on" type="checkbox" role="switch" checked={od} onChange={() => set((st) => ({ odOff: { ...st.odOff, [k]: !st.odOff[k] } }))} />
            </div>
            {od && (
              <>
                <div className="aw-row">
                  <div className="aw-grow"><span>Command</span><Tip label="The first request waits for it; later ones go straight to the dev server." /></div>
                  <div className="aw-seg" role="group" aria-label="Command that starts with the first visit"><Shown className="aw-mono" aria-pressed="true">dev</Shown></div>
                </div>
                <div className="aw-row">
                  <div className="aw-grow"><span>Stop when idle</span><Tip label="No requests and no open tab; a tab's hot reload counts as one." /></div>
                  <Shown className="aw-select" aria-label="Stop dev when idle"><span>After 10 min</span><Ico name="down" /></Shown>
                </div>
              </>
            )}
          </div>
        </>
      )}

      <h4 className="aw-h2">Share<Tip label={'Uses the cloudflared already on this Mac; your own Cloudflare tunnel is never touched. Links the app builds from APP_URL still point at ' + host + '.'} /></h4>
      <div className={cls('aw-card', spot('share'))}>
        <div className="aw-row">
          <div className="aw-grow"><span>Share on the internet</span><Tip label={'A temporary trycloudflare.com link to ' + host + '; anyone with it can open the site until you stop sharing.'} /></div>
          <button className="aw-btn" type="button" onClick={() => set((st) => {
            const m = { ...st.shares };
            if (m[k]) delete m[k];
            else m[k] = k === 'client' ? SHARE_URL : 'https://brisk-meadow-lantern-' + k + '.trycloudflare.com';
            return { shares: m };
          })}>{share ? 'Stop sharing' : 'Share'}</button>
        </div>
        {share && (
          <div className="aw-row"><span className="aw-dot ok" aria-hidden="true"></span><div className="aw-grow aw-mono aw-ellipsis aw-select-text">{share}</div><Shown className="aw-btn">Copy</Shown></div>
        )}
      </div>
    </>
  );
}

function PhpPage({ spot, openExt }: Pick<PageProps, 'spot'> & { openExt: (v: string, from: HTMLElement) => void }) {
  return (
    <>
      <h4 className="aw-h2">Default version</h4>
      <div className="aw-card">
        <div className="aw-row">
          <div className="aw-grow"><div>Default PHP version</div><div className="aw-sub">Used by sites that are not isolated, and by <span className="aw-mono">php</span> in Terminal</div></div>
          <Shown className="aw-select" aria-label="Default PHP version"><span>PHP {DEFAULT_PHP}</span><Ico name="down" /></Shown>
        </div>
      </div>
      <h4 className="aw-h2">Versions</h4>
      <div className={cls('aw-card', spot('php'))}>
        {PHP_VERSIONS.map(([v, pid]) =>
          pid ? (
            <div className="aw-row" key={v}>
              <span className="aw-vbadge">{v}</span>
              <div className="aw-grow"><div className="aw-line"><span className="aw-strong">PHP {v}</span>{v === DEFAULT_PHP && <span className="aw-chip accent">Default</span>}</div><div className="aw-sub">php-fpm running (pid {pid})</div></div>
              <button className="aw-btn" type="button" aria-label={'PHP ' + v + ' extensions'} onClick={(e) => openExt(v, e.currentTarget)}>Extensions</button>
              <Shown className="aw-btn php-extra">php.ini</Shown>
              <Shown className="aw-btn php-extra">Restart</Shown>
            </div>
          ) : (
            <div className="aw-row" key={v}>
              <span className="aw-vbadge off">{v}</span>
              <div className="aw-grow"><div className="aw-strong">PHP {v}</div><div className="aw-sub">Not installed</div></div>
              <Shown className="aw-btn primary">Install</Shown>
            </div>
          ),
        )}
      </div>
      <p className="aw-sub aw-note">Static builds for Intel and Apple silicon Macs. Updates are in Settings.</p>
    </>
  );
}

const DEFAULT_NODE = NODE_VERSIONS[0].v;

function NodePage({ spot }: Pick<PageProps, 'spot'>) {
  const row = (key: string, badge: string, x: { mine?: string; own?: string; size?: string }) => (
    <div className="aw-row" key={key}>
      <span className={cls('aw-vbadge', !x.mine && !x.own && 'off')} aria-hidden="true">{badge}</span>
      <div className="aw-grow">
        <div className="aw-line"><span className="aw-strong">{key}</span>{badge === DEFAULT_NODE && <span className="aw-chip accent">Default</span>}</div>
        <div className="aw-sub">{x.mine ? 'Devid’s ' + x.mine : x.own ? 'Yours ' + x.own : 'Not installed · ' + x.size}</div>
      </div>
      {!x.mine && <Shown className="aw-btn" aria-label={'Install ' + key}>Install</Shown>}
      {x.mine && <Shown className="aw-btn ghost icon" aria-label={key + ' actions'}><Ico name="more" /></Shown>}
    </div>
  );
  return (
    <>
      <h4 className="aw-h2">Default<Tip label="What node, npm and npx are in a new terminal, and what a site gets when neither its settings nor its files ask for a version." /></h4>
      <div className="aw-card">
        <div className="aw-row">
          <div className="aw-grow"><div className="aw-strong">Default Node.js</div><div className="aw-sub">A new terminal runs Devid’s {NODE_VERSIONS[0].mine}.</div></div>
          <Shown className="aw-select" aria-label="Default Node.js"><span>Devid’s Node.js {DEFAULT_NODE}</span><Ico name="down" /></Shown>
        </div>
      </div>
      <h4 className="aw-h2">Node.js versions<Tip label="Devid keeps the newest build of each line Node.js still supports, and never changes your own." /></h4>
      <div className={cls('aw-card', spot('node'))}>{NODE_VERSIONS.map((x) => row('Node.js ' + x.v, x.v, x))}</div>
      <h4 className="aw-h2">Bun and package managers<Tip label="npm comes with Node.js. Each project gets the Yarn it names in package.json, and 1.22 when it names none." /></h4>
      <div className="aw-card">{NODE_TOOLS.map((x) => row(x.name, x.badge, x))}</div>
      <h4 className="aw-h2">Sites with a version of their own<Tip label="Set on the site’s page, or asked for by its .nvmrc, .node-version or package.json." /></h4>
      <div className="aw-card">
        <div className="aw-row"><div className="aw-grow"><div className="aw-strong">client.test</div><div className="aw-sub">.nvmrc asks for 24</div></div><span className="aw-sub">Yours, 24.24.0 (nvm)</span></div>
      </div>
    </>
  );
}

function ServerPage({ spot }: Pick<PageProps, 'spot'>) {
  return (
    <>
      <div className="aw-card" style={{ marginTop: 20 }}>
        <div className="aw-row"><span className="aw-dot ok"></span><div className="aw-grow"><div><span className="aw-strong">nginx</span></div><div className="aw-sub">Running</div></div><Shown className="aw-btn">Restart</Shown><Shown className="aw-btn">Stop</Shown></div>
      </div>
      <h4 className="aw-h2">Web server</h4>
      <div className={cls('aw-choice', spot('server'))}>
        <div className="aw-choice-card is-selected"><div className="aw-line"><b>nginx</b><span className="aw-chip accent">Recommended</span></div><div className="aw-sub">Fast and familiar if you come from Valet or Forge.</div><div className="aw-foot"><span className="aw-chip ok">● Active</span></div></div>
        <div className="aw-choice-card"><div className="aw-line"><b>Caddy</b></div><div className="aw-sub">Short, readable config.</div><div className="aw-foot"><Shown className="aw-btn">Use</Shown></div></div>
        <div className="aw-choice-card"><div className="aw-line"><b>Apache</b></div><div className="aw-sub">The httpd that ships with macOS. For apps that rely on .htaccess.</div><div className="aw-foot"><Shown className="aw-btn">Use macOS httpd</Shown></div></div>
      </div>
      <h4 className="aw-h2">Health</h4>
      <div className="aw-card">
        <div className="aw-row"><div className="aw-grow"><div>Ports</div></div><span className="aw-sub aw-mono">HTTP 80 → 8088 · HTTPS 443 → 8443</span></div>
        <div className="aw-row"><div className="aw-grow"><div>DNS *.test</div><div className="aw-sub">Answers every .test domain with 127.0.0.1</div></div><span className="aw-chip ok">Listening on 127.0.0.1:53535</span></div>
      </div>
      <h4 className="aw-h2">Configuration</h4>
      <div className="aw-card">
        <div className="aw-row"><div className="aw-grow"><div>Main config</div><div className="aw-sub"><span className="aw-mono">~/.devid/nginx/conf/nginx.conf</span><br />Devid rewrites this file on every change.</div></div><Shown className="aw-btn">View config</Shown></div>
      </div>
    </>
  );
}

function MailPage({ s, set }: Omit<PageProps, 'spot'>) {
  const mq = s.mailQ.trim().toLowerCase();
  const shown = MAILS.filter((m) => (s.mailFilter === 'all' || !s.read[m.id] || m.id === s.mail) && (!mq || (m.from + ' ' + m.subject + ' ' + m.to).toLowerCase().includes(mq)));
  const M = MAILS.find((m) => m.id === s.mail) ?? MAILS[0];
  const heads: [string, string][] = [
    ['Date', 'Mon, 30 Nov 2026 ' + M.time + ':' + M.sec + ' +0000'], ['From', M.fromFull], ['To', M.to], ['Subject', M.subject], ['Message-ID', M.mid], ['MIME-Version', '1.0'],
    ['Content-Type', M.kind === 'plain' ? 'text/plain; charset=UTF-8' : M.att ? 'multipart/mixed; boundary="b1_Lk3"' : 'multipart/alternative; boundary="b1_Q9x"'],
  ];
  const pickMail = (id: number) => set((st) => ({ mail: id, read: { ...st.read, [id]: true }, mailTab: 'preview' }));
  const tabs: [MailTab, string][] = [['preview', 'Preview'], ['text', 'Text'], ['headers', 'Headers'], ['raw', 'Raw']];
  return (
    <div className="mx-body">
      <div className="mx-list">
        <div className="mx-lhead">
          <label className="aw-search aw-grow"><Ico name="search" /><input className="aw-input" type="search" placeholder="Search mail" aria-label="Search mail" value={s.mailQ} onChange={(e) => set({ mailQ: e.target.value })} spellCheck={false} autoComplete="off" /></label>
          <div className="aw-seg" role="group" aria-label="Show">
            {([['all', 'All'], ['unread', 'Unread']] as const).map(([k, label]) => <button key={k} type="button" aria-pressed={s.mailFilter === k} onClick={() => set({ mailFilter: k })}>{label}</button>)}
          </div>
        </div>
        <div className="mx-items" role="listbox" aria-label="Messages" onKeyDown={(e) => rove(e, '[role="option"]', (i) => pickMail(shown[i].id))}>
          {shown.map((m) => (
            <button
              key={m.id}
              className={cls('mx-item', !s.read[m.id] && 'is-unread', m.id === s.mail && 'is-active')}
              type="button"
              role="option"
              aria-selected={m.id === s.mail}
              tabIndex={m.id === s.mail ? 0 : -1}
              aria-label={(s.read[m.id] ? '' : 'Unread. ') + m.from + ': ' + m.subject + ', to ' + m.to + ', ' + m.time + (m.att ? ', with attachment' : '')}
              onClick={() => pickMail(m.id)}
            >
              <span className="mx-udot" aria-hidden="true"></span>
              <span className="mx-from aw-ellipsis">{m.from}</span>
              <span className="mx-time">{m.time}</span>
              <span className="mx-subj aw-ellipsis">{m.subject}</span>
              <span className="mx-to"><span className="aw-ellipsis">To {m.to}</span>{m.att && <Ico name="clip" />}</span>
            </button>
          ))}
          {!shown.length && <div className="mx-none aw-sub">{mq ? 'No mail matches “' + s.mailQ.trim() + '”.' : 'No unread mail.'}</div>}
        </div>
      </div>
      <div className="mx-view">
        <div className="mx-head">
          <div className="mx-headtop">
            <h4 className="mx-subject">{M.subject}</h4>
            <div className="mx-acts">
              <button className="aw-btn aw-wide" type="button" onClick={() => set((st) => ({ read: { ...st.read, [M.id]: !st.read[M.id] } }))}>{s.read[M.id] ? 'Mark as unread' : 'Mark as read'}</button>
              <Shown className="aw-btn icon" aria-label="Delete this message" title="Delete"><Ico name="trash" /></Shown>
            </div>
          </div>
          <div className="mx-meta">
            <div className="mx-mrow"><span className="k">From</span><span className="v">{M.fromFull}</span></div>
            <div className="mx-mrow"><span className="k">To</span><span className="v">{M.to}</span></div>
            <div className="mx-mrow"><span className="k">Date</span><span className="v">{M.when} · {M.size}</span></div>
          </div>
        </div>
        <div className="mx-bar">
          <div className="aw-seg" role="group" aria-label="View">
            {tabs.map(([key, label]) => <button key={key} type="button" aria-pressed={s.mailTab === key} onClick={() => set({ mailTab: key })}>{label}</button>)}
          </div>
          <span className="aw-grow"></span>
          <Shown className="aw-btn ghost mx-open">Open in Mailpit<Ico name="external" /></Shown>
        </div>
        {s.mailTab === 'preview' && M.kind === 'laravel' && (
          <div className="mx-content is-frame" tabIndex={0} role="document" aria-label="Email preview">
            <div className="em">
              <div className="em-brand">Shop</div>
              <div className="em-box">
                <div className="em-h">{M.hello}</div>
                <p>{M.p1}</p>
                <div className="em-cta"><span className="em-btn">{M.cta}</span></div>
                {M.p2 && <p>{M.p2}</p>}
                {M.p3 && <p>{M.p3}</p>}
                <p>Regards,<br />Shop</p>
              </div>
              <div className="em-foot">© 2026 Shop. All rights reserved.</div>
            </div>
          </div>
        )}
        {s.mailTab === 'preview' && M.kind === 'plain' && <div className="mx-content" tabIndex={0} role="document" aria-label="Email preview"><div className="mx-plaintext">{M.text}</div></div>}
        {s.mailTab === 'text' && <div className="mx-content" tabIndex={0} role="document" aria-label="Email as text"><pre className="mx-pre">{M.text}</pre></div>}
        {s.mailTab === 'headers' && (
          <div className="mx-content" tabIndex={0} role="document" aria-label="Email headers">
            {heads.map(([k, v]) => <div className="mx-hrow" key={k}><div className="k">{k}</div><div className="v">{v}</div></div>)}
          </div>
        )}
        {s.mailTab === 'raw' && <div className="mx-content" tabIndex={0} role="document" aria-label="Email source"><pre className="mx-pre raw">{heads.map(([k, v]) => k + ': ' + v).join('\n') + '\n\n' + M.text}</pre></div>}
        {M.att && (
          <div className="mx-atts" role="group" aria-label="1 attachment">
            <div className="mx-att"><Ico name="file" /><span className="aw-strong aw-ellipsis">{M.att.name}</span><span className="aw-sub">{M.att.size}</span><Shown className="aw-btn ghost icon" aria-label={'Save ' + M.att.name + ' to Downloads'} title="Save to Downloads"><Ico name="download" /></Shown></div>
          </div>
        )}
      </div>
    </div>
  );
}

function DatabasesPage({ s, set, spot }: PageProps) {
  const X = DATABASES[s.db], on = !!s.dbOn[s.db];
  const pickDb = (e: DbKey) => set({ db: e, tip: null });
  const icon = s.db === 'valkey' ? 'valkey' : 'database';
  return (
    <>
      <div className="db-tabs" role="tablist" aria-label="Database" onKeyDown={(e) => rove(e, '[role="tab"]', (i) => pickDb(DB_ORDER[i]))}>
        {DB_ORDER.map((e) => (
          <button key={e} type="button" role="tab" aria-selected={s.db === e} tabIndex={s.db === e ? 0 : -1} onClick={() => pickDb(e)}>
            <span className={cls('db-dot', s.dbOn[e] && 'on')} aria-hidden="true"></span>{DATABASES[e].label}
            {s.dbOn[e] && <span className="aw-sub aw-mono">:{DATABASES[e].port}</span>}
          </button>
        ))}
      </div>
      <div role="tabpanel" aria-label={X.label}>
        {s.db === 'mongodb' ? (
          <div className="ml-hero">
            <span className="db-tile lg" style={{ background: X.tile }} aria-hidden="true"><Ico name="database" /></span>
            <h4 className="ml-hero-t">Run MongoDB on this Mac</h4>
            <p className="aw-sub">Devid sets it up once and runs it whenever Devid runs, on a port of its own.</p>
            <ul className="ml-points">
              <li><Ico name="check" />On 127.0.0.1, at port 27017 or the next free one</li>
              <li><Ico name="check" />An account and its password for each app, in one click</li>
              <li><Ico name="check" />Your data stays when you stop or uninstall Devid</li>
            </ul>
            <div className="ml-cta"><Shown className="aw-btn primary">Start MongoDB</Shown></div>
            <div className="aw-sub ml-fine">Downloads MongoDB and mongosh from Devid&apos;s releases, sha256-checked.</div>
          </div>
        ) : (
          <>
            <div className="aw-card db-status">
              <div className="aw-row">
                <span className="db-tile" style={{ background: X.tile }} aria-hidden="true"><Ico name={icon} /></span>
                <label className="aw-grow" htmlFor="aw-sw-db">
                  <div className="ml-title"><span className="aw-strong">{X.label} {X.series}</span><span className={cls('aw-chip', on ? 'ok' : 'muted')}>{on ? 'Running' : 'Off'}</span></div>
                  <div className="aw-sub aw-mono">{on ? '127.0.0.1:' + X.port : 'port ' + X.port}</div>
                </label>
                {on && <Shown className="aw-btn db-term" title={'Opens ' + X.client + (X.main ? ' as ' + X.main : '') + ' in Terminal'}><Ico name="terminal" />Open in Terminal</Shown>}
                <input className="aw-switch" type="checkbox" role="switch" id="aw-sw-db" checked={on} onChange={() => set((st) => ({ dbOn: { ...st.dbOn, [st.db]: !st.dbOn[st.db] } }))} aria-label={X.label + ' on'} />
                <Shown className="aw-btn ghost icon" aria-label={X.label + ' actions'}><Ico name="more" /></Shown>
              </div>
            </div>
            {on && s.db === 'valkey' && (
              <>
                <h4 className="aw-h2">What is in it<Tip label="The cache, waiting jobs and sessions of your sites. Devid looks only while you have the list open, so it costs nothing otherwise." /></h4>
                <div className={cls('aw-card', spot('db'))}>
                  <div className="aw-row">
                    <div className="aw-grow">
                      <div className="aw-strong">214 items</div>
                      <div className="vk-mem"><span className="vk-meter" aria-hidden="true"><span style={{ width: '4%' }}></span></span><span className="aw-sub">5 MB of 128 MB</span></div>
                    </div>
                    <Shown className="aw-btn primary">Browse</Shown>
                  </div>
                  <div className="aw-row">
                    <div className="aw-grow"><span>Use it in a site</span><Tip label="Each site gets names that start with its own, so one site’s worker never runs another’s jobs. Paste the lines in its .env, then remove the # where Valkey should take over: cache, queue or sessions." /></div>
                    <Shown className="aw-select" aria-label="Site for the .env lines"><span>shop</span><Ico name="down" /></Shown>
                    <Shown className="aw-btn">Copy .env</Shown>
                  </div>
                </div>
              </>
            )}
            {on && s.db !== 'valkey' && (
              <>
                <div className="db-h2row">
                  <h4 className="aw-h2">Accounts<Tip label="Each account gets a database named after it, with every right on it, and a password Devid makes. Devid keeps the passwords, so Copy .env works any time." /></h4>
                  <Shown className="aw-btn"><Ico name="plus" />Add account</Shown>
                </div>
                <div className={cls('aw-card', spot('db'))}>
                  {(X.users ?? []).map(([name, sub]) => (
                    <div className="aw-row" key={name}>
                      <div className="aw-grow"><div className="db-name aw-mono">{name}</div><div className="aw-sub">{sub}</div></div>
                      <Shown className="aw-btn" aria-label={'Copy .env for ' + name}>Copy .env</Shown>
                      <Shown className="aw-btn ghost icon" aria-label={name + ' actions'}><Ico name="more" /></Shown>
                    </div>
                  ))}
                </div>
              </>
            )}
            {!on && <div className="db-off aw-sub">{X.label} is off. {s.db === 'valkey' ? 'What was in it stays in ' : 'Its data and accounts stay in '}<span className="aw-mono">{X.data}</span>.</div>}
            <h4 className="aw-h2">Settings</h4>
            <div className="aw-card">
              <div className="aw-row">
                <div className="aw-grow"><label htmlFor="aw-db-port">Port</label><Tip label={(X.usual ? 'The usual port ' + X.usual + ' was taken, so Devid took the next free one.' : 'The usual port for ' + X.label + '.') + ' It stays the same, so .env files keep working.'} /></div>
                <input className="aw-input port aw-mono" id="aw-db-port" type="text" value={s.dbPort[s.db] ?? String(X.port)} onChange={(e) => { const v = e.target.value; set((st) => ({ dbPort: { ...st.dbPort, [st.db]: v } })); }} spellCheck={false} autoComplete="off" />
              </div>
              {s.db === 'valkey' ? (
                <div className="aw-row">
                  <div className="aw-grow"><span>Memory limit</span><Tip label="When it is reached, Valkey removes what has an end date and was not used lately. Waiting jobs, and values that stay, are never removed by itself." /></div>
                  <span className="aw-mono">128</span><span className="aw-sub">MB</span>
                </div>
              ) : (
                <div className="aw-row">
                  <div className="aw-grow"><span>Series</span><Tip label="Each series keeps its own data and accounts. Moving data to another series is a dump and restore." /></div>
                  <div className="aw-seg" role="group" aria-label={X.label + ' series'}><Shown aria-pressed="true">{X.series}</Shown></div>
                </div>
              )}
            </div>
            <h4 className="aw-h2">Storage</h4>
            <div className="aw-card">
              <div className="aw-row">
                <div className="aw-grow"><div>Data<Tip label="Stopping, updating or uninstalling Devid keeps it. Only devid db remove --delete-data, or devid uninstall --purge --delete-databases, deletes it." /></div><div className="aw-sub aw-mono aw-ellipsis">{X.data}</div></div>
                <Shown className="aw-btn">Show in Finder</Shown>
              </div>
              <div className="aw-row">
                <div className="aw-grow"><div>Terminal<Tip label={'These commands come first on PATH and reach this server' + (X.main ? ' as ' + X.main : '') + ', unless you name another host or port.'} /></div><div className="aw-sub aw-mono">{X.clients}</div></div>
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}

function LogsPage({ s, set, logRef }: Omit<PageProps, 'spot'> & { logRef: RefObject<HTMLDivElement | null> }) {
  const lq = s.srcQ.trim().toLowerCase();
  const match = (x: LogSource) => !lq || (x.label + ' ' + (x.site ?? '') + ' ' + x.name).toLowerCase().includes(lq);
  const live = (x: LogSource) => (x.site && x.cmd ? isOn(s, x.site, x.cmd) : x.site && x.share ? !!s.shares[x.site] : true);
  const item = (x: LogSource, inSite: boolean) => (
    <button key={x.name} className={cls('lg-item', inSite && 'in-site', x.name === s.log && 'is-active')} type="button" title={x.name} aria-current={x.name === s.log ? 'true' : undefined} onClick={() => set({ log: x.name, logQ: '', follow: true })}>
      <span className={cls('lg-sdot', live(x) && 'on')} aria-hidden="true"></span><span className="aw-grow aw-ellipsis">{x.label}</span>
    </button>
  );
  const groups = LOG_GROUPS.map((g) => ({ label: g, items: LOGS.filter((x) => x.group === g && match(x)) })).filter((g) => g.items.length);
  const sites = LOG_SITES.map((k) => {
    const all = LOGS.filter((x) => x.site === k), vis = all.filter(match), n = all.filter(live).length;
    const open = lq ? true : s.open[k] ?? all.some((x) => x.name === s.log);
    return { k, open, vis, state: n ? n + ' running' : 'stopped' };
  }).filter((g) => g.vis.length);
  const L = LOGS.find((x) => x.name === s.log) ?? LOGS[0];
  const lvl = (t: string) => (/error|crit|fatal|emerg|alert/i.test(t) || /\bFAIL\b/.test(t) ? 'error' : /warn/i.test(t) ? 'warning' : '');
  const q = s.logQ.trim().toLowerCase();
  const lines = L.lines.filter((t) => (s.level === 'all' || (s.level === 'warn' ? lvl(t) : lvl(t) === 'error')) && (!q || t.toLowerCase().includes(q)));
  const levels: [Level, string][] = [['all', 'All'], ['warn', 'Warnings'], ['error', 'Errors']];
  return (
    <div className="lg-body">
      <div className="lg-src">
        <label className="aw-search lg-src-search"><Ico name="search" /><input className="aw-input" type="search" placeholder="Filter sources" aria-label="Filter log sources" value={s.srcQ} onChange={(e) => set({ srcQ: e.target.value })} spellCheck={false} autoComplete="off" /></label>
        <nav className="lg-list" aria-label="Log sources">
          {groups.map((g) => (
            <Fragment key={g.label}>
              <div className="lg-group">{g.label}</div>
              {g.items.map((x) => item(x, false))}
            </Fragment>
          ))}
          {sites.length > 0 && <div className="lg-group">Sites</div>}
          {sites.map((g) => (
            <Fragment key={g.k}>
              <button className="lg-site" type="button" aria-expanded={g.open} onClick={() => set((st) => ({ open: { ...st.open, [g.k]: !g.open } }))}>
                <Ico name="right" className={cls('aw-ico lg-caret', g.open && 'is-open')} /><span className="aw-grow aw-ellipsis">{g.k}</span>{!g.open && <span className="aw-sub">{g.state}</span>}
              </button>
              {g.open && g.vis.map((x) => item(x, true))}
            </Fragment>
          ))}
          {!groups.length && !sites.length && <div className="lg-none aw-sub">No sources match “{s.srcQ.trim()}”.</div>}
        </nav>
      </div>
      <div className="lg-view">
        <div className="lg-bar">
          <div className="aw-grow"><div className="aw-strong aw-ellipsis">{L.site ? L.site + ' · ' + L.label : L.label}</div><div className="aw-sub aw-mono aw-ellipsis" title={'~/.devid/log/' + L.name}>{'~/.devid/log/' + L.name + ' · ' + (live(L) ? 'running' : 'stopped')}</div></div>
          <Shown className="aw-btn ghost icon" aria-label="More actions for this log"><Ico name="more" /></Shown>
        </div>
        <div className="lg-tools">
          <div className="aw-seg" role="group" aria-label="Level">
            {levels.map(([k, label]) => <button key={k} type="button" aria-pressed={s.level === k} onClick={() => set({ level: k })}>{label}</button>)}
          </div>
          <label className="aw-search aw-grow"><Ico name="search" /><input className="aw-input" type="search" placeholder="Search in this log" aria-label="Search in this log" value={s.logQ} onChange={(e) => set({ logQ: e.target.value })} spellCheck={false} autoComplete="off" /><span className="aw-sub aw-nowrap" aria-live="polite">{q ? lines.length + (lines.length === 1 ? ' match' : ' matches') : ''}</span></label>
          <label className="aw-label">Follow<input className="aw-switch" type="checkbox" role="switch" checked={s.follow} onChange={(e) => set({ follow: e.target.checked })} /></label>
        </div>
        <div className="aw-log lg-log" role="log" tabIndex={0} aria-label={L.site ? L.site + ' · ' + L.label : L.label} ref={logRef}>
          {lines.map((t, i) => <div className={cls('aw-ln', lvl(t))} key={i}>{t}</div>)}
          {!lines.length && <div className="aw-sub aw-empty">{L.lines.length ? 'No lines match this filter.' : L.name + ' is empty.'}</div>}
        </div>
      </div>
    </div>
  );
}

function SettingsPage({ s, set, spot }: PageProps) {
  const flip = (key: Switch) => set((st) => ({ sw: { ...st.sw, [key]: !st.sw[key] } }));
  return (
    <>
      <h4 className="aw-h2">Login</h4>
      <div className="aw-card">
        <div className="aw-row"><label className="aw-grow" htmlFor="aw-sw-autostart"><div>Serve sites at login</div><div className="aw-sub">nginx and PHP start in the background when you log in. Off: they wait until you press Start all.</div></label><input className="aw-switch" type="checkbox" role="switch" id="aw-sw-autostart" checked={s.sw.autostart} onChange={() => flip('autostart')} /></div>
        <div className="aw-row"><label className="aw-grow" htmlFor="aw-sw-login"><div>Open Devid at login</div><div className="aw-sub">Shows the Devid icon in the menu bar. Your sites don&apos;t need it.</div></label><input className="aw-switch" type="checkbox" role="switch" id="aw-sw-login" checked={s.sw.login} onChange={() => flip('login')} /></div>
      </div>
      <h4 className="aw-h2">Terminal</h4>
      <div className="aw-card">
        <div className="aw-row"><div className="aw-grow"><div>Devid&apos;s commands in Terminal</div><div className="aw-sub">On PATH in ~/.zshrc. A terminal window opened before this needs reopening.</div></div><Shown className="aw-btn">Remove from PATH</Shown></div>
        <div className="aw-row"><span className="aw-sub aw-mono">php  php8.3  php8.4  php8.5  composer  nginx  caddy  mailpit  mysql  mysqldump  mariadb  mariadb-dump  psql  pg_dump  valkey-cli</span></div>
      </div>
      <h4 className="aw-h2">Domains</h4>
      <div className="aw-card">
        <div className="aw-row"><div className="aw-grow"><div>Top-level domain</div><div className="aw-sub">Every site is served over HTTPS with a local certificate</div></div><span className="aw-mono aw-strong">.test</span></div>
        <div className="aw-row"><div className="aw-grow"><div>Ports</div></div><span className="aw-sub aw-mono">HTTP 80 → 8088 · HTTPS 443 → 8443</span></div>
      </div>
      <h4 className="aw-h2">Storage</h4>
      <div className="aw-card"><div className="aw-row"><div className="aw-grow"><div>Data folder</div><div className="aw-sub"><span className="aw-mono">~/.devid</span></div></div><Shown className="aw-btn">Show in Finder</Shown></div></div>
      <h4 className="aw-h2">Updates</h4>
      <div className={cls('aw-card', spot('updates'))}>
        <div className="up-item">
          <div className="up-head">
            <DevidIcon />
            <div className="aw-grow"><div className="up-title">Devid<span className="aw-chip muted">0.23.0</span></div><div className="aw-sub">Updates devid and this app</div></div>
            <div className="up-actions"><Shown className="aw-btn">Check for updates</Shown></div>
          </div>
        </div>
        <div className="up-item">
          <div className="up-head">
            <span className="up-icon rt" aria-hidden="true"><Ico name="php" /></span>
            <div className="aw-grow"><div className="up-title">PHP, Node.js, web server and extensions<span className="aw-chip ok">Up to date</span></div><div className="aw-sub">Newer builds from Devid&apos;s release</div></div>
            <div className="up-actions"><Shown className="aw-btn">Check for updates</Shown></div>
          </div>
        </div>
      </div>
      <p className="aw-sub aw-note">Devid checks every 20 minutes, last 4 min ago. The menu-bar icon shows a dot when something is new.</p>
      <h4 className="aw-h2">Health check</h4>
      <div className="aw-card"><div className="aw-row"><div className="aw-grow"><div>Health check</div><div className="aw-sub">Checks services, ports, DNS, certificates and php-fpm.</div></div><Shown className="aw-btn">Check now</Shown></div></div>
      <h4 className="aw-h2">Setup</h4>
      <div className="aw-card">
        <div className="aw-row"><div className="aw-grow"><div>Setup</div><div className="aw-sub">Runs devid setup in Terminal: system pieces, PHP and the web server</div></div><Shown className="aw-btn">Run setup…</Shown></div>
        <div className="aw-row"><div className="aw-grow"><div>Uninstall Devid</div><div className="aw-sub">Sites stop and the system setup is undone. Your data in ~/.devid is kept.</div></div><Shown className="aw-btn danger-text">Uninstall…</Shown></div>
      </div>
    </>
  );
}

function NewProjectSheet({ s, set, onClose, dialogRef }: Omit<PageProps, 'spot'> & { onClose: () => void; dialogRef: RefObject<HTMLDivElement | null> }) {
  const t = s.tpl, port = TEMPLATE_PORT[t], name = s.npName;
  let issue = '';
  if (!name) issue = 'Type a name.';
  else if (!/^[a-z][a-z0-9-]{0,31}$/.test(name) || name.endsWith('-')) issue = 'Lowercase letters, digits and -, starting with a letter (at most 32).';
  else if (name in SITES) issue = 'A site named ' + name + ' exists already.';
  const opts: { label: string; value: string; tip: string }[] = [];
  if (!port && t !== 'static') opts.push({ label: 'PHP', value: 'Default (8.5)', tip: 'Default follows Devid’s default PHP. A version pins the site to it, as Isolate does.' });
  if (t === 'laravel') opts.push({ label: 'Starter kit', value: 'None', tip: 'Laravel’s starter kits build with Vite+, which needs Node.js 22.18+, 24.11+ or 26+; this Mac has 26.15.1. They come from each kit’s main branch, as Laravel’s installer takes them.' });
  if (t === 'symfony') opts.push({ label: 'Kind', value: 'Web app', tip: 'The web app adds Twig, Doctrine, forms and Mailer (composer require webapp), without Docker files. The skeleton is the bare kernel, with no database layer.' });
  if (t === 'laravel' || t === 'symfony') opts.push({ label: 'Database', value: 'SQLite', tip: 'SQLite needs no server. For the others, Devid makes an account and a database named after the project, writes them to ' + (t === 'symfony' ? '.env.local' : '.env') + (t === 'laravel' ? ' and migrates' : '') + '. A database that is off starts first.' });
  if (t === 'ghost') opts.push({ label: 'Database', value: 'SQLite', tip: 'SQLite needs no server. For MySQL, Devid makes an account and a database named after the project and writes them to config.development.json. Ghost supports MySQL 8.4 only.' });
  else if (port) opts.push({ label: 'Package manager', value: 'npm', tip: 'Installs the packages and runs the dev server. One you do not have, Devid installs first.' });
  if (t === 'wordpress') opts.push({ label: 'Database', value: 'MySQL', tip: 'Devid makes an account and a database named after the project, writes them to wp-config.php. A database that is off starts first.' });
  if (t === 'wordpress') opts.push({ label: 'Sites', value: 'One site', tip: 'One site, or a network of sites with one install. In subfolders: name.test/shop. On subdomains: shop.name.test, which Devid serves with the site’s certificate.' });
  const facts: { t: string; mono?: string }[] = [];
  if (t === 'ghost') facts.push({ t: 'Devid’s Node.js 26.15.1 and your pnpm 12.31.0' }, { t: 'Runs on a free port from ' + port + ', started by the site’s first visit' }, { t: 'You make your account at /ghost, once it runs' });
  else if (port) facts.push({ t: 'Devid’s Node.js 26.15.1 and npm' }, { t: 'Dev server on a free port from ' + port + ', started by the site’s first visit' });
  else if (t === 'wordpress') facts.push({ t: s.dbOn.mysql ? 'MySQL 8.4 runs on port 3306' : 'MySQL is off: Devid starts it first' }, { t: 'A MySQL account and database ', mono: (name || 'name').replace(/-/g, '_') }, { t: 'Admin account admin, with a password shown once' });
  else if (t === 'laravel' || t === 'symfony') facts.push({ t: 'SQLite in the project, no server to run' });
  if (t === 'laravel' && s.npValkey) facts.push({ t: s.dbOn.valkey ? 'Valkey runs on port 6379' : 'Valkey is off: Devid starts it first (port 6379)' });
  if (t === 'laravel' || t === 'symfony' || t === 'ghost') facts.push({ t: 'Mail goes to Devid’s inbox (127.0.0.1:2525)' });
  if (t === 'php' || t === 'static' || t === 'codeigniter') facts.push({ t: 'Opens as soon as it is made' });
  const all = TEMPLATE_GROUPS.flatMap(([, keys]) => keys);
  const [color, path] = LOGOS[t];
  return (
    <div className="aw-dialog np" role="dialog" aria-labelledby="aw-np-t" tabIndex={-1} ref={dialogRef}>
      <div className="np-head"><h4 className="aw-dialog-t" id="aw-np-t">New project</h4><p className="aw-sub">Made with each framework’s own tool, then served at https://name.test.</p></div>
      <div className="np-body">
        <div className="np-list" role="radiogroup" aria-label="Template" onKeyDown={(e) => rove(e, '[role="radio"]', (i) => set({ tpl: all[i] }))}>
          {TEMPLATE_GROUPS.map(([title, keys]) => (
            <Fragment key={title}>
              <div className="np-group">{title}</div>
              {keys.map((k) => (
                <button key={k} className="np-item" type="button" role="radio" aria-checked={k === t} tabIndex={k === t ? 0 : -1} onClick={() => set({ tpl: k })}>
                  <span className="np-logo" aria-hidden="true"><svg viewBox="0 0 24 24"><path d={LOGOS[k][1]} fill={LOGOS[k][0] ?? 'currentColor'} /></svg></span>
                  <span className="aw-grow aw-ellipsis">{TEMPLATE_LABEL[k]}</span>
                </button>
              ))}
            </Fragment>
          ))}
        </div>
        <div className="np-panel">
          <div className="np-tplhead">
            <span className="np-logo lg" aria-hidden="true"><svg viewBox="0 0 24 24"><path d={path} fill={color ?? 'currentColor'} /></svg></span>
            <div style={{ minWidth: 0 }}><div className="aw-strong np-tplname">{TEMPLATE_LABEL[t]}</div><div className="np-tool aw-mono">{TEMPLATE_TOOL[t]}</div></div>
          </div>
          <div className="np-label"><label htmlFor="aw-np-name">Name</label><Tip label="Lowercase letters, digits and -, starting with a letter, at most 32. It names the folder, the site and, with - as _, its database and account." /></div>
          <input className="aw-input np-field aw-mono" id="aw-np-name" type="text" placeholder="shop" value={name} onChange={(e) => set({ npName: e.target.value.toLowerCase() })} aria-invalid={!!(name && issue)} aria-describedby="aw-np-name-h" autoComplete="off" spellCheck={false} />
          <div className={cls('np-hint', name && issue && 'is-err')} id="aw-np-name-h">{name && issue ? issue : 'https://' + (name || 'name') + '.test · ~/Projects/' + (name || 'name')}</div>
          <div className="np-label">Folder<Tip label="A parked folder, where the project is served by its folder’s name, or another folder you choose in Finder, which Devid links." /></div>
          <Shown className="aw-select np-field" aria-label="Folder"><span className="aw-ellipsis">~/Projects (parked)</span><Ico name="down" /></Shown>
          {opts.length > 0 && (
            <div className="np-opts">
              {opts.map((o) => (
                <div key={o.label}>
                  <div className="np-label">{o.label}<Tip label={o.tip} /></div>
                  <Shown className="aw-select np-field" aria-label={o.label}><span className="aw-ellipsis">{o.value}</span><Ico name="down" /></Shown>
                </div>
              ))}
            </div>
          )}
          {t === 'laravel' && (
            <div className="np-check">
              <label><input className="aw-check" type="checkbox" checked={s.npValkey} onChange={() => set((st) => ({ npValkey: !st.npValkey }))} />Use Valkey for the cache, the queue and sessions</label>
              <Tip label="Works like Redis. Devid writes its lines in .env, with names of the project’s own, so two projects never mix. Without it, Laravel keeps all three in the database." />
            </div>
          )}
          <div className="np-facts">
            {facts.map((f) => <div className="np-fact" key={f.t}><Ico name="check" /><span className="aw-grow">{f.t}{f.mono && <span className="aw-mono">{f.mono}</span>}</span></div>)}
          </div>
        </div>
      </div>
      <div className="np-foot">
        <span className="aw-sub aw-grow aw-ellipsis aw-mono np-logpath">The tools’ output goes to ~/.devid/log/new-&lt;name&gt;.log</span>
        <button className="aw-btn" type="button" onClick={onClose}>Cancel</button>
        <Shown className="aw-btn primary" disabled={!!issue}>Create project</Shown>
      </div>
    </div>
  );
}

function ExtensionsDialog({ s, set, onClose, dialogRef }: Omit<PageProps, 'spot'> & { onClose: () => void; dialogRef: RefObject<HTMLDivElement | null> }) {
  const chosen = EXTENSIONS.filter(([name]) => s.extSel[name]).length;
  const flip = (key: Switch) => set((st) => ({ sw: { ...st.sw, [key]: !st.sw[key] } }));
  return (
    <div className="aw-dialog wide" role="dialog" aria-labelledby="aw-ext-t" tabIndex={-1} ref={dialogRef}>
      <h4 className="aw-dialog-t" id="aw-ext-t">PHP {s.ext} extensions</h4>
      <p className="aw-sub">Built-in extensions are always on. Add more from the Devid catalog.</p>
      <div className="aw-tabs-row">
        <div className="aw-seg" role="group" aria-label="Extension view">
          <button type="button" aria-pressed={s.extTab === 'installed'} onClick={() => set({ extTab: 'installed' })}>Installed</button>
          <button type="button" aria-pressed={s.extTab === 'catalog'} onClick={() => set({ extTab: 'catalog' })}>From the catalog</button>
        </div>
      </div>
      {s.extTab === 'catalog' ? (
        <>
          <div className="aw-card">
            {EXTENSIONS.map(([name, about, installed]) => (
              <label className="aw-row" key={name}>
                {!installed && <input className="aw-check" type="checkbox" aria-label={'Select ' + name} checked={!!s.extSel[name]} onChange={() => set((st) => ({ extSel: { ...st.extSel, [name]: !st.extSel[name] } }))} />}
                <div className="aw-grow"><div><span className="aw-mono">{name}</span></div><div className="aw-sub">{about}</div></div>
                {installed && <span className="aw-chip ok">✓ Installed</span>}
              </label>
            ))}
          </div>
          <div className="aw-bar"><div className="aw-grow"></div><Shown className="aw-btn primary" disabled={!chosen}>Install selected ({chosen})</Shown></div>
        </>
      ) : (
        <>
          <div className="aw-section">Shipped with PHP</div>
          <div className="aw-card">
            <div className="aw-row"><div className="aw-grow"><div><span className="aw-mono">xdebug</span></div><div className="aw-sub">Debugger; turn it on only while debugging.</div></div><input className="aw-switch" type="checkbox" role="switch" aria-label="xdebug" checked={s.sw.xdebug} onChange={() => flip('xdebug')} /></div>
            <div className="aw-row"><div className="aw-grow"><div><span className="aw-mono">pcov</span></div><div className="aw-sub">Code coverage for PHPUnit and Pest.</div></div><input className="aw-switch" type="checkbox" role="switch" aria-label="pcov" checked={s.sw.pcov} onChange={() => flip('pcov')} /></div>
          </div>
          <div className="aw-section">From the catalog</div>
          <div className="aw-card"><div className="aw-row"><div className="aw-grow"><div><span className="aw-mono">imagick</span></div><div className="aw-sub">Image processing with ImageMagick</div></div><Shown className="aw-btn danger-text">Remove</Shown></div></div>
        </>
      )}
      <div className="aw-dialog-btns"><button className="aw-btn primary" type="button" onClick={onClose}>Done</button></div>
    </div>
  );
}

export function AppWindowSection() {
  const [s, setS] = useState<State>(INITIAL);
  const set: SetState = useCallback((u) => setS((st) => ({ ...st, ...(typeof u === 'function' ? u(st) : u) })), []);
  const winRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const addRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  // A dialog opened from inside the window takes the focus, and gives it back to its opener when it closes.
  const opener = useRef<HTMLElement | null>(null);
  const focusDialog = useRef(false);
  const prev = useRef({ page: s.page, site: s.site, spotSeq: s.spotSeq });

  const feat = activeFeature(s);
  const cur = FEATURES.find((f) => f.key === feat) ?? FEATURES[0];
  const spot = (key: FeatureKey) => s.spot === key && 'is-spot';
  // A feature's tile keeps the focus; if the visitor then closes New project from inside it, the focus comes back here.
  const pick = (key: FeatureKey, tile: HTMLElement) => {
    opener.current = tile;
    focusDialog.current = false;
    set((st) => ({ ...featureState(key), spot: key, spotSeq: st.spotSeq + 1 }));
  };
  const go = (page: Page) => set({ page, site: null, sheet: false, addMenu: false, ext: null, spot: null, tip: null });

  const showTip = useCallback((a: HTMLElement) => {
    const root = winRef.current;
    if (!root) return;
    const rr = root.getBoundingClientRect(), ra = a.getBoundingClientRect();
    const k = rr.width / root.offsetWidth || 1, W = root.offsetWidth;
    const cx = (ra.left + ra.width / 2 - rr.left) / k, top = (ra.top - rr.top) / k, bottom = (ra.bottom - rr.top) / k;
    const half = Math.min(150, W / 2 - 8);
    const x = Math.round(Math.min(Math.max(cx, half + 8), W - half - 8));
    const above = top > 110;
    setS((st) => ({ ...st, tip: { text: a.getAttribute('aria-label') ?? '', x, y: Math.round(above ? top - 6 : bottom + 6), above } }));
  }, []);
  const hideTip = useCallback(() => setS((st) => (st.tip ? { ...st, tip: null } : st)), []);

  const openDialog = (u: Partial<State>, from: HTMLElement | null) => {
    opener.current = from;
    focusDialog.current = true;
    set({ ...u, addMenu: false, spot: null, tip: null });
  };
  const closeDialog = () => {
    const inside = !!dialogRef.current?.contains(document.activeElement);
    set({ sheet: false, ext: null, tip: null });
    const back = opener.current;
    opener.current = null;
    if (inside && back) requestAnimationFrame(() => back.focus());
  };
  const closeMenu = (refocus: boolean) => {
    set({ addMenu: false });
    if (refocus) addRef.current?.focus();
  };

  // A new page starts at its top; a picked feature scrolls to where it is outlined; Follow keeps a log at its end.
  useIsoLayoutEffect(() => {
    const el = scrollRef.current, p = prev.current;
    if (el && (s.page !== p.page || s.site !== p.site)) el.scrollTop = 0;
    if (el && s.spotSeq !== p.spotSeq) {
      const t = el.querySelector<HTMLElement>('.is-spot');
      if (t) {
        let y = 0;
        for (let n: HTMLElement | null = t; n && n !== el; n = n.offsetParent as HTMLElement | null) y += n.offsetTop;
        el.scrollTop = Math.max(0, y - 28);
      }
    }
    prev.current = { page: s.page, site: s.site, spotSeq: s.spotSeq };
    if (logRef.current && s.follow && s.page === 'logs') logRef.current.scrollTop = logRef.current.scrollHeight;
  });
  useEffect(() => {
    if ((s.sheet || s.ext) && focusDialog.current) {
      focusDialog.current = false;
      dialogRef.current?.focus();
    }
  }, [s.sheet, s.ext]);
  useEffect(() => {
    if (s.addMenu) menuRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
  }, [s.addMenu]);

  const detail = s.page === 'sites' && s.site ? s.site : null;
  const unread = MAILS.filter((m) => !s.read[m.id]).length;
  const dbRunning = DB_ORDER.filter((e) => s.dbOn[e]).length;
  const overlayKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      closeDialog();
    }
  };
  const overlayClick = (e: MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) closeDialog();
  };
  const menuKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape' || e.key === 'Tab') {
      e.preventDefault();
      closeMenu(true);
    } else rove(e, '[role="menuitem"]');
  };
  const pageProps = { s, set, spot };

  return (
    <section id="app" className="fx-sec" aria-labelledby="app-window-title">
      <div className="fx-in">
        <div className="fx-head">
          <span className="fx-eyebrow">The desktop app · macOS, Windows, Linux</span>
          <h2 id="app-window-title" className="fx-h2">Everything Devid runs, in one window</h2>
          <p className="fx-lede">Pick a feature to see where it lives. The window is clickable too.</p>
        </div>

        <div className="fx-split">
          <div className="fx-list" role="group" aria-label="Features">
            {FEATURES.map((f) => {
              const active = f.key === feat;
              return (
                <div key={f.key} className={cls('fx-item', active && 'is-active')}>
                  <button className="fx-pick" type="button" aria-pressed={active} aria-controls="aw-window" onClick={(e) => pick(f.key, e.currentTarget)}>
                    <span className="fx-name">{f.name}</span>
                    <span className="fx-line">{f.line}</span>
                  </button>
                  {active && f.cli && <code className="fx-cli"><span className="fx-p" aria-hidden="true">❯</span><span>{f.cli}</span></code>}
                  {active && !f.cli && <span className="fx-cli-note">{f.note}</span>}
                </div>
              );
            })}
          </div>

          <div className="fx-stage">
            <TipContext.Provider value={{ show: showTip, hide: hideTip, current: s.tip?.text ?? null }}>
              <div id="aw-window" className="aw" role="group" aria-label="Devid, the desktop app: a working preview" ref={winRef}>
                <div className="aw-lights" aria-hidden="true"><span style={{ background: '#FF5F57' }}></span><span style={{ background: '#FEBC2E' }}></span><span style={{ background: '#28C840' }}></span></div>
                <div className="aw-app" inert={s.sheet || !!s.ext}>
                  <aside className="aw-side" aria-label="Devid sidebar">
                    <div className="aw-lightspace"></div>
                    <nav aria-label="Sections">
                      {NAV.map(([page, icon]) => (
                        <button key={page} type="button" className={cls('aw-nav', s.page === page && 'is-active', page === 'mail' && 'is-mail', page === 'databases' && 'is-db')} aria-current={s.page === page ? 'page' : undefined} onClick={() => go(page)}>
                          <Ico name={icon} /><span className="aw-grow">{PAGE_TITLE[page]}</span>
                          {page === 'sites' && <span className="aw-chip">{SITE_ORDER.length}</span>}
                          {page === 'php' && <span className="aw-chip">{DEFAULT_PHP}</span>}
                          {page === 'node' && <span className="aw-chip">{DEFAULT_NODE}</span>}
                          {page === 'mail' && unread > 0 && <span className="aw-chip" aria-label={unread + ' unread message' + (unread === 1 ? '' : 's')}>{unread}</span>}
                          {page === 'databases' && dbRunning > 0 && <span className="aw-chip" aria-label={dbRunning + ' database' + (dbRunning === 1 ? '' : 's') + ' running'}>{dbRunning}</span>}
                        </button>
                      ))}
                    </nav>
                    <div className="aw-statuscard">
                      <div className="aw-statusline">
                        <span className="aw-dot ok"></span>
                        <div className="aw-grow"><div className="aw-strong">nginx</div><div className="aw-sub">Running · PHP {DEFAULT_PHP}</div></div>
                        <Shown className="aw-btn ghost icon" aria-label="Devid menu"><Ico name="more" /></Shown>
                      </div>
                      <div className="aw-statusbtns"><Shown className="aw-btn">Restart</Shown><Shown className="aw-btn">Stop all</Shown></div>
                    </div>
                  </aside>

                  <div className="aw-main">
                    <div className="aw-toolbar">
                      {detail && <div className="aw-tools"><button className="aw-btn ghost icon" type="button" aria-label="Back to Sites" title="Back to Sites" onClick={() => set({ site: null, addMenu: false, spot: null, tip: null })}><Ico name="back" /></button></div>}
                      <div className="aw-grow">
                        <h3 className="aw-title">{detail ? SITES[detail].host : PAGE_TITLE[s.page]}</h3>
                        <div className={cls('aw-sub aw-ellipsis', !detail && s.page !== 'mail' && 'aw-pagesub')}>{detail ? SITES[detail].path + ' · ' + SITES[detail].type : PAGE_SUBTITLE[s.page]}</div>
                      </div>
                      <div className="aw-tools">
                        {s.page === 'sites' && !detail && <button className="aw-btn ghost icon" type="button" aria-label="Add a site" title="Add a site" aria-haspopup="menu" aria-expanded={s.addMenu} ref={addRef} onClick={() => set({ addMenu: !s.addMenu, tip: null })}><Ico name="plus" /></button>}
                        {detail && <Shown className="aw-btn aw-wide" title={'Open https://' + SITES[detail].host}>Open in browser</Shown>}
                        {s.page === 'mail' && <><Shown className="aw-btn aw-wide">Send test email</Shown><Shown className="aw-btn ghost icon" aria-label="More mail actions"><Ico name="more" /></Shown></>}
                      </div>
                    </div>

                    <div className={cls('aw-scroll', (s.page === 'mail' || s.page === 'logs') && 'is-panes')} ref={scrollRef}>
                      <div className="aw-wrap">
                        {s.page === 'sites' && !detail && <SitesPage {...pageProps} />}
                        {detail && <SiteDetail {...pageProps} k={detail} />}
                        {s.page === 'php' && <PhpPage spot={spot} openExt={(v, from) => openDialog({ ext: v, extTab: 'catalog', extSel: {} }, from)} />}
                        {s.page === 'node' && <NodePage spot={spot} />}
                        {s.page === 'server' && <ServerPage spot={spot} />}
                        {s.page === 'mail' && <MailPage s={s} set={set} />}
                        {s.page === 'databases' && <DatabasesPage {...pageProps} />}
                        {s.page === 'logs' && <LogsPage s={s} set={set} logRef={logRef} />}
                        {s.page === 'settings' && <SettingsPage {...pageProps} />}
                      </div>
                    </div>
                  </div>
                </div>

                {s.addMenu && (
                  <>
                    <div className="aw-catch" onClick={() => closeMenu(false)}></div>
                    <div className="aw-menu" role="menu" aria-label="Add a site" style={{ top: 46, right: 14 }} ref={menuRef} onKeyDown={menuKey}>
                      <button className="aw-mi" type="button" role="menuitem" tabIndex={-1} onClick={() => openDialog({ sheet: true, tpl: 'laravel' }, addRef.current)}><span className="aw-ellipsis">New project…</span><span className="aw-kbd">⌘N</span></button>
                      <button className="aw-mi" type="button" role="menuitem" tabIndex={-1} onClick={() => closeMenu(true)}><span className="aw-ellipsis">Link a folder…</span></button>
                    </div>
                  </>
                )}

                {s.sheet && (
                  <div className="aw-overlay" onClick={overlayClick} onKeyDown={overlayKey}>
                    <NewProjectSheet s={s} set={set} onClose={closeDialog} dialogRef={dialogRef} />
                  </div>
                )}
                {s.ext && (
                  <div className="aw-overlay" onClick={overlayClick} onKeyDown={overlayKey}>
                    <ExtensionsDialog s={s} set={set} onClose={closeDialog} dialogRef={dialogRef} />
                  </div>
                )}

                {s.tip && <div className="aw-tooltip" role="tooltip" style={{ left: s.tip.x, top: s.tip.y, transform: s.tip.above ? 'translate(-50%, -100%)' : 'translate(-50%, 0)' }}>{s.tip.text}</div>}
              </div>
            </TipContext.Provider>
          </div>

          <div className="fx-caption" aria-live="polite">
            <p className="fx-cap"><span className="fx-name">{cur.name}</span><span className="fx-line">{cur.line}</span></p>
            {cur.cli ? <code className="fx-cli"><span className="fx-p" aria-hidden="true">❯</span><span>{cur.cli}</span></code> : <span className="fx-cli-note">{cur.note}</span>}
          </div>

          <div className="fx-note">
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="1.8" y="2.5" width="12.4" height="11" rx="1.6" /><path d="m4.6 6.2 2 1.8-2 1.8M8.4 10.2h3" /></svg>
            <div className="fx-note-txt"><span className="fx-note-t">CLI and TUI</span><span className="fx-note-d">The TUI has the same eight pages, and every action is a CLI command too. Both run on macOS, Windows and Linux.</span></div>
            <code className="fx-cli"><span className="fx-p" aria-hidden="true">❯</span><span>devid tui</span></code>
          </div>
        </div>
      </div>
    </section>
  );
}
