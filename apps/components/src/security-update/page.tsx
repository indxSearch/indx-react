import { useState } from 'react';
import { Alert, AlertDescription, AlertTitle, Button, Chip, Popover, SegmentedControl, Tabs } from '@indxsearch/systm';
import { Bell, Database, External_link, Indx, Observr, Shield, Update, User, Users } from '@indxsearch/pixl';
import styles from './page.module.css';

// A mockup: how the console tells an instance's admins of a severe security update (Nov 2026).
// Today a security release is a notice in the bell, an email, and a line at the foot of the
// Admin side column in full ink rather than muted: easy to miss for an admin who works on a
// team's datasets and never opens Admin. A severe one should be seen on every page until it is
// installed. The release notes would mark it (a "Security (severe)" heading); the instance's
// update check already reads them. Nothing here talks to a server.

type Variant = 'today' | 'strip' | 'alert' | 'header';
type Edition = 'self' | 'managed';
type Page = 'team' | 'admin';

const VARIANTS: { value: Variant; label: string; about: string }[] = [
  { value: 'today', label: 'Today', about: 'The bell has the notice, the admins get an email, and the foot of the Admin column says "Security update 2.0.2" in full ink. A team page shows nothing.' },
  { value: 'strip', label: 'A: Strip under the header', about: 'One line across the whole window, under the header, on every page an instance admin opens: in inverted ink, so it is the loudest thing on the page without red. It can be hidden for a day, never for good: it goes when the instance runs the fix.' },
  { value: 'alert', label: 'B: Alert above the content', about: 'The systm Alert, destructive, at the top of the content on every page an instance admin opens. It belongs to the page rather than the window, and pushes the page down.' },
  { value: 'header', label: 'C: In the header', about: 'A signal chip beside Admin in the header, on every page, opening a popover with what to do. The quietest of the three that is always there; it takes no room from the page.' },
];

const RUNS = '2.0.0';
const FIX = '2.0.2';
const RELEASE = 'https://github.com/indxSearch/Indx/releases/tag/v2.0.2';

/** What to do, by edition: a Managed install updates from Settings > Version with one button; a
 *  self-hosted one is installed however it was installed, so it gets the release. */
function Actions({ edition, inverted }: { edition: Edition; inverted?: boolean }) {
  const cls = inverted ? styles.onInk : undefined;
  return edition === 'managed' ? (
    <>
      <Button variant={inverted ? 'secondary' : 'primary'} size="micro" iconLeft={<Update />}>Update to {FIX}</Button>
      <Button variant="ghost" size="micro" className={cls} iconLeft={<External_link />}>What changed</Button>
    </>
  ) : (
    <>
      <Button variant={inverted ? 'secondary' : 'primary'} size="micro" iconLeft={<External_link />}>Get {FIX}</Button>
      <Button variant="ghost" size="micro" className={cls}>How to update</Button>
    </>
  );
}

const sentence = (edition: Edition) =>
  `Indx ${FIX} fixes a severe security issue. This instance runs ${RUNS}. ` +
  (edition === 'managed' ? 'Updating takes a few minutes, and a backup is taken first.' : 'Install it the way this instance was installed; the data stays.');

function Strip({ edition, onHide }: { edition: Edition; onHide: () => void }) {
  return (
    <div className={styles.strip} role="alert">
      <Shield size={16} color="currentColor" />
      <span className={styles.stripText}><strong>Security update {FIX}</strong> <span className={styles.stripMuted}>{sentence(edition)}</span></span>
      <span className={styles.stripActions}>
        <Actions edition={edition} inverted />
        <Button variant="ghost" size="micro" className={styles.onInk} onClick={onHide}>Hide until tomorrow</Button>
      </span>
    </div>
  );
}

function PageAlert({ edition }: { edition: Edition }) {
  return (
    <Alert variant="destructive" icon={<Shield size={16} color="currentColor" />}>
      <AlertTitle>Security update {FIX}: install it now</AlertTitle>
      <AlertDescription>
        <p>{sentence(edition)}</p>
        <div className={styles.alertActions}><Actions edition={edition} /></div>
      </AlertDescription>
    </Alert>
  );
}

function HeaderChip({ edition }: { edition: Edition }) {
  return (
    <Popover align="end" trigger={
      <button type="button" className={styles.headerChip}><Shield size={14} color="currentColor" /> Security update</button>
    }>
      <div className={styles.popover}>
        <strong className={styles.popoverTitle}>Indx {FIX} fixes a severe security issue</strong>
        <p className={styles.popoverText}>This instance runs {RUNS}. {edition === 'managed' ? 'Updating takes a few minutes, and a backup is taken first.' : 'Install it the way this instance was installed; the data stays.'}</p>
        <div className={styles.alertActions}><Actions edition={edition} /></div>
      </div>
    </Popover>
  );
}

const ADMIN_GROUPS = [{ title: 'Admin', items: ['Overview', 'Users', 'Teams', 'Datasets', 'License', 'Settings'] }];
const TEAM_GROUPS = [{ title: 'Team', items: ['Datasets', 'Observr', 'Manage team'] }];

function Column({ page, admin }: { page: Page; admin: boolean }) {
  const groups = page === 'admin' ? ADMIN_GROUPS : TEAM_GROUPS;
  const active = page === 'admin' ? 'Overview' : 'Datasets';
  return (
    <nav className={styles.column} aria-label="Sections">
      {groups.map(g => (
        <div key={g.title} className={styles.group}>
          <div className={styles.groupTitle}>{g.title}</div>
          {g.items.map(i => (
            <Button key={i} variant={i === active ? 'primary' : 'ghost'} size="micro" className={styles.item} iconLeft={<Database />}>{i}</Button>
          ))}
        </div>
      ))}
      {/* The line that exists today, on Admin pages only. Kept in every variant. */}
      {page === 'admin' && admin && (
        <div className={styles.foot}>
          <Button variant="ghost" size="micro" className={styles.footSecurity} iconLeft={<Update />}>Security update {FIX}</Button>
        </div>
      )}
    </nav>
  );
}

function Content({ page }: { page: Page }) {
  return page === 'team' ? (
    <>
      <div className={styles.titleRow}>
        <h2 className={styles.title}>Datasets</h2>
        <Button variant="primary" size="micro">New dataset</Button>
      </div>
      <div className={styles.cards}>
        {['products', 'reviews', 'stores'].map(n => (
          <div key={n} className={styles.card}>
            <span className={styles.cardHead}><Database size={14} color="currentColor" /> {n}</span>
            <div className={styles.cardBars}><div className={styles.bar} style={{ width: '70%' }} /><div className={styles.bar} style={{ width: '50%' }} /></div>
            <span className={styles.cardFoot}><Chip color="var(--CTeal)" textColor="#080809">Ready</Chip><span>801 documents</span></span>
          </div>
        ))}
      </div>
    </>
  ) : (
    <>
      <h2 className={styles.title}>Overview</h2>
      <div className={styles.placeholder}>
        <div className={styles.bar} style={{ width: '62%' }} />
        <div className={styles.bar} style={{ width: '48%' }} />
        <div className={styles.block} />
      </div>
    </>
  );
}

/** One console page in a frame, with the variant's notice where it goes. */
function Frame({ variant, edition, page, admin }: { variant: Variant; edition: Edition; page: Page; admin: boolean }) {
  const [hidden, setHidden] = useState(false);
  const show = admin && !hidden;
  return (
    <div className={styles.frame}>
      <div className={styles.frameLabel}>{page === 'team' ? 'A team page' : 'Admin'}</div>
      <header className={styles.header}>
        <div className={styles.brand}><Button variant="ghost" size="micro" iconLeft={<Indx />} aria-label="Indx" /></div>
        <div className={styles.headerMain}>
          <span className={styles.crumb}>{page === 'team' ? 'Acme' : 'Admin'}</span>
          <div className={styles.right}>
            {variant === 'header' && admin && <HeaderChip edition={edition} />}
            {admin && <Button variant="ghost" size="micro" iconLeft={<Shield />}>Admin</Button>}
            <span className={styles.bellWrap}>
              <Button variant="ghost" size="micro" iconLeft={<Bell />} aria-label="Notifications" />
              {admin && <span className={styles.bellDot} />}
            </span>
            <Button variant="ghost" size="micro" iconLeft={<User />}>{admin ? 'anders' : 'kari'}</Button>
            <Button variant="ghost" size="micro" iconLeft={<Observr />} aria-label="Agent" />
          </div>
        </div>
      </header>
      {variant === 'strip' && show && <Strip edition={edition} onHide={() => setHidden(true)} />}
      <div className={styles.body}>
        <Column page={page} admin={admin} />
        <main className={styles.content}>
          {variant === 'alert' && show && <PageAlert edition={edition} />}
          <Content page={page} />
        </main>
      </div>
    </div>
  );
}

export default function SecurityUpdateMockup() {
  const [variant, setVariant] = useState<Variant>(() => {
    const v = new URLSearchParams(window.location.search).get('variant');
    return VARIANTS.some(x => x.value === v) ? (v as Variant) : 'strip';
  });
  const choose = (v: string) => {
    setVariant(v as Variant);
    const url = new URL(window.location.href);
    url.searchParams.set('variant', v);
    window.history.replaceState(null, '', url);
  };
  const [edition, setEdition] = useState<Edition>('self');
  const [viewer, setViewer] = useState<'admin' | 'member'>('admin');
  const v = VARIANTS.find(x => x.value === variant)!;
  const admin = viewer === 'admin';

  return (
    <main className={styles.main}>
      <div className={styles.section}>
        <h1 className={styles.pageTitle}>Severe security update</h1>
        <p className={styles.desc}>
          How the console tells an instance's admins that a release fixes a severe security issue, so it is seen on every
          page until the instance runs the fix, not only in the bell and on Admin. Only instance admins see it: they are
          the ones who can update. Each variant is shown on a team's page and on Admin.
        </p>
      </div>
      <Tabs value={variant} onValueChange={choose} items={VARIANTS.map(x => ({ label: x.label, value: x.value }))} />
      <p className={styles.note}>{v.about}</p>
      <div className={styles.controls}>
        <span className={styles.faint}>Instance</span>
        <SegmentedControl size="micro" aria-label="Instance" value={edition} onChange={setEdition}
          items={[{ value: 'self', label: 'Self-hosted' }, { value: 'managed', label: 'Managed App' }]} />
        <span className={styles.faint}>Signed in as</span>
        <SegmentedControl size="micro" aria-label="Viewer" value={viewer} onChange={setViewer}
          items={[{ value: 'admin', label: 'Instance admin' }, { value: 'member', label: 'Team member' }]} />
      </div>
      <div className={styles.pair}>
        <Frame key={`${variant}-team`} variant={variant} edition={edition} page="team" admin={admin} />
        <Frame key={`${variant}-admin`} variant={variant} edition={edition} page="admin" admin={admin} />
      </div>
      <p className={styles.note}>
        The release notes mark the release: a "Security" heading is a security update as today, "Security (severe)" a
        severe one. The bell and the email stay as they are in every variant. Release: <a href={RELEASE} className={styles.link}>v{FIX}</a> (made up).
      </p>
    </main>
  );
}
