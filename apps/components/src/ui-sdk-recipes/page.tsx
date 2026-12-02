import '@indxsearch/intrface/styles.css';
import { useState, type ReactNode } from 'react';
import { ActiveFiltersPanel, RangeFilterPanel, useSearchContext, ValueFilterPanel } from '@indxsearch/intrface';
import { Button, Disclosure } from '@indxsearch/systm';
import { CommandSearch } from './CommandSearch';
import commandSearchCode from './CommandSearch.tsx?raw';
import { FacetCombobox } from './FacetCombobox';
import facetComboboxCode from './FacetCombobox.tsx?raw';
import { FilterDrawer } from './FilterDrawer';
import filterDrawerCode from './FilterDrawer.tsx?raw';
import recipesCss from './recipes.module.css?raw';
import { FilmsMock, type Film } from './FilmsMock';
import styles from './page.module.css';

// Recipes for building a search with UI SDK's components (2 Dec 2026). Each is one file to copy: UI SDK
// gives the component, its keyboard and its screen reader support, intrface gives the search.

/** The films the search holds now, so a filter's effect shows. */
function Found() {
  const { state } = useSearchContext();
  const films = (state.results ?? []).map(r => r.document as Film);
  return (
    <div className={styles.found}>
      <div className={styles.count}>{films.length} {films.length === 1 ? 'film' : 'films'}</div>
      {films.slice(0, 5).map(f => <div key={f.title}>{f.title} <span className={styles.count}>{f.year}</span></div>)}
    </div>
  );
}

/** A file to copy, shown when opened. */
function Code({ name, code }: { name: string; code: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <Disclosure summary={name}>
      <div className={styles.code}>
        <Button size="micro" variant="secondary" onClick={copy}>{copied ? 'Copied' : 'Copy'}</Button>
        <pre>{code}</pre>
      </div>
    </Disclosure>
  );
}

function Recipe({ title, desc, file, code, children }: { title: string; desc: ReactNode; file: string; code: string; children: ReactNode }) {
  return (
    <section className={styles.section}>
      <h2 className={styles.heading}>{title}</h2>
      <p className={styles.desc}>{desc}</p>
      <div className={styles.demo}><FilmsMock>{children}</FilmsMock></div>
      <Code name={file} code={code} />
    </section>
  );
}

export default function UiSdkRecipesPage() {
  const [opened, setOpened] = useState<string | null>(null);
  return (
    <main className={styles.main}>
      <div className={styles.section}>
        <h1 className={styles.title}>Build with UI SDK</h1>
        <p className={styles.desc}>
          <a href="https://ui-sdk.dev" target="_blank" rel="noreferrer">UI SDK</a> comes with intrface: npm installs it beside it. Its
          components bring the keyboard, focus and screen reader behaviour, intrface's hooks bring the search. Start with intrface's own
          components, and use a recipe for what they don't cover. Each recipe is one file to
          copy into your project, with one stylesheet for all of them, inside your <code>SearchProvider</code>. The films here are filtered
          on the page; with an Indx server behind it, typos are found too. UI SDK is in beta, so a later version may ask for a change.
        </p>
        <Code name="recipes.module.css" code={recipesCss} />
      </div>

      <Recipe title="Search with Cmd+K" file="CommandSearch.tsx" code={commandSearchCode}
        desc={<>UI SDK's Command in a Dialog. <code>filter=&#123;false&#125;</code> keeps the order the search gave, and a pick is counted in
          the dataset's statistics. Give it a <code>SearchProvider</code> of its own in the site's header.</>}>
        <CommandSearch<Film> label="Search films" titleField="title" describe={f => `${f.year}`} onOpen={f => setOpened(f.title)} />
        {opened && <p className={styles.count}>Your page would open {opened}.</p>}
      </Recipe>

      <Recipe title="A filter with thousands of values" file="FacetCombobox.tsx" code={facetComboboxCode}
        desc={<>UI SDK's Combobox over <code>useFacetList</code>: for people, brands or authors. The values are asked for as they are typed,
          each with its count in the visitor's search.</>}>
        <FacetCombobox field="cast" label="With" placeholder="Robert De Niro, Jodie Foster…" />
        <Found />
      </Recipe>

      <Recipe title="Filters in a drawer" file="FilterDrawer.tsx" code={filterDrawerCode}
        desc={<>UI SDK's Drawer around the filter panels you already have, for a phone. It is dragged down to close, and its button says how
          many results the filters leave.</>}>
        <FilterDrawer showLabel={n => `Show ${n} ${n === 1 ? 'film' : 'films'}`}>
          <ValueFilterPanel field="genre" label="Genre" match="any" />
          <ValueFilterPanel field="country" label="Country" match="any" />
          <RangeFilterPanel field="year" label="Year" control="slider" />
        </FilterDrawer>
        <ActiveFiltersPanel layout="row" />
        <Found />
      </Recipe>
    </main>
  );
}
