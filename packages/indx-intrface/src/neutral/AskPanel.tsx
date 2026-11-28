// An answer in the neutral look, intrface's default (27 Nov 2026): the question, the answer as it streams
// with its citations, the sources, what it searched with, and the follow-up field, in the page's font and
// theme. Each part carries a data-slot (ask-question, ask-answer, answer-cite, ask-sources, ...).
// Behaviour is useAskPanel's, as in Indx's look (@indxsearch/intrface/indx).
import React from 'react';
import styles from './neutral.module.css';
import type { AskFilters, AskSource } from '../hooks/useAsk';
import { useAskPanel, type AskPanelProps, type AskPanelTurn } from '../hooks/useAskPanel';
import { markdownRenderer } from '../utils/answerMarkdown';

export type { AskPanelProps } from '../hooks/useAskPanel';
export { defaultFilterLabel } from '../hooks/useAskPanel';

const neutralMarkdown = markdownRenderer({
  paragraph: styles.mdParagraph, heading: styles.mdHeading, list: styles.mdList, codeBlock: styles.mdCode, inlineCode: styles.mdInlineCode,
});

export const AskPanel: React.FC<AskPanelProps> = (props) => {
  const { label = 'Answer', renderAnswer = neutralMarkdown, fill = false, className = '' } = props;
  const m = useAskPanel(props);
  if (m.hidden) return null;

  const searched = (f?: AskFilters) => m.showSearched && f && (
    <div data-slot="ask-searched" className={styles.searchedFor}>
      <span>{f.more ? `${f.found}+` : f.found} found</span>
      {f.filters.map((x, i) => <span key={i} className={styles.tag}>{m.filterLabel(x)}</span>)}
      {f.text && <span>“{f.text}”</span>}
      {f.sort && <span>sorted by {f.sort.field.split('.')[0]}, {f.sort.descending ? 'largest' : 'smallest'} first</span>}
    </div>
  );
  const citeFrom = (sources: AskSource[], askId?: string) => (n: number) => {
    const s = sources.find(x => x.n === n);
    const onClick = s && m.pick ? m.pick(s, askId) : undefined;
    return onClick
      ? <button type="button" data-slot="answer-cite" className={styles.cite} title={s?.title} onClick={onClick}>{n}</button>
      : <span data-slot="answer-cite" className={styles.cite} title={s?.title}>{n}</span>;
  };
  const sources = (t: AskPanelTurn) => t.listed.length > 0 && (
    <div data-slot="ask-sources" className={styles.sources}>
      <span className={styles.sourcesLabel}>{t.picked ? 'Picked' : 'Sources'}</span>
      <ol className={styles.sourceList}>
        {t.listed.map(s => (
          <li key={s.n}>
            {m.pick
              ? <button type="button" className={styles.source} onClick={m.pick(s, t.askId)}><span className={styles.count}>{s.n}</span>{s.title}</button>
              : <span className={styles.source}><span className={styles.count}>{s.n}</span>{s.title}</span>}
          </li>
        ))}
      </ol>
    </div>
  );
  const turn = (t: AskPanelTurn, body: React.ReactNode, key: React.Key, after?: React.ReactNode) => (
    <div key={key} data-slot="ask-turn" className={styles.askTurn}>
      <div data-slot="ask-question" className={styles.askQuestion}>{t.question}</div>
      <div data-slot="ask-answer" className={styles.askAnswer}>
        <div className={styles.askLabel}>{label}</div>
        {searched(t.filters)}
        {body}
        {sources(t)}
        {after}
      </div>
    </div>
  );

  const current = m.current;
  return (
    <div data-slot="ask-panel" className={`${styles.scope} ${styles.askPanel} ${fill ? styles.askFill : ''} ${className}`} aria-live="polite" aria-busy={m.busy}>
      <div ref={m.thread.ref} className={styles.askThread} onScroll={m.thread.onScroll}>
        {m.past.map((t, i) => turn(t, <div className={styles.askText}>{renderAnswer(t.answer, citeFrom(t.sources, t.askId))}</div>, i))}
        {current && turn(current, (
          <>
            {current.answer && <div className={styles.askText}>{renderAnswer(current.answer, citeFrom(current.sources))}</div>}
            {m.steps.now !== null && (
              <div data-slot="ask-steps" className={styles.askSteps}>
                {m.steps.done.map((s, i) => <span key={i}>{s}</span>)}
                <span className={styles.waiting}>{m.steps.now}…</span>
              </div>
            )}
            {m.status === 'searching' && m.steps.now === null && <div className={`${styles.askSteps} ${styles.waiting}`}>Searching…</div>}
            {m.status === 'writing' && <div className={`${styles.askSteps} ${styles.waiting}`}>Writing…</div>}
            {(m.error || m.limited) && (
              <div data-slot="ask-notice" className={styles.askNotice} role="status">
                <div className={styles.askNoticeTitle}>{(m.error ?? m.limited)!.title}</div>
                <div className={styles.messageDetail}>{(m.error ?? m.limited)!.text}</div>
                {m.error?.retry && <button type="button" className={styles.chip} onClick={m.error.retry}>Try again</button>}
              </div>
            )}
          </>
        ), 'current', m.status === 'answered' && (
          <div data-slot="ask-actions" className={styles.askActions}>
            <button type="button" className={styles.more} onClick={m.copy}>{m.copied ? 'Copied' : 'Copy'}</button>
            {m.followUp && <button type="button" className={styles.more} onClick={m.followUp}>Ask a follow-up</button>}
          </div>
        ))}
      </div>
      {m.composer && <FollowUp composer={m.composer} busy={m.busy} />}
    </div>
  );
};

/** The follow-up field: Enter sends, Shift+Enter a new line; Stop while an answer streams. */
function FollowUp({ composer, busy }: { composer: NonNullable<ReturnType<typeof useAskPanel>['composer']>; busy: boolean }) {
  const area = React.useRef<HTMLTextAreaElement>(null);
  React.useImperativeHandle(composer.ref, () => ({ focus: () => area.current?.focus() }), []);
  return (
    <form data-slot="ask-follow-up" className={styles.composer} onSubmit={e => { e.preventDefault(); composer.send(composer.draft); }}>
      <textarea ref={area} rows={1} className={styles.composerInput} value={composer.draft} placeholder="Ask a follow-up…" aria-label="Ask a follow-up"
                onChange={e => composer.setDraft(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); composer.send(composer.draft); } }} />
      {busy
        ? <button type="button" className={styles.chip} onClick={composer.stop}>Stop</button>
        : <button type="submit" className={`${styles.chip} ${styles.askReady}`} disabled={!composer.draft.trim()}>Send</button>}
    </form>
  );
}
