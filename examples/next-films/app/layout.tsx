import type { ReactNode } from 'react';
import '@indxsearch/intrface/styles.css';
import './app.css';

export const metadata = { title: 'Films' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
