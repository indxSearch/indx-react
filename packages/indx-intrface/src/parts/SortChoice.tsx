// The sort menu's parts in React (27 Nov 2026): unstyled, over the sort-choice primitive. useSortChoice
// says what to offer; these draw it as a native select or a radio group.
//
//   const model = useSortChoice({ options });
//   if (model.status !== 'ready') return null;
//   <SortChoice model={model} label="Sort by"><SortChoiceSelect aria-label="Sort by" /></SortChoice>
import React, { createContext, useContext, type ReactNode } from 'react';
import { usePart, usePrimitive, type PartProps } from '@ui-sdk/react/primitive';
import { sortChoice } from './sortChoicePrimitive';
import type { SortChoice as Choice } from '../core/sortChoices';
import type { SortChoiceModel } from '../hooks/useSortChoice';

type ReadyModel = Extract<SortChoiceModel, { status: 'ready' }>;

/** A choice as the parts give it: its label and value, whether it is in force, and the pick. */
export type SortChoiceValue = Choice & { selected: boolean; choose: () => void };

const ModelContext = createContext<ReadyModel | null>(null);

/** The sort model from inside <SortChoice>, for a component of your own (shadcn's Select). */
export function useSortChoiceModel(): ReadyModel {
  const m = useContext(ModelContext);
  if (!m) throw new Error('useSortChoiceModel belongs inside <SortChoice>.');
  return m;
}

const valueOf = (model: ReadyModel, c: Choice): SortChoiceValue => ({ ...c, selected: c.value === model.value, choose: () => model.choose(c.value) });

export type SortChoiceProps = Omit<PartProps<'div'>, 'children'> & {
  model: ReadyModel;
  control?: 'select' | 'radio';
  /** What the choices are called as a group. */
  label?: string;
  children?: ReactNode;
};

/** The sort menu's root: holds the primitive every part inside reads. */
export function SortChoice({ model, control = 'select', label, ...props }: SortChoiceProps) {
  const handle = usePrimitive(sortChoice, { value: model.value, choices: model.choices, control, label, onChoose: model.choose });
  return <ModelContext.Provider value={model}>{usePart(handle, 'root', {}, props as never, 'div')}</ModelContext.Provider>;
}

/** A native select of the choices; its options are drawn unless you give your own. */
export function SortChoiceSelect({ children, ...props }: PartProps<'select'>) {
  const model = useSortChoiceModel();
  const options = children ?? model.choices.map(c => <SortChoiceOption key={c.value} value={c.value}>{c.label}</SortChoiceOption>);
  // The slot's change handler picks; value and the empty onChange keep React's select in step with the search.
  return usePart(sortChoice, 'select', {}, { value: model.value, onChange: () => {}, ...props, children: options } as never, 'select');
}

export function SortChoiceOption({ value, ...props }: PartProps<'option'> & { value: string }) {
  return usePart(sortChoice, 'option', { value }, props as never, 'option');
}

/** The choices as a radio group: a function of each, or a radio and its label. */
export function SortChoiceRadios({ children, ...props }: Omit<PartProps<'div'>, 'children'> & { children?: (choice: SortChoiceValue) => ReactNode }) {
  const model = useSortChoiceModel();
  const list = model.choices.map(c => {
    const v = valueOf(model, c);
    return <React.Fragment key={c.value}>{children ? children(v) : <label><SortChoiceRadio value={c.value} /> {c.label}</label>}</React.Fragment>;
  });
  return usePart(sortChoice, 'list', {}, { ...props, children: list } as never, 'div');
}

/** One choice's radio: a button with the role, one tab stop for the group. */
export function SortChoiceRadio({ value, ...props }: PartProps<'button'> & { value: string }) {
  return usePart(sortChoice, 'radio', { value }, props as never, 'button');
}
