import React, { useEffect, useState } from 'react';
import { Button, Composer, Suggestions } from '@indxsearch/systm';
import { Ai_agent, Compose } from '@indxsearch/pixl';
import type { AskSource } from '../hooks/useAsk';
import { AskPanel } from './AskPanel';
import styles from './AskChat.module.css';

export interface AskChatProps {
  /** The window's title. Default "Help". */
  title?: string;
  /** The launcher's word. Default "Ask". */
  launcherLabel?: string;
  /** What the assistant does, over an empty conversation. */
  intro?: React.ReactNode;
  /** Questions to start from. */
  examples?: string[];
  /** The page's own ways on, under the conversation: "Talk to a person", "Open a ticket". */
  actions?: { label: string; onClick: () => void }[];
  /** A cited source clicked: open the article in the page. */
  onSourceClick?: (source: AskSource) => void;
  /** Open, for a page that controls it; with `onOpenChange`. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Open at first, uncontrolled. */
  defaultOpen?: boolean;
  /** The corner. Default bottom right. */
  corner?: 'bottom-right' | 'bottom-left';
  /** In a positioned box of the page's (a preview, an embed) rather than the window's corner. */
  contained?: boolean;
  /** The field's placeholder. Default "Ask a question…". */
  placeholder?: string;
  className?: string;
}

/**
 * Search or ask as a support chat (16 Nov 2026, the kit plan's F): a launcher in the page's corner,
 * and a chat window over the corner, the page usable beside it. For a help or docs site, where a
 * visitor asks for help rather than for a list: no picks, the answer cites the articles it read
 * (`onSourceClick` opens one), and `actions` are the page's ways on when the answer is not enough.
 * Apart from the search field on purpose. Inside a SearchProvider for the dataset of articles.
 */
export const AskChat: React.FC<AskChatProps> = ({
  title = 'Help', launcherLabel = 'Ask', intro, examples, actions, onSourceClick, open: controlled, onOpenChange,
  defaultOpen = false, corner = 'bottom-right', contained = false, placeholder = 'Ask a question…', className = '',
}) => {
  const [own, setOwn] = useState(defaultOpen);
  const open = controlled ?? own;
  const setOpen = (v: boolean) => { if (controlled === undefined) setOwn(v); onOpenChange?.(v); };
  const [question, setQuestion] = useState<string | null>(null);
  const [run, setRun] = useState(0);
  const [draft, setDraft] = useState('');

  const ask = (text: string) => {
    const q = text.trim();
    if (!q) return;
    setDraft('');
    setQuestion(q);
    setRun(r => r + 1);
  };
  const newConversation = () => { setQuestion(null); setRun(r => r + 1); };

  // Escape closes the window, as a dialog's would; the conversation is kept for when it opens again.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const place = `${contained ? styles.contained : styles.fixed} ${corner === 'bottom-left' ? styles.left : styles.right}`;
  return (
    <div className={`${styles.chat} ${place} ${className}`}>
      {/* Kept mounted while closed, so the conversation survives closing the window. */}
      <section className={styles.window} hidden={!open} role="dialog" aria-label={title}>
        <div className={styles.head}>
          <span className={styles.title}><Ai_agent size={14} color="currentColor" /> {title}</span>
          <span className={styles.headActions}>
            {/* No Close here: the launcher under the window closes it, and Escape. */}
            {question && <Button variant="ghost" size="micro" iconLeft={<Compose />} onClick={newConversation} aria-label="New conversation" />}
          </span>
        </div>
        {question ? (
          <AskPanel key={run} question={question} followUps fill listPicks={false} onSourceClick={onSourceClick} className={styles.panel} />
        ) : (
          <div className={styles.empty}>
            {intro && <p className={styles.intro}>{intro}</p>}
            {examples && examples.length > 0 && <Suggestions items={examples} onPick={ask} />}
            <Composer value={draft} onChange={setDraft} onSend={ask} placeholder={placeholder} aria-label={placeholder} autoFocus={open} />
          </div>
        )}
        {actions && actions.length > 0 && (
          <div className={styles.actions}>
            {actions.map(a => <Button key={a.label} variant="secondary" size="micro" onClick={a.onClick}>{a.label}</Button>)}
          </div>
        )}
      </section>
      <Button variant="primary" className={styles.launcher} iconLeft={<Ai_agent />} aria-expanded={open}
              onClick={() => setOpen(!open)}>{open ? 'Close' : launcherLabel}</Button>
    </div>
  );
};
