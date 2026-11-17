import { useState, type ReactNode } from 'react';
import { Button, Chip, Disclosure, InputField, SaveBar, SegmentedControl, ToggleSwitch, Tooltip } from '@indxsearch/systm';
import { ArrowRight, Delete, Equal, Plus } from '@indxsearch/pixl';
import styles from './page.module.css';

// A mockup: how text is read before it is matched, as from > to rows (Nov 2026, for 6.0). Two
// tables, as the library has them (TextNormalizer): the replacements, strings in their order
// (StringReplacer, a field's own as FieldProxy.TextRules), and the folds, one letter to another
// (CharReplacer), which may be one-way: both forms stay searchable. Two places: a field
// profile (the field's own replacements, before the dataset's) and the dataset's query
// parameters (the replacements and the folds of every field). Nothing talks to a server.
//
// What the library takes today, so the mockup does not promise more than it says:
//  - a field's own replacements, each with KeepOriginal: yes (FieldProxy.TextRules).
//  - a field's own folds: no, a field keeps the engine's.
//  - the dataset's replacements and folds: in the library (ConfigurationParameters), but the
//    server builds every dataset with the default; it would keep them per dataset.
//  - one-way: one switch for the whole fold table (CharReplacer.OneWayMode). Variant B's arrow
//    per row needs the library to take it per fold.

interface Replacement { id: number; from: string; to: string; keepOriginal: boolean; }
interface Fold { id: number; from: string; to: string; oneWay: boolean; }

type Scope = 'profile' | 'dataset';
/** A: rows, the direction one switch for the list. B: rows, the arrow of each row is the
 *  direction. C: chips, for a list that is long, with one row to add. */
type Variant = 'rows' | 'arrows' | 'chips';

const PROFILE_RULES: Replacement[] = [
  { id: 1, from: '-', to: '', keepOriginal: true },
  { id: 2, from: ' ', to: '', keepOriginal: true },
];
const DATASET_RULES: Replacement[] = [
  { id: 1, from: '&', to: ' og ', keepOriginal: false },
  { id: 2, from: 'nr.', to: 'nummer ', keepOriginal: false },
];
const DATASET_FOLDS: Fold[] = [
  { id: 1, from: 'å', to: 'a', oneWay: true },
  { id: 2, from: 'ø', to: 'o', oneWay: true },
  { id: 3, from: 'æ', to: 'a', oneWay: true },
  { id: 4, from: 'é', to: 'e', oneWay: false },
  { id: 5, from: 'ü', to: 'u', oneWay: false },
];
/** A sample of what Indx does before any of this, shown and not edited. */
const BUILT_IN = ['– → -', '’ → \'', '“ → "', 'no-break space → space', 'ﬁ → fi', 'ñ → n', 'ç → c', 'š → s'];

const HELP = {
  replacements: 'Strings replaced before the text is indexed and before a search is read, in this order: a later row sees what an earlier one made. Written in small letters, since the text is lower-cased first. An empty To removes the string.',
  keepOriginal: 'The text is indexed both with this row and without it, so either way of writing finds the record: 978-82-05-53315-8 and 9788205533158, and a part such as 53315.',
  folds: 'One letter read as another. One-way: both are kept, so "gra" finds grå and gra, and "grå" still means grå. Both ways: they are one letter, so "grå" and "gra" are the same search, in less memory.',
};

const show = (s: string) => s === ' ' ? 'space' : s === '' ? 'nothing' : s;
const words = (s: string) => s.split(/[\s-]+/).filter(Boolean);
const applyRules = (text: string, rules: Replacement[]) => rules.reduce((t, r) => r.from ? t.split(r.from).join(r.to) : t, text);
const applyFolds = (text: string, folds: Fold[]) => folds.reduce((t, f) => f.from ? t.split(f.from).join(f.to) : t, text);

/** The forms the index holds of a text: with every row, without the rows whose original is
 *  kept, and each of those with every fold and with the both-ways folds alone. */
function indexedForms(text: string, rules: Replacement[], folds: Fold[]) {
  const lower = text.toLowerCase();
  const ruled = [applyRules(lower, rules)];
  if (rules.some(r => r.keepOriginal)) ruled.push(applyRules(lower, rules.filter(r => !r.keepOriginal)));
  const forms = new Set<string>();
  for (const r of ruled) {
    forms.add(applyFolds(r, folds));
    forms.add(applyFolds(r, folds.filter(f => !f.oneWay)));
  }
  return [...forms];
}

/** A search is read without the kept rows and with the both-ways folds; a one-way letter typed
 *  stays as typed. It finds the text when every word is a word of one of the forms. */
function finds(query: string, forms: string[], rules: Replacement[], folds: Fold[]) {
  const read = applyFolds(applyRules(query.toLowerCase(), rules.filter(r => !r.keepOriginal)), folds.filter(f => !f.oneWay));
  const held = new Set(forms.flatMap(words));
  const asked = words(read);
  return asked.length > 0 && asked.every(w => held.has(w));
}

function Hinted({ text, children }: { text: string; children: ReactNode }) {
  return <Tooltip content={text}><span className={styles.hinted} tabIndex={0}>{children}</span></Tooltip>;
}

/** The sign between From and To: an arrow for one-way, an equals sign for both ways. A button
 *  where the row owns its direction (variant B), a sign where the list does. */
function Direction({ oneWay, onToggle, label }: { oneWay: boolean; onToggle?: () => void; label: string }) {
  const icon = oneWay ? <ArrowRight size={14} color="currentColor" /> : <Equal size={14} color="currentColor" />;
  const title = oneWay ? 'One-way: both letters are kept' : 'Both ways: one letter';
  return onToggle
    ? <Button variant="ghost" size="micro" iconLeft={icon} aria-label={`${label}: ${title}`} title={title} onClick={onToggle} />
    : <span className={styles.sign} title={title}>{icon}</span>;
}

/** The replacements, a row each: From, the arrow, To, whether the original is kept, delete. */
function ReplacementRows({ rows, onChange, keepOriginal }: { rows: Replacement[]; onChange: (r: Replacement[]) => void; keepOriginal: boolean }) {
  const set = (id: number, change: Partial<Replacement>) => onChange(rows.map(r => r.id === id ? { ...r, ...change } : r));
  return (
    <div className={styles.rows}>
      <div className={`${styles.row} ${styles.head}`}>
        <span>From</span><span /><span>To</span>
        {keepOriginal && <span><Hinted text={HELP.keepOriginal}>Keep original</Hinted></span>}
        <span />
      </div>
      {rows.map((r, i) => (
        <div key={r.id} className={styles.row}>
          <InputField className={styles.mono} aria-label={`Row ${i + 1}: from`} value={r.from} placeholder="text" onChange={e => set(r.id, { from: e.target.value.toLowerCase() })} />
          <span className={styles.sign}><ArrowRight size={14} color="currentColor" /></span>
          <InputField className={styles.mono} aria-label={`Row ${i + 1}: to`} value={r.to} placeholder="nothing: it is removed" onChange={e => set(r.id, { to: e.target.value.toLowerCase() })} />
          {keepOriginal && <ToggleSwitch aria-label={`Row ${i + 1}: keep original`} checked={r.keepOriginal} onChange={v => set(r.id, { keepOriginal: v })} />}
          <Button variant="ghost" size="micro" iconLeft={<Delete />} aria-label={`Delete row ${i + 1}`} onClick={() => onChange(rows.filter(x => x.id !== r.id))} />
        </div>
      ))}
      <div>
        <Button variant="ghost" size="micro" iconLeft={<Plus />}
          onClick={() => onChange([...rows, { id: Math.max(0, ...rows.map(r => r.id)) + 1, from: '', to: '', keepOriginal: false }])}>Add replacement</Button>
      </div>
    </div>
  );
}

/** The folds. A and B are rows; C is chips with one row to add. */
function Folds({ folds, onChange, variant }: { folds: Fold[]; onChange: (f: Fold[]) => void; variant: Variant }) {
  const [draft, setDraft] = useState({ from: '', to: '' });
  const allOneWay = folds.every(f => f.oneWay);
  const set = (id: number, change: Partial<Fold>) => onChange(folds.map(f => f.id === id ? { ...f, ...change } : f));
  const add = (from: string, to: string) => onChange([...folds, { id: Math.max(0, ...folds.map(f => f.id)) + 1, from, to, oneWay: variant === 'arrows' ? true : allOneWay }]);

  return (
    <div className={styles.rows}>
      {/* A and C: the direction is the list's, as the library has it today. */}
      {variant !== 'arrows' && (
        <div className={styles.toggleRow}>
          <div>
            <div className={styles.toggleLabel}>One-way</div>
            <div className={styles.hint}>{allOneWay ? 'Both letters are kept: "gra" finds grå, and "grå" still means grå.' : 'One letter: "grå" and "gra" are the same search.'}</div>
          </div>
          <ToggleSwitch aria-label="One-way" checked={allOneWay} onChange={v => onChange(folds.map(f => ({ ...f, oneWay: v })))} />
        </div>
      )}

      {variant === 'chips' ? (
        <>
          <div className={styles.chips}>
            {folds.map(f => (
              <span key={f.id} className={styles.foldChip}>
                <span className={styles.mono}>{f.from}</span>
                <Direction oneWay={f.oneWay} label={f.from} />
                <span className={styles.mono}>{f.to}</span>
                <Button variant="ghost" size="micro" iconLeft={<Delete />} aria-label={`Delete ${f.from}`} onClick={() => onChange(folds.filter(x => x.id !== f.id))} />
              </span>
            ))}
          </div>
          <div className={`${styles.row} ${styles.foldRow}`}>
            <InputField className={styles.mono} aria-label="New fold: from" value={draft.from} maxLength={1} placeholder="ä" onChange={e => setDraft({ ...draft, from: e.target.value.toLowerCase() })} />
            <Direction oneWay={allOneWay} label="New fold" />
            <InputField className={styles.mono} aria-label="New fold: to" value={draft.to} maxLength={1} placeholder="a" onChange={e => setDraft({ ...draft, to: e.target.value.toLowerCase() })} />
            <Button variant="secondary" size="micro" iconLeft={<Plus />} disabled={!draft.from || !draft.to}
              onClick={() => { add(draft.from, draft.to); setDraft({ from: '', to: '' }); }}>Add</Button>
          </div>
        </>
      ) : (
        <>
          <div className={`${styles.row} ${styles.foldRow} ${styles.head}`}><span>Letter</span><span /><span>Read as</span><span /></div>
          {folds.map(f => (
            <div key={f.id} className={`${styles.row} ${styles.foldRow}`}>
              <InputField className={styles.mono} aria-label={`${f.from || 'New'}: letter`} value={f.from} maxLength={1} onChange={e => set(f.id, { from: e.target.value.toLowerCase() })} />
              <Direction oneWay={f.oneWay} label={f.from} onToggle={variant === 'arrows' ? () => set(f.id, { oneWay: !f.oneWay }) : undefined} />
              <InputField className={styles.mono} aria-label={`${f.from || 'New'}: read as`} value={f.to} maxLength={1} onChange={e => set(f.id, { to: e.target.value.toLowerCase() })} />
              <Button variant="ghost" size="micro" iconLeft={<Delete />} aria-label={`Delete ${f.from}`} onClick={() => onChange(folds.filter(x => x.id !== f.id))} />
            </div>
          ))}
          <div><Button variant="ghost" size="micro" iconLeft={<Plus />} onClick={() => add('', '')}>Add fold</Button></div>
        </>
      )}
      {variant === 'arrows' && (
        <p className={styles.hint}>
          The sign of a row is its direction: an arrow keeps both letters, an equals sign makes them one. Click it to change it.
          The library has one direction for the whole list today.
        </p>
      )}
    </div>
  );
}

/** A text and a search, read with the rows above: what the index holds, and whether it is found. */
function TryIt({ rules, folds, text, query }: { rules: Replacement[]; folds: Fold[]; text: string; query: string }) {
  const [t, setT] = useState(text);
  const [q, setQ] = useState(query);
  const forms = indexedForms(t, rules, folds);
  const found = finds(q, forms, rules, folds);
  return (
    <fieldset className={styles.group}>
      <legend className={styles.legend}>Try it</legend>
      <div className={styles.tryRow}>
        <InputField label="A value in the field" className={styles.mono} value={t} onChange={e => setT(e.target.value)} />
        <InputField label="A search" className={styles.mono} value={q} onChange={e => setQ(e.target.value)} />
      </div>
      <div className={styles.forms}>
        <span className={styles.hint}>Indexed as</span>
        {forms.map(f => <Chip key={f}><span className={styles.mono}>{f}</span></Chip>)}
      </div>
      <p className={styles.result}>{q.trim() ? (found ? `"${q}" finds it.` : `"${q}" does not find it.`) : 'Type a search.'}</p>
    </fieldset>
  );
}

export default function TextRulesMockup() {
  const ask = new URLSearchParams(window.location.search);
  const [scope, setScope] = useState<Scope>(ask.get('scope') === 'dataset' ? 'dataset' : 'profile');
  const [variant, setVariant] = useState<Variant>(() => {
    const v = ask.get('variant');
    return v === 'arrows' || v === 'chips' ? v : 'rows';
  });
  const [profileRules, setProfileRules] = useState(PROFILE_RULES);
  const [datasetRules, setDatasetRules] = useState(DATASET_RULES);
  const [folds, setFolds] = useState(DATASET_FOLDS);
  const [saved, setSaved] = useState({ profileRules: PROFILE_RULES, datasetRules: DATASET_RULES, folds: DATASET_FOLDS });
  const dirty = JSON.stringify({ profileRules, datasetRules, folds }) !== JSON.stringify(saved);

  return (
    <main className={styles.main}>
      <div className={styles.section}>
        <h1 className={styles.pageTitle}>Text rules</h1>
        <p className={styles.desc}>
          A mockup: how text is read before it is matched, as from and to. Replacements are strings, in their order.
          Folds are letters, and may be one-way. A field's profile has its own replacements; the dataset's are in its
          query parameters, with the folds. A change rebuilds the index in the background.
        </p>
        <div className={styles.variantBar}>
          <span className={styles.faint}>Mockup variant</span>
          <SegmentedControl aria-label="Variant" value={variant} onChange={setVariant}
            items={[
              { value: 'rows', label: 'A, rows, one direction' },
              { value: 'arrows', label: 'B, rows, a direction each' },
              { value: 'chips', label: 'C, chips' },
            ]} />
        </div>
        <SegmentedControl aria-label="Where" value={scope} onChange={setScope}
          items={[{ value: 'profile', label: 'In a field profile' }, { value: 'dataset', label: 'In the query parameters' }]} />
      </div>

      {scope === 'profile' && (
        <section className={styles.panel}>
          <h2 className={styles.heading}>Edit Code</h2>
          <p className={styles.hint}>The profile editor's Advanced part, under PatternMatchingSetup. Used by isbn.</p>
          <fieldset className={styles.group}>
            <legend className={styles.legend}><Hinted text={HELP.replacements}>Replacements</Hinted></legend>
            <ReplacementRows rows={profileRules} onChange={setProfileRules} keepOriginal />
            <p className={styles.hint}>These fields' own, read before the dataset's. The folds are the dataset's: {folds.map(f => f.from).join(' ')}.</p>
          </fieldset>
          <TryIt key="profile" rules={[...profileRules, ...datasetRules]} folds={folds} text="978-82-05-53315-8" query="9788205533158" />
        </section>
      )}

      {scope === 'dataset' && (
        <section className={styles.panel}>
          <h2 className={styles.heading}>Query parameters</h2>
          <p className={styles.hint}>A group of its own, Text, after Typos, Typing and Result list. Every searched field reads it.</p>
          <fieldset className={styles.group}>
            <legend className={styles.legend}><Hinted text={HELP.replacements}>Replacements</Hinted></legend>
            <ReplacementRows rows={datasetRules} onChange={setDatasetRules} keepOriginal={false} />
          </fieldset>
          <fieldset className={styles.group}>
            <legend className={styles.legend}><Hinted text={HELP.folds}>Folds</Hinted></legend>
            <Folds folds={folds} onChange={setFolds} variant={variant} />
          </fieldset>
          <Disclosure summary="What Indx does before these">
            <div className={styles.builtIn}>
              <p className={styles.hint}>Dashes, quotes and spaces of every kind are read as the plain ones, and accented letters as their base letters. Shown, not edited: a row above for the same letter wins.</p>
              <div className={styles.chips}>{BUILT_IN.map(b => <Chip key={b}><span className={styles.mono}>{b}</span></Chip>)}</div>
            </div>
          </Disclosure>
          <TryIt key="dataset" rules={datasetRules} folds={folds} text="Blåbær & grå himmel" query="gra" />
        </section>
      )}

      <p className={styles.note}>
        Open: whether one-way is the list's (A, C, the library today) or each row's (B, a change in the library); whether a
        profile should have folds of its own; and how {show('')} and {show(' ')} are shown in a row.
      </p>

      <SaveBar visible={dirty} message="Saving rebuilds the index in the background.">
        <Button onClick={() => setSaved({ profileRules, datasetRules, folds })}>Save</Button>
        <Button variant="secondary" onClick={() => { setProfileRules(saved.profileRules); setDatasetRules(saved.datasetRules); setFolds(saved.folds); }}>Cancel</Button>
      </SaveBar>
    </main>
  );
}
