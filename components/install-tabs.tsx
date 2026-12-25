'use client';
import { useId, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from 'react';
import Link from 'next/link';
import { InstallCommand } from '@/components/install-command';

// The landing page's install section: one tab per system, each with its command. Styles: the dv-install classes in app/global.css.
const CLI_COMMAND = 'curl -fsSL https://github.com/hadziqmtqn/devid-binaries/releases/download/devid-latest/install.sh | sh';
const GUI_COMMAND = `${CLI_COMMAND} -s -- --gui`;
const PS_COMMAND = 'irm https://github.com/hadziqmtqn/devid-binaries/releases/download/devid-latest/install.ps1';

type Platform = 'macos' | 'windows' | 'ubuntu' | 'arch';

// `more` is left out on phones, so that every tab fits on one row.
const TABS: { id: Platform; label: string; more?: string }[] = [
  { id: 'macos', label: 'macOS' },
  { id: 'windows', label: 'Windows' },
  { id: 'ubuntu', label: 'Ubuntu' },
  { id: 'arch', label: 'Arch', more: ' / CachyOS' },
];

// Every tab asks whether to install the desktop app; all of them keep the same answer.
type Choice = 'app' | 'cli';
const CHOICES: { id: Choice; label: string; copyLabel: string }[] = [
  { id: 'app', label: 'With the desktop app', copyLabel: 'Copy the install command with the desktop app' },
  { id: 'cli', label: 'CLI and TUI only', copyLabel: 'Copy the install command without the app' },
];
const MAC: Record<Choice, string> = { app: GUI_COMMAND, cli: CLI_COMMAND };
const WINDOWS: Record<Choice, string> = { app: `& ([scriptblock]::Create((${PS_COMMAND}))) --gui`, cli: `${PS_COMMAND} | iex` };
const UBUNTU: Record<Choice, string> = { app: `sudo apt install curl libnss3-tools && ${GUI_COMMAND}`, cli: `sudo apt install curl libnss3-tools && ${CLI_COMMAND}` };
// The app needs WebKitGTK, which Ubuntu's desktop has and Arch's does not. -Syu, since -S fails on old package lists.
const ARCH: Record<Choice, string> = { app: `sudo pacman -Syu --needed curl nss nftables webkit2gtk-4.1 && ${GUI_COMMAND}`, cli: `sudo pacman -S --needed curl nss nftables && ${CLI_COMMAND}` };

// A Windows browser starts on its own tab, and a Linux one on Ubuntu's, since browsers do not name the distribution.
// Everything else, phones included, starts on macOS, as does the static HTML until the page hydrates.
const noSubscribe = () => () => {};
function detectPlatform(): Platform | null {
  const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
  if (/Android|CrOS/i.test(nav.userAgent)) return null;
  const platform = nav.userAgentData?.platform || nav.platform;
  if (/^win/i.test(platform)) return 'windows';
  return /linux/i.test(platform) ? 'ubuntu' : null;
}

function Panel({ base, platform, active, children }: { base: string; platform: Platform; active: Platform; children: ReactNode }) {
  return (
    <div role="tabpanel" id={`${base}-panel-${platform}`} aria-labelledby={`${base}-tab-${platform}`} tabIndex={0} className="dv-tabpanel" data-active={platform === active}>
      {children}
    </div>
  );
}

function ChoiceGroup({ name, choice, onChoose }: { name: string; choice: Choice; onChoose: (choice: Choice) => void }) {
  return (
    <div role="radiogroup" aria-label="What to install" className="dv-choice">
      {CHOICES.map((c) => (
        <label key={c.id} className="dv-choice-opt">
          <input type="radio" name={name} value={c.id} checked={choice === c.id} onChange={() => onChoose(c.id)} className="sr-only" />
          <span>{c.label}</span>
        </label>
      ))}
    </div>
  );
}

export function InstallTabs() {
  const id = useId();
  const detected = useSyncExternalStore(noSubscribe, detectPlatform, () => null);
  const [chosen, setChosen] = useState<Platform | null>(null);
  const [choice, setChoice] = useState<Choice>('app');
  const active = chosen ?? detected ?? 'macos';
  const { copyLabel } = CHOICES.find((c) => c.id === choice)!;

  // The ARIA tabs pattern: arrow keys, Home and End move to a tab and select it; Tab goes on to the panel.
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const tabs = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
    const i = tabs.indexOf(e.target as HTMLButtonElement);
    let next: number;
    switch (e.key) {
      case 'ArrowRight': next = (i + 1) % tabs.length; break;
      case 'ArrowLeft': next = (i - 1 + tabs.length) % tabs.length; break;
      case 'Home': next = 0; break;
      case 'End': next = tabs.length - 1; break;
      default: return;
    }
    e.preventDefault();
    setChosen(TABS[next].id);
    tabs[next].focus();
  };

  return (
    <div className="dv-install">
      <div role="tablist" aria-label="Operating system" className="dv-tablist" onKeyDown={onKeyDown}>
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" id={`${id}-tab-${t.id}`} aria-controls={`${id}-panel-${t.id}`} aria-selected={t.id === active} tabIndex={t.id === active ? 0 : -1} className="dv-tab" onClick={() => setChosen(t.id)}>
            {t.label}
            {t.more && <span className="dv-tab-more">{t.more}</span>}
          </button>
        ))}
      </div>
      <div className="dv-tabpanels">
        <Panel base={id} platform="macos" active={active}>
          <ChoiceGroup name={`${id}-macos`} choice={choice} onChoose={setChoice} />
          <InstallCommand key={choice} command={MAC[choice]} copyLabel={copyLabel} />
        </Panel>
        <Panel base={id} platform="windows" active={active}>
          <div className="dv-install-head">
            <ChoiceGroup name={`${id}-windows`} choice={choice} onChoose={setChoice} />
            <p className="dv-install-note">
              <span>Windows 11 on x64, with <Link href="/docs/windows#smart-app-control">Smart App Control</Link> off.</span>
            </p>
          </div>
          <InstallCommand key={choice} command={WINDOWS[choice]} copyLabel={copyLabel} prompt="PS>" />
        </Panel>
        <Panel base={id} platform="ubuntu" active={active}>
          <div className="dv-install-head">
            <ChoiceGroup name={`${id}-ubuntu`} choice={choice} onChoose={setChoice} />
            <p className="dv-install-note">Ubuntu 24.04 and 26.04 on x86_64.</p>
          </div>
          <InstallCommand key={choice} command={UBUNTU[choice]} copyLabel={copyLabel} />
        </Panel>
        <Panel base={id} platform="arch" active={active}>
          <div className="dv-install-head">
            <ChoiceGroup name={`${id}-arch`} choice={choice} onChoose={setChoice} />
            <p className="dv-install-note">Arch Linux and the distributions built on it, on x86_64.</p>
          </div>
          <InstallCommand key={choice} command={ARCH[choice]} copyLabel={copyLabel} />
        </Panel>
      </div>
    </div>
  );
}
