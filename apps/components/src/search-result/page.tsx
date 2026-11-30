import * as neutralLook from '@indxsearch/intrface';
import * as indxLook from '@indxsearch/intrface/indx';
import { LookContext, pick, useLook } from '../mock/useLook';
import { Chip, Base } from '@indxsearch/systm';
import { MockSearchProvider } from '../mock/MockSearchProvider';
import { Spark } from '@indxsearch/pixl';
import styles from './page.module.css';

// The look the page's switch is on (Indx's or neutral), for every place it is drawn.
const SearchResult = pick(neutralLook.SearchResult, indxLook.SearchResult);
const SearchResultRow = pick(neutralLook.SearchResultRow, indxLook.SearchResultRow);
const SearchResultsSkeleton = pick(neutralLook.SearchResultsSkeleton, indxLook.SearchResultsSkeleton);
const Highlight = pick(neutralLook.Highlight, indxLook.Highlight);
const Snippet = pick(neutralLook.Snippet, indxLook.Snippet);


const results = [
  { name: 'Charizard', is_legendary: false, type1: 'fire', type2: 'flying', abilities: ['blaze', 'solar-power'], hp: 78, speed: 100, attack: 84, description: 'Spits fire that is hot enough to melt boulders.' },
  { name: 'Bulbasaur', is_legendary: false, type1: 'grass', type2: 'poison', abilities: ['overgrow', 'chlorophyll'], hp: 45, speed: 45, attack: 49, description: 'A strange seed was planted on its back at birth.' },
  { name: 'Mewtwo', is_legendary: true, type1: 'psychic', type2: '', abilities: ['pressure', 'unnerve'], hp: 106, speed: 130, attack: 110, description: 'A Pokémon created by recombinating Mew\'s genes.' },
];

// A result as a search with a Highlight on the page gives it: the match report says per query word which
// fields met it and how. "fire" met whole in the description, "spit" as the start of "Spits", "char" as
// the start of the name; "boulder" within an edit, which is not marked yet.
const matched = {
  document: results[0],
  match: [
    { word: 'char', fields: [{ field: 'name', how: 'Prefix' as const }] },
    { word: 'spit', fields: [{ field: 'description', how: 'Prefix' as const }] },
    { word: 'fire', fields: [{ field: 'description', how: 'Whole' as const }, { field: 'type1', how: 'Whole' as const }] },
    { word: 'bolders', fields: [{ field: 'description', how: 'OneEdit' as const }] },
  ],
};

function ResultCard({ item }: { item: typeof results[0] }) {
  return (
    <>
      <SearchResultRow variant="title">
        {item.name}
        {item.is_legendary && <Spark color="gold" size={14} />}
        {item.type1 && <Chip>{item.type1}</Chip>}
        {item.type2 && <Chip>{item.type2}</Chip>}
      </SearchResultRow>
      {item.abilities.length > 0 && (
        <SearchResultRow>
          Abilities: {item.abilities.map((a) => <Chip key={a}>{a}</Chip>)}
        </SearchResultRow>
      )}
      <SearchResultRow>
        <Chip>HP: {item.hp}</Chip>
        <Chip>Speed: {item.speed}</Chip>
        <Chip>Attack: {item.attack}</Chip>
      </SearchResultRow>
      <SearchResultRow>{item.description}</SearchResultRow>
    </>
  );
}

export default function SearchResultPage() {
  const { look, switcher } = useLook();
  return (
    <LookContext.Provider value={look}>
    <main className={styles.main}>
      <div className={styles.section}>
        <h1 className={styles.title}>SearchResult</h1>
        <p className={styles.desc}>
          Row wrapper with padding, border, index, score, and skeleton support.
          Use <code>SearchResultRow</code> inside to compose title, tags, and body rows.
        </p>
        {switcher}
      </div>

      <div className={styles.grid}>
        <div className={styles.demo}>
          <h2 className={styles.heading}>Loaded results</h2>
          <Base>
            {results.map((item, i) => (
              <SearchResult key={i} index={i}>
                <ResultCard item={item} />
              </SearchResult>
            ))}
          </Base>
        </div>

        <div className={styles.demo}>
          <h2 className={styles.heading}>The search's words marked: <code>Highlight</code></h2>
          <MockSearchProvider>
            <Base>
              <SearchResult>
                <SearchResultRow variant="title"><Highlight result={matched} field="name" /></SearchResultRow>
                <SearchResultRow><Highlight result={matched} field="description" /></SearchResultRow>
                <SearchResultRow><Snippet result={matched} field="description" words={6} /></SearchResultRow>
              </SearchResult>
            </Base>
          </MockSearchProvider>
          <p className={styles.desc}>
            Exact hits only: a word met whole or as the start of a longer one, in the field it was met in.
            "bolders" was met within a typo and is not marked yet. The last row is a <code>Snippet</code> of six words:
            the part of the description where the words are.
          </p>
        </div>

        <div className={styles.demo}>
          <h2 className={styles.heading}>SearchResultRow variants</h2>
          <Base>
            <SearchResult>
              <SearchResultRow variant="title">Title row — text-base, lv8</SearchResultRow>
              <SearchResultRow>Default row — text-xs, lv5 — tags fit here: <Chip>one</Chip><Chip>two</Chip></SearchResultRow>
              <SearchResultRow>Description row — plain text, same default style</SearchResultRow>
            </SearchResult>
          </Base>
        </div>

        <div className={styles.demo}>
          <h2 className={styles.heading}>Skeleton</h2>
          <Base>
            <SearchResultsSkeleton rows={3} />
          </Base>
        </div>
      </div>
    </main>
    </LookContext.Provider>
  );
}
