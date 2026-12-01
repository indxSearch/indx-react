# Examples

Two film searches built with intrface, over the **films** dataset: about 25,000 well-known films from
Wikidata with their year, directors, cast, genres, countries, languages and running time. The data is
CC0, so you may copy these examples into anything.

| Example | What it shows |
|---|---|
| [`vite-films`](./vite-films) | A search page in React with Vite: the field, filters, sort, highlights, pages, and the search kept in the address |
| [`next-films`](./next-films) | The same page in the Next.js App Router, with the first search rendered on the server (`loadSearchState`) |

Both use intrface's neutral look, which takes the page's own font and colours.

## Get the films dataset

The films ship with Indx. On your Indx server, open the console, choose your team and **Start from a
demo**, or make it with one request:

```bash
curl -X POST https://localhost:5001/api/teams/my-team/demo-datasets/films \
  -H "Authorization: Bearer <a key with Full access>"
```

It is created, configured and indexed in a few seconds, as `films`.

Then make a **Search only** key for the team (Account, API keys), limited to `films`. That key is what
the page sends from the browser.

## Run one

```bash
cd vite-films            # or next-films
cp .env.example .env.local
# fill in the server URL, the Search key and your team
npm install
npm run dev
```

## A local server's certificate

An Indx server on your own machine answers on `https://localhost:5001` with the .NET development
certificate. Your browser trusts it once `dotnet dev-certs https --trust` has run, but Node keeps its
own list, so the Next.js example's server-side search fails with a certificate error. Hand Node the
certificate:

```bash
cd next-films
dotnet dev-certs https --export-path ./localhost-dev-cert.pem --format Pem --no-password
rm localhost-dev-cert.key   # the private key comes along; Node needs only the certificate
NODE_EXTRA_CA_CERTS=./localhost-dev-cert.pem npm run dev
```

The Vite example searches from the browser alone and needs nothing extra.
