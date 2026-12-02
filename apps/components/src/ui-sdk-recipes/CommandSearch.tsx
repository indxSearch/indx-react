import { useState } from 'react';
import { Highlight, useResultsBinding, useSearchContext, useSearchTextBinding } from '@indxsearch/intrface';
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from '@ui-sdk/react/command';
import { Dialog, DialogBackdrop, DialogContent, DialogShortcut, DialogTitle, DialogTrigger } from '@ui-sdk/react/dialog';
import styles from './recipes.module.css';

interface CommandSearchProps<T> {
  /** The button's words, and the palette's name. */
  label?: string;
  /** The field that names a record; its matches are marked. */
  titleField: string;
  /** A line under the name. */
  describe?: (record: T) => string;
  /** Go to the record: open its page. */
  onOpen: (record: T) => void;
}

/** Search from anywhere on the site with Cmd+K or Ctrl+K. Put it in a SearchProvider of its own, in
 *  the site's header, so it does not change the search of the page below. */
export function CommandSearch<T>({ label = 'Search', titleField, describe, onOpen }: CommandSearchProps<T>) {
  const [open, setOpen] = useState(false);
  const { state } = useSearchContext();
  const text = useSearchTextBinding();
  const { pick } = useResultsBinding(() => '');
  const results = state.results ?? [];

  const change = (next: boolean) => {
    setOpen(next);
    if (!next) text.onValueChange('');   // the next visit starts empty
  };

  return (
    <Dialog open={open} onOpenChange={change}>
      <DialogTrigger shortcut="mod+k" className={styles.button}>
        {label} <DialogShortcut className={styles.keys} />
      </DialogTrigger>
      <DialogBackdrop className={styles.backdrop} />
      <DialogContent className={styles.palette}>
        <DialogTitle className={styles.hidden}>{label}</DialogTitle>
        {/* Indx has found and ranked the records, typos included: filter={false} leaves them as they are. */}
        <Command
          filter={false}
          autoHighlight
          query={text.value}
          onQueryChange={text.onValueChange}
          onAction={position => {
            const result = results.find(r => String(r.position) === position);
            if (!result) return;
            pick(position);              // counted in the dataset's statistics, as a click is
            onOpen(result.document as T);
            change(false);
          }}
        >
          <CommandInput className={styles.paletteInput} aria-label={label} placeholder={`${label}…`} />
          <CommandEmpty className={styles.note}>Nothing found.</CommandEmpty>
          {state.isFallback && results.length > 0 && <p className={styles.note}>Nothing has all the words. The closest:</p>}
          <CommandList className={styles.list} aria-label="Results">
            {results.map(result => (
              <CommandItem key={result.documentKey} value={String(result.position)} className={styles.item}>
                <span className={styles.itemText}><Highlight result={result} field={titleField} /></span>
                {describe && <span className={styles.quiet}>{describe(result.document as T)}</span>}
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
