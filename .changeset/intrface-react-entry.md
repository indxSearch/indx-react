---
'@indxsearch/intrface': minor
---

New `@indxsearch/intrface/react`: the provider, the hooks and the bindings without any components, for a React page that draws its own search. It brings no styles and does not load `@indxsearch/systm`, so nothing of intrface's look reaches your page. The main entry is unchanged and still has everything, and the package now tells bundlers which files have side effects, so components you do not use can be left out of your bundle.
