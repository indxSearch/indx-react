import React, { useEffect, useState } from 'react';
import { Ai_agent } from '@indxsearch/pixl';
import { Button } from '../Button/Button';
import styles from './ChatLauncher.module.css';

export interface ChatLauncherProps {
  /** The window's title, in its head. */
  title: React.ReactNode;
  /** What the window holds: a conversation, its empty state, a composer. */
  children: React.ReactNode;
  /** Buttons in the window's head, before nothing: the launcher below is its Close. */
  headerActions?: React.ReactNode;
  /** Under the window's content: the page's own ways on ("Talk to a person"). */
  footer?: React.ReactNode;
  /** The launcher's word while closed. Default "Ask". */
  label?: string;
  /** The launcher's word while open. Default "Close". */
  closeLabel?: string;
  /** The launcher's icon. Default the pixl AI agent. */
  icon?: React.ComponentProps<typeof Button>['iconLeft'];
  /** Open, for a page that controls it; with `onOpenChange`. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Open at first, uncontrolled. */
  defaultOpen?: boolean;
  /** The corner. Default bottom right. */
  corner?: 'bottom-right' | 'bottom-left';
  /** In a positioned box of the page's (a preview, an embed) rather than the window's corner. */
  contained?: boolean;
  /** The window's accessible name, when `title` is not text. */
  'aria-label'?: string;
  className?: string;
}

/**
 * A chat in a corner of the page (Nov 2026): a launcher button, and over it a window the launcher
 * opens and closes, the page usable beside it. For a help or support assistant apart from the page's
 * own search. The window is a surface with a border, never a shadow; its content is the caller's
 * (`ChatPanel`'s thread and `Composer`, or intrface's AskChat). Escape closes it, and its content
 * stays mounted while closed, so a conversation survives closing.
 */
export function ChatLauncher({
  title, children, headerActions, footer, label = 'Ask', closeLabel = 'Close', icon, open: controlled, onOpenChange,
  defaultOpen = false, corner = 'bottom-right', contained = false, 'aria-label': ariaLabel, className = '',
}: ChatLauncherProps) {
  const [own, setOwn] = useState(defaultOpen);
  const open = controlled ?? own;
  const setOpen = (v: boolean) => { if (controlled === undefined) setOwn(v); onOpenChange?.(v); };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const place = `${contained ? styles.contained : styles.fixed} ${corner === 'bottom-left' ? styles.left : styles.right}`;
  return (
    <div className={`${styles.launcherRoot} ${place} ${className}`}>
      <section className={styles.window} hidden={!open} role="dialog"
               aria-label={ariaLabel ?? (typeof title === 'string' ? title : undefined)}>
        <div className={styles.head}>
          <span className={styles.title}>{title}</span>
          {headerActions && <span className={styles.headActions}>{headerActions}</span>}
        </div>
        <div className={styles.body}>{children}</div>
        {footer && <div className={styles.footer}>{footer}</div>}
      </section>
      <Button variant="primary" iconLeft={icon ?? <Ai_agent />} aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? closeLabel : label}
      </Button>
    </div>
  );
}
