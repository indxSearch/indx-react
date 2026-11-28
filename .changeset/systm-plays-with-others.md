---
'@indxsearch/systm': major
---

systm now sits well on a page that has styles of its own, such as Tailwind or shadcn. Nothing looks different.

- The tokens whose names Tailwind and shadcn also use are renamed: `--spacing`, `--radius`, `--font-mono` and `--text-2xs` to `--text-4xl` are now `--indx-spacing`, `--indx-radius`, `--indx-font-mono` and `--indx-text-2xs` to `--indx-text-4xl`, with the same values. Before, loading systm changed a Tailwind page's spacing (`p-6` was 30px), rounding (`rounded-lg` was 1px) and text sizes (`text-sm` was 16px). If your own CSS reads one of these tokens, rename it.
- The stylesheet is in a cascade layer, `systm`. Your page's styles now win over systm's without `!important`.
