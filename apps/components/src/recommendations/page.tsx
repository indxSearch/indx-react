import { useState } from 'react';
import { Tabs } from '@indxsearch/systm';
import { ModelsVariant } from './models';
import { ProductVariant } from './product';
import { CategoriesVariant } from './categories';
import { StorefrontVariant } from './storefront';
import styles from './page.module.css';

// A mockup: the Recommendations section of a dataset (Nov 2026), from
// Notes/Anders/recommendations-research-2026-11-20.md. Built from behaviour, not embeddings:
// it works without a visitor id, gets more with a session or a subject the shop sends after
// consent, and is extended through Observr, which proposes and never applies by itself.
// Four views of one design rather than competing variants. Nothing here talks to a server.

type View = 'models' | 'product' | 'categories' | 'storefront';

const ABOUT: Record<View, string> = {
  models: 'The section’s first page: every model, grouped by what the site has to send for it, with whether it is ready, what it learned from, and what fills its rail when it has nothing.',
  product: 'One product’s rails as the owner sees them, each pick with where it came from. Observr’s word sits beside the pick it is about, as a proposal with a yes and a no.',
  categories: 'The category graph that gives a new product its Goes with on day one: learned from orders, or proposed by Observr from the taxonomy. With the map of the shop’s own category names to Google’s, and what is rising.',
  storefront: 'The product page a visitor sees. Without consent it already has three rails; a session and a signed-in customer add the rest.',
};

export default function RecommendationsMockup() {
  // ?view=models|product|categories|storefront opens one, so each can be linked to.
  const [view, setView] = useState<View>(() => {
    const asked = new URLSearchParams(window.location.search).get('view');
    return asked === 'product' || asked === 'categories' || asked === 'storefront' ? asked : 'models';
  });
  const choose = (v: string) => {
    setView(v as View);
    const url = new URL(window.location.href);
    url.searchParams.set('view', v);
    window.history.replaceState(null, '', url);
  };

  return (
    <main className={styles.main}>
      <div className={styles.section}>
        <h1 className={styles.pageTitle}>Recommendations</h1>
        <p className={styles.desc}>
          Rails learned from what people search for, choose and buy. Mock data: a home goods shop with 5,120 products and 90 days of orders.
        </p>
      </div>
      <Tabs value={view} onValueChange={choose} items={[
        { label: 'Models', value: 'models' },
        { label: 'A product', value: 'product' },
        { label: 'Category graph', value: 'categories' },
        { label: 'On the site', value: 'storefront' },
      ]} />
      <p className={styles.note}>{ABOUT[view]}</p>
      {view === 'models' && <ModelsVariant />}
      {view === 'product' && <ProductVariant />}
      {view === 'categories' && <CategoriesVariant />}
      {view === 'storefront' && <StorefrontVariant />}
    </main>
  );
}
