import '@indxsearch/intrface/styles.css';
import * as neutralLook from '@indxsearch/intrface';
import * as indxLook from '@indxsearch/intrface/indx';
import type { SectionQuery, SectionAnswer } from '@indxsearch/intrface';
import { Chip } from '@indxsearch/systm';
import { LookContext, pick, useLook } from '../mock/useLook';
import { MockSearchProvider } from '../mock/MockSearchProvider';
import styles from './page.module.css';

const SearchSections = pick(neutralLook.SearchSections, indxLook.SearchSections);
const SearchSection = pick(neutralLook.SearchSection, indxLook.SearchSection);
const SearchInput = pick(neutralLook.SearchInput, indxLook.SearchInput);

// Made-up records of one dataset, each with its kind, as the server's search/groups would split them.
const RECORDS: Record<string, { title: string; meta?: string }[]> = {
  product: [
    { title: 'Sportful Fiandre Pro jacket', meta: '2 499 kr' }, { title: 'Endura Hummvee waterproof jacket', meta: '1 899 kr' },
    { title: 'Gore C5 Gore-Tex jacket', meta: '3 299 kr' }, { title: 'Northwave Extreme winter shoe', meta: '2 899 kr' },
    { title: 'Schwalbe Marathon winter tyre', meta: '549 kr' }, { title: 'GripGrab winter gloves', meta: '599 kr' },
    { title: 'Rapha winter tights', meta: '2 100 kr' }, { title: 'Continental GP5000 tyre', meta: '699 kr' },
  ],
  guide: [
    { title: 'How to dress for winter cycling', meta: '4 min read' }, { title: 'Choosing a waterproof jacket', meta: '6 min read' },
    { title: 'Studded tyres: when and why', meta: '3 min read' }, { title: 'Tyre pressure for wet roads', meta: '5 min read' },
  ],
  category: [{ title: 'Jackets' }, { title: 'Rain jackets' }, { title: 'Winter shoes' }, { title: 'Winter tyres' }, { title: 'Gloves' }, { title: 'Tyres' }],
};

/** search/groups, answered on the page: each section's kind, its titles holding every word typed. */
async function searchSections(sections: SectionQuery[], text: string): Promise<Record<string, SectionAnswer>> {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  const out: Record<string, SectionAnswer> = {};
  for (const s of sections) {
    const kind = /"(\w+)"/.exec(s.filter ?? '')?.[1] ?? 'product';
    const hits = (RECORDS[kind] ?? []).filter(r => words.every(w => r.title.toLowerCase().split(/[\s-]+/).some(t => t.startsWith(w))));
    out[s.name] = { count: hits.length, results: hits.slice(0, s.rows).map((r, i) => ({ documentKey: i, score: 1, position: i + 1, document: r })) };
  }
  return out;
}

function Sections() {
  return (
    <SearchSections empty={<p style={{ color: 'var(--lv5)' }}>Nothing for this.</p>}>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr)', gap: 32, alignItems: 'start' }}>
        <SearchSection name="products" heading="Products" filter='type = "product"' rows={4} layout="grid" minCardWidth={140} seeAll={() => {}}>
          {r => (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span style={{ aspectRatio: '4 / 3', background: 'var(--lv1)', borderRadius: 'var(--indx-radius)' }} />
              <span style={{ font: 'var(--indx-text-sm)' }}>{r.document.title}</span>
              <span style={{ font: 'var(--indx-text-xs)', color: 'var(--lv5)' }}>{r.document.meta}</span>
            </div>
          )}
        </SearchSection>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
          <SearchSection name="categories" heading="Categories" filter='type = "category"' rows={6} layout="chips">
            {r => <Chip>{r.document.title}</Chip>}
          </SearchSection>
          <SearchSection name="guides" heading="Guides" filter='type = "guide"' rows={3} seeAll={() => {}}>
            {r => (
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '7px 0', font: 'var(--indx-text-sm)' }}>
                <span>{r.document.title}</span><span style={{ color: 'var(--lv5)', font: 'var(--indx-text-xs)' }}>{r.document.meta}</span>
              </div>
            )}
          </SearchSection>
        </div>
      </div>
    </SearchSections>
  );
}

export default function SearchSectionsPage() {
  const { look, switcher } = useLook();
  return (
    <LookContext.Provider value={look}>
      <main className={styles.main}>
        <div className={styles.section}>
          <h1 className={styles.title}>SearchSections</h1>
          <p className={styles.desc}>
            One search field over several kinds of records: each <code>SearchSection</code> is a slice of the dataset by its
            filter, with its heading, count and See all, all of them asked in one <code>search/groups</code> call per
            keystroke. A section with nothing steps aside, and <code>empty</code> shows when none has anything. Results sit
            as rows, a grid of cards or chips; the arrow keys go through every section. Try "winter", "jacket", "tyre".
          </p>
          {switcher}
          <p className={styles.note}>The mock answers the sections on the page, from a few made-up records.</p>
        </div>
        <MockSearchProvider initialQuery="winter" answerSections={searchSections}>
          <div style={{ maxWidth: 520, marginBottom: 24 }}><SearchInput /></div>
          <Sections />
        </MockSearchProvider>
      </main>
    </LookContext.Provider>
  );
}
