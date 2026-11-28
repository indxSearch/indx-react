// The facet list's parts in React (27 Nov 2026, the facet list pilot): unstyled, each one element with a
// data-slot and its state as data attributes. useFacetList says what to list; these draw it, through the
// facet-list primitive, so a click ticks as intrface's own panel does and an agent sees the list.
//
//   const model = useFacetList({ field: 'genre' });
//   if (model.status !== 'list') return null;
//   <FacetList model={model}>
//     <FacetListSearch />
//     <FacetListItems>{item => (
//       <FacetListItem value={item.value}>
//         <label><FacetListControl /> {item.value}</label>
//         <FacetListCount />
//       </FacetListItem>
//     )}</FacetListItems>
//     <FacetListEmpty />
//     <FacetListMore />
//   </FacetList>
import React, { createContext, useContext, type ReactNode } from 'react';
import { usePart, usePrimitive, type PartProps } from '@ui-sdk/react/primitive';
import { facetList, type FacetListItem as Item } from './facetListPrimitive';
import type { FacetControl, FacetEntry } from '../core/facetValues';
import type { FacetListModel } from '../hooks/useFacetList';

type ListModel = Extract<FacetListModel, { status: 'list' }>;

/** A value as the parts give it: what is listed, and the click that ticks it. */
export type FacetListValue = FacetEntry & {
  /** Ticks or unticks the value, as a person's click on intrface's own control does. */
  toggle: () => void;
};

const ModelContext = createContext<{ model: ListModel; control: FacetControl } | null>(null);
const ItemContext = createContext<FacetListValue | null>(null);

const withToggle = (model: ListModel, entry: FacetEntry): FacetListValue => ({ ...entry, toggle: () => model.toggle(entry.value) });

function useModel(part: string) {
  const m = useContext(ModelContext);
  if (!m) throw new Error(`<${part}> belongs inside <FacetList>.`);
  return m;
}

/** The list's model from inside <FacetList>: its values, showMore, the search field's state, so a
 *  component of your own (shadcn's Button for Show more, its Input for the search) needs no props. */
export function useFacetListModel(): ListModel {
  return useModel('useFacetListModel').model;
}

/** The value the part is inside, in <FacetListItems> or <FacetListItem>, with its toggle: wire your own
 *  checkbox to it, e.g. shadcn's `<Checkbox checked={v.selected} onCheckedChange={v.toggle} />`. */
export function useFacetListItem(): FacetListValue {
  const item = useContext(ItemContext);
  if (!item) throw new Error('useFacetListItem belongs inside <FacetListItem>.');
  return item;
}

export type FacetListProps = Omit<PartProps<'div'>, 'children'> & {
  /** What useFacetList gave, with status 'list'. */
  model: ListModel;
  /** How a value is chosen; useFacetList's control. Default checkbox. */
  control?: FacetControl;
  /** The radios' group name: the field. */
  name?: string;
  /** What the radios are called as a group: the panel's title. */
  label?: string;
  children?: ReactNode;
};

/** The list's root: holds the primitive every part inside reads. */
export function FacetList({ model, control = 'checkbox', name, label, ...props }: FacetListProps) {
  const handle = usePrimitive(facetList, {
    items: model.entries as Item[],
    control,
    label,
    more: model.more,
    name,
    empty: !!model.search.answer && model.entries.length === 0,
    searchText: model.search.text,
    onToggle: model.toggle,
    onShowMore: model.showMore,
    onSearchTextChange: model.search.setText,
    onSearchFocus: model.search.warm,
  });
  return (
    <ModelContext.Provider value={{ model, control }}>
      {usePart(handle, 'root', {}, props as never, 'div')}
    </ModelContext.Provider>
  );
}

/** The list's own search field, when it has one (searchable). */
export function FacetListSearch(props: PartProps<'input'>) {
  const { model } = useModel('FacetListSearch');
  return model.search.shown ? <SearchInput {...props} placeholder={props.placeholder ?? model.search.placeholder} /> : null;
}
function SearchInput(props: PartProps<'input'>) {
  // The slot's handlers set the text; the empty onChange only tells React the value is handled.
  return usePart(facetList, 'search', {}, { onChange: () => {}, ...props } as never, 'input');
}

/** The values, in order: a function of each, or the default item. */
export function FacetListItems({ children, ...props }: Omit<PartProps<'ul'>, 'children'> & { children?: (item: FacetListValue) => ReactNode }) {
  const { model } = useModel('FacetListItems');
  const list = model.entries.map(entry => {
    const item = withToggle(model, entry);
    return (
      <ItemContext.Provider key={item.value} value={item}>
        {children ? children(item) : <DefaultItem item={item} />}
      </ItemContext.Provider>
    );
  });
  return usePart(facetList, 'list', {}, { ...props, children: list } as never, 'ul');
}

function DefaultItem({ item }: { item: FacetEntry }) {
  const { control } = useModel('FacetListItems');
  return (
    <FacetListItem value={item.value}>
      {control === 'button'
        ? <FacetListChip>{item.value}</FacetListChip>
        : <label><FacetListControl /> {item.value}</label>}
      <FacetListCount />
    </FacetListItem>
  );
}

/** One value: carries data-selected, data-disabled and data-empty (a count of 0). */
export function FacetListItem({ value, ...props }: PartProps<'li'> & { value: string }) {
  const { model } = useModel('FacetListItem');
  const item = withToggle(model, model.entries.find(e => e.value === value) ?? { value, count: null, selected: false, disabled: false });
  return (
    <ItemContext.Provider value={item}>
      {usePart(facetList, 'item', { value }, props as never, 'li')}
    </ItemContext.Provider>
  );
}

/** The value's checkbox, radio or switch, by the list's control: a button with that role. */
export function FacetListControl(props: PartProps<'button'>) {
  return usePart(facetList, 'control', { value: useFacetListItem().value }, props as never, 'button');
}

/** The value as a pressed button, for the `button` control. */
export function FacetListChip(props: PartProps<'button'>) {
  return usePart(facetList, 'chip', { value: useFacetListItem().value }, props as never, 'button');
}

/** How many records hold the value; empty when unknown or 0. */
export function FacetListCount({ children, ...props }: PartProps<'span'>) {
  const item = useFacetListItem();
  const shown = children ?? ((item.count ?? 0) > 0 ? item.count : null);
  return usePart(facetList, 'count', { value: item.value }, { ...props, children: shown } as never, 'span');
}

/** Show more: present while values are hidden. */
export function FacetListMore({ children, ...props }: PartProps<'button'>) {
  const { model } = useModel('FacetListMore');
  return usePart(facetList, 'more', {}, { ...props, children: children ?? `Show ${model.more} more of ${model.total} total` } as never, 'button');
}

/** Present when nothing matches what the search field holds. */
export function FacetListEmpty({ children, ...props }: PartProps<'p'>) {
  const { model } = useModel('FacetListEmpty');
  const answer = model.search.answer;
  const nf = new Intl.NumberFormat('en');
  const said = children ?? (answer && (
    `Nothing in these results matches "${answer.text}".`
    + (answer.outside > 0 ? ` ${answer.outside >= 10 ? 'More' : nf.format(answer.outside)} ${answer.outside === 1 ? 'matches' : 'match'} outside them.` : '')));
  return usePart(facetList, 'empty', {}, { ...props, children: said } as never, 'p');
}
