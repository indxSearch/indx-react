import { useState, type ReactNode } from 'react';
import {
  AnswerActions, AssistantMessage, Button, Checkbox, Chip, CitationRef, Composer, Kbd, SearchField, SegmentedControl,
  Suggestions, Tabs, ToolStep, ToolSteps, UserMessage,
} from '@indxsearch/systm';
import { Ai_agent, Compose, Sliders_horizontal } from '@indxsearch/pixl';
import { ANSWER, PICKS, QUESTION, SEARCHED, SEARCH_COUNT, STEPS, type Film, type Pick } from '../ai-picks/data';
import styles from './page.module.css';

// A mockup (16 Nov 2026): Search or ask as a search page rather than a component (a second take on
// layout A, after the first was taken out). Filters on the left; the search field and the results on
// the right; no background: the page is the frame. Asking puts the answer at the head of the right
// column, and the list becomes the assistant's picks. The open question is the left column while the
// assistant answers, so four variants of it. The data is the AI picks mockup's: a film catalogue asked
// for queer movies, which no field holds.

type Variant = 'stay' | 'hide' | 'criteria' | 'index';
type Stage = 'typing' | 'answering';

const ABOUT: Record<Variant, ReactNode> = {
  stay: <>The filters stay as they were. The visitor can narrow the picks with them at once; but they describe the search, not the answer, and their counts are for the 38 the words found, not the 8 picked.</>,
  hide: <>The filters step aside while the answer is up, and the answer and the picks take the width. Calm, and nothing on the page disagrees with the answer; Filters brings them back. The page's shape changes under the visitor's eyes, though.</>,
  criteria: <>The column shows what the assistant searched with: the criteria it read from the question, each a chip the visitor can take off, and the steps it took. The page stays in its shape, and the column explains the list instead of contradicting it. Filters is one click away.</>,
  index: <>The column becomes an index of the picks, numbered as the answer cites them: a short way to the eight films the answer talks about, beside the answer. The full cards follow the answer in the main column.</>,
};

export default function SearchPageMockup() {
  const [variant, setVariant] = useState<Variant>('criteria');
  const [stage, setStage] = useState<Stage>('answering');
  return (
    <main className={styles.mockup}>
      <div className={styles.intro}>
        <h1 className={styles.mockupTitle}>Search or ask: the search page</h1>
        <p className={styles.mockupDesc}>
          Layout A again, as a page: the filters on the left, the field and the results on the right, no background. What the left
          column does while the assistant answers is open: four variants. Mock data, a film catalogue.
        </p>
        <Tabs value={variant} onValueChange={v => setVariant(v as Variant)} items={[
          { label: 'Filters stay', value: 'stay' },
          { label: 'Filters hide', value: 'hide' },
          { label: 'The assistant’s search', value: 'criteria' },
          { label: 'Index of the picks', value: 'index' },
        ]} />
        <div className={styles.controls}>
          <SegmentedControl<Stage> size="micro" value={stage} onChange={setStage} items={[
            { value: 'typing', label: 'Typing' }, { value: 'answering', label: 'Answering' },
          ]} />
        </div>
        <p className={styles.note}>{ABOUT[variant]}</p>
      </div>
      {/* The page itself: no frame around it, as a site's search page. */}
      <SearchPage variant={variant} stage={stage} />
    </main>
  );
}

function SearchPage({ variant, stage }: { variant: Variant; stage: Stage }) {
  const answering = stage === 'answering';
  const [filtersBack, setFiltersBack] = useState(false);
  const column = !answering || variant === 'stay' || filtersBack ? <Filters />
    : variant === 'hide' ? null
    : variant === 'criteria' ? <TheAssistantsSearch onFilters={() => setFiltersBack(true)} />
    : <PickIndex onFilters={() => setFiltersBack(true)} />;

  return (
    <div className={styles.page}>
      <div className={styles.pageHead}>
        <span className={styles.pageTitle}>Films</span>
        <span className={styles.muted}>23,439</span>
      </div>
      <div className={`${styles.grid} ${column ? '' : styles.wide}`}>
        {column && <aside className={styles.left}>{column}</aside>}
        <section className={styles.right}>
          <div className={styles.field}>
            <SearchField value={QUESTION} readOnly clearable={false} placeholder="Search or ask" aria-label="Search">
              <Button variant="ghost" size="micro" iconLeft={<Ai_agent />}>Ask</Button>
              <Button variant="ghost" size="micro">Clear</Button>
            </SearchField>
          </div>
          {answering ? (
            <>
              <Answer onFilters={variant === 'hide' && !filtersBack ? () => setFiltersBack(true) : undefined} />
              <ListHead title="Picked by the assistant" count={PICKS.length} action="Show the search instead" />
              {PICKS.map(p => <PickRow key={p.n} pick={p} />)}
            </>
          ) : (
            <>
              <div className={styles.offer}>
                <span className={styles.offerIcon}><Ai_agent size={14} color="currentColor" /></span>
                <span className={styles.offerText}>Let the assistant pick the best matches</span>
                <span className={styles.offerEnter}><Kbd>↵</Kbd></span>
                <Button variant="primary" size="micro">Explore</Button>
              </div>
              <ListHead title="Results" count={SEARCH_COUNT} />
              {SEARCHED.map(f => <FilmRow key={f.key} film={f} />)}
            </>
          )}
        </section>
      </div>
    </div>
  );
}

// ── The left column ─────────────────────────────────────────────────────────────────────────────

function Filters() {
  return (
    <div className={styles.stack}>
      <FilterGroup title="Genres" values={[['Drama', 412], ['Romance', 230], ['Comedy', 198], ['History', 87], ['Thriller', 64]]} />
      <FilterGroup title="Decade" values={[['2010s', 19], ['2000s', 9], ['1990s', 6], ['1980s', 4]]} />
      <FilterGroup title="Language" values={[['English', 24], ['French', 6], ['Korean', 3]]} />
    </div>
  );
}

function FilterGroup({ title, values }: { title: string; values: [string, number][] }) {
  return (
    <div className={styles.group}>
      <span className={styles.groupTitle}>{title}</span>
      {values.map(([v, n]) => <Checkbox key={v} label={v} score={String(n)} />)}
    </div>
  );
}

/** What the assistant searched with: the criteria it read, which the visitor can take off, and its steps. */
function TheAssistantsSearch({ onFilters }: { onFilters: () => void }) {
  return (
    <div className={styles.stack}>
      <div className={styles.columnHead}>
        <span className={styles.columnTitle}><Ai_agent size={14} color="currentColor" /> The assistant's search</span>
        <Button variant="ghost" size="micro" iconLeft={<Sliders_horizontal />} onClick={onFilters}>Filters</Button>
      </div>
      <div className={styles.group}>
        <span className={styles.groupTitle}>Read from the question</span>
        <div className={styles.chips}>
          {['Romance', 'Drama', 'queer lives', 'not “queen”'].map(c => <Chip key={c} onClick={() => {}}>{c} ×</Chip>)}
        </div>
      </div>
      <div className={styles.group}>
        <span className={styles.groupTitle}>What it did</span>
        <ol className={styles.steps}>{STEPS.map(s => <li key={s}>{s}</li>)}</ol>
      </div>
      <p className={styles.muted}>74 films read, 8 picked. The catalogue has no genre for this, so the picks are by what the films are about.</p>
    </div>
  );
}

/** The picks as a short index, numbered as the answer cites them. */
function PickIndex({ onFilters }: { onFilters: () => void }) {
  return (
    <div className={styles.stack}>
      <div className={styles.columnHead}>
        <span className={styles.columnTitle}><Ai_agent size={14} color="currentColor" /> In the answer</span>
        <Button variant="ghost" size="micro" iconLeft={<Sliders_horizontal />} onClick={onFilters}>Filters</Button>
      </div>
      <ol className={styles.index}>
        {PICKS.map(p => (
          <li key={p.n}><span className={styles.indexN}>{p.n}</span><span>{p.title}</span><span className={styles.muted}>{p.year}</span></li>
        ))}
      </ol>
    </div>
  );
}

// ── The right column ────────────────────────────────────────────────────────────────────────────

/** The answer at the head of the right column: the question, the steps, the cited answer, a follow-up. */
function Answer({ onFilters }: { onFilters?: () => void }) {
  const [draft, setDraft] = useState('');
  return (
    <div className={styles.answer}>
      <div className={styles.answerHead}>
        <Button variant="ghost" size="micro" iconLeft={<Compose />}>New conversation</Button>
        {onFilters && <Button variant="ghost" size="micro" iconLeft={<Sliders_horizontal />} onClick={onFilters}>Filters</Button>}
      </div>
      <UserMessage>{QUESTION}</UserMessage>
      <AssistantMessage>
        <ToolSteps summary="Searched 3 times, read 74 films">{STEPS.map(s => <ToolStep key={s}>{s}</ToolStep>)}</ToolSteps>
        <p className={styles.answerText}>
          {ANSWER.split(/(\[\d+\])/).map((part, i) => {
            const m = /^\[(\d+)\]$/.exec(part);
            return m ? <CitationRef key={i} n={Number(m[1])} title={PICKS.find(p => p.n === Number(m[1]))?.title} /> : <span key={i}>{part}</span>;
          })}
        </p>
        <AnswerActions onCopy={() => {}} />
      </AssistantMessage>
      <Suggestions items={['Only from the last ten years', 'Which are comedies?']} onPick={() => {}} label="Ask on" />
      <Composer value={draft} onChange={setDraft} onSend={() => setDraft('')} placeholder="Ask a follow-up…" />
    </div>
  );
}

function ListHead({ title, count, action }: { title: string; count: number; action?: string }) {
  return (
    <div className={styles.listHead}>
      <span className={styles.listTitle}>{title}</span>
      <span className={styles.muted}>{count}</span>
      <span className={styles.spacer} />
      {action && <Button variant="ghost" size="micro">{action}</Button>}
    </div>
  );
}

function Poster({ film }: { film: Film }) {
  return <div className={styles.poster} aria-hidden="true">{film.title.slice(0, 1)}</div>;
}

function PickRow({ pick }: { pick: Pick }) {
  return (
    <div className={styles.row}>
      <span className={styles.n}>{pick.n}</span>
      <Poster film={pick} />
      <div className={styles.film}>
        <div className={styles.titleLine}><span className={styles.title}>{pick.title}</span><span className={styles.muted}>{pick.year}</span></div>
        <div className={styles.why}><Ai_agent size={12} color="currentColor" /><span>{pick.why}</span></div>
        <div className={styles.genres}>{pick.genres.map(g => <Chip key={g}>{g}</Chip>)}</div>
      </div>
    </div>
  );
}

function FilmRow({ film }: { film: Film }) {
  return (
    <div className={styles.row}>
      <span className={styles.n} />
      <Poster film={film} />
      <div className={styles.film}>
        <div className={styles.titleLine}><span className={styles.title}>{film.title}</span><span className={styles.muted}>{film.year}</span></div>
        <div className={styles.overview}>{film.overview}</div>
        <div className={styles.genres}>{film.genres.map(g => <Chip key={g}>{g}</Chip>)}</div>
      </div>
    </div>
  );
}
