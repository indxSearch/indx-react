// The look switch for intrface's showcases (27 Nov 2026): Indx's own, @indxsearch/intrface/indx, and the
// neutral look, intrface's main entry. A page picks its component by `look`. A third choice, the neutral
// look under a mock shadcn theme, went on 28 Nov: it never looked fully like shadcn, and a real shadcn
// app was tested instead (Notes/intrface-looks).
import { createContext, useContext, useState, type ComponentType } from 'react';
import { SegmentedControl } from '@indxsearch/systm';

export type Look = 'indx' | 'neutral';

export function useLook() {
  const [look, setLook] = useState<Look>('indx');
  const switcher = (
    <SegmentedControl<Look> value={look} onChange={setLook} aria-label="Look" items={[
      { value: 'indx', label: 'Indx' }, { value: 'neutral', label: 'Neutral' },
    ]} />
  );
  return { look, switcher };
}

/** The look a page's switch is on, for components drawn deeper than the page function. */
export const LookContext = createContext<Look>('indx');

/** A component that is the neutral or the Indx one, as the page's LookContext says. */
export function pick<P extends object>(neutral: ComponentType<P>, indx: ComponentType<P>): ComponentType<P> {
  return function Picked(props: P) {
    const Component = useContext(LookContext) === 'indx' ? indx : neutral;
    return <Component {...props} />;
  };
}
