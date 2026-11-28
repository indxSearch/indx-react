import React from 'react';
import {
  Alert, AlertTitle, AlertDescription, Button,
  UserMessage, AssistantMessage, CitationRef, CitationList, StreamStatus, AnswerActions, Composer, Chip,
} from '@indxsearch/systm';
import type { ComposerHandle } from '@indxsearch/systm';
import { Refresh } from '@indxsearch/pixl';
import type { AskFilters, AskSource } from '../hooks/useAsk';
import { useAskPanel, type AskPanelProps, type AskPanelTurn } from '../hooks/useAskPanel';
import { markdownRenderer } from '../utils/answerMarkdown';
import styles from './AskPanel.module.css';

export type { AskPanelProps } from '../hooks/useAskPanel';
export { defaultFilterLabel } from '../hooks/useAskPanel';

/** The answer's markdown in Indx's look. */
const indxMarkdown = markdownRenderer(styles);

/**
 * An answer to a question, written from the dataset's records by Search or ask, in Indx's own look
 * (`@indxsearch/intrface/indx`): the question, the answer as it streams, the sources it cites, and what
 * to do when it fails or is limited; with `followUps`, a conversation. Its behaviour is `useAskPanel`'s,
 * shared with the neutral recipe; this file is only the drawing, the same markup as before (27 Nov 2026).
 */
export const AskPanel: React.FC<AskPanelProps> = (props) => {
  const { label = 'Answer', renderAnswer = indxMarkdown, fill = false, className = '' } = props;
  const m = useAskPanel(props);
  if (m.hidden) return null;

  const searched = (f?: AskFilters) => m.showSearched && f && (
    <div className={styles.searched}>
      <span className={styles.searchedLabel}>{f.more ? `${f.found}+` : f.found} found</span>
      {f.filters.map((x, i) => <Chip key={i}>{m.filterLabel(x)}</Chip>)}
      {f.text && <span className={styles.searchedLabel}>“{f.text}”</span>}
      {f.sort && <span className={styles.searchedLabel}>sorted by {f.sort.field.split('.')[0]}, {f.sort.descending ? 'largest' : 'smallest'} first</span>}
    </div>
  );
  const citeFrom = (sources: AskSource[], askId?: string) => (n: number) => {
    const s = sources.find(x => x.n === n);
    return <CitationRef n={n} title={s?.title} onClick={s && m.pick ? m.pick(s, askId) : undefined} />;
  };
  const sourceList = (t: AskPanelTurn) => t.listed.length > 0 && (
    <CitationList label={t.picked ? 'Picked' : undefined}
                  items={t.listed.map(s => ({ n: s.n, title: s.title, onClick: m.pick ? m.pick(s, t.askId) : undefined }))} />
  );

  const current = m.current;
  return (
    <div className={`${styles.panel} ${fill ? styles.fill : ''} ${className}`} aria-live="polite" aria-busy={m.busy}>
      <div ref={m.thread.ref} className={styles.thread} onScroll={m.thread.onScroll}>
      {m.past.map((t, i) => (
        <div key={i} className={styles.turn}>
          <UserMessage>{t.question}</UserMessage>
          <AssistantMessage label={label}>
            {searched(t.filters)}
            <div className={styles.answer}>{renderAnswer(t.answer, citeFrom(t.sources, t.askId))}</div>
            {sourceList(t)}
          </AssistantMessage>
        </div>
      ))}
      {current && (
        <div className={styles.turn}>
          <UserMessage>{current.question}</UserMessage>
          <AssistantMessage label={label}>
            {searched(current.filters)}
            {current.answer && <div className={styles.answer}>{renderAnswer(current.answer, citeFrom(current.sources))}</div>}
            {m.steps.now !== null && (
              <div className={styles.steps}>
                {m.steps.done.map((s, i) => <span key={i} className={styles.stepDone}>{s}</span>)}
                <StreamStatus>{m.steps.now}…</StreamStatus>
              </div>
            )}
            {m.status === 'searching' && m.steps.now === null && <StreamStatus>Searching…</StreamStatus>}
            {m.status === 'writing' && <StreamStatus spinner="grow">Writing…</StreamStatus>}
            {m.error && (
              <Alert variant="default" icon={null}>
                <AlertTitle>{m.error.title}</AlertTitle>
                <AlertDescription>{m.error.text}</AlertDescription>
                {m.error.retry && (
                  <div className={styles.action}>
                    <Button variant="secondary" size="micro" iconLeft={<Refresh />} onClick={m.error.retry}>Try again</Button>
                  </div>
                )}
              </Alert>
            )}
            {m.limited && (
              <Alert variant="default" icon={null}>
                <AlertTitle>{m.limited.title}</AlertTitle>
                <AlertDescription>{m.limited.text}</AlertDescription>
              </Alert>
            )}
            {sourceList(current)}
            {m.status === 'answered' && <AnswerActions onCopy={m.copy} copied={m.copied} onFollowUp={m.followUp} />}
          </AssistantMessage>
        </div>
      )}
      </div>
      {m.composer && (
        <Composer ref={m.composer.ref as React.RefObject<ComposerHandle>} value={m.composer.draft} onChange={m.composer.setDraft}
                  onSend={m.composer.send} onStop={m.composer.stop} streaming={m.busy} placeholder="Ask a follow-up…" aria-label="Ask a follow-up" />
      )}
    </div>
  );
};
