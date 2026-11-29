import { SystemState } from '@indxsearch/indx-types';
import { IndxApiError } from '../context/IndxApiError';
import { SearchSetupError } from '../context/searchError';

/** What a dataset says about itself before the first search: its fields by role, their types, the
 *  bounds and values of its facets over every record, and its size. */
export interface DatasetInfo {
  initialFacetStats: Record<string, { min: number; max: number }>;
  initialFacetKeys: Record<string, string[]>;
  /** Every facetable field's values over the whole dataset, with their counts, from the blank
   *  search at the start: what AutoFilters plans its panels from (26 Nov 2026). */
  initialFacets: Record<string, { key: string; value: number | null }[]>;
  /** The dataset's filters as its owner set them in the console (GET filter-setup, 26 Nov 2026): what
   *  AutoFilters shows. Null when the server has no such route (an older one) or refused it. */
  filterPlan: import('./filterPlan').PlannedFilter[] | null;
  filterableFields: string[];
  facetableFields: string[];
  sortableFields: string[];
  /**
   * Each field's JSON type as the server reports it ('String', 'Number', 'True', 'False', ...),
   * from GET fields/configuration. A selected value on a 'Number' field is sent as a range with
   * equal limits rather than a value filter: a value filter compares text, so on a number it is
   * slow and misses 129.0 when asked for 129. Empty when the server refused the call (older
   * servers answer 403 to a Search key), in which case every selection is a value filter as before.
   */
  fieldTypes: Record<string, string>;
  /** The fields whose records hold a list of values (isArray in fields/configuration). Empty when
   *  the server refused the call, as `fieldTypes`. */
  listFields?: string[];
  totalDocumentCount: number;
}

export interface InitializeOptions {
  url: string;
  team: string;
  dataset: string;
  preAuthenticatedToken?: string;
  enableDebugLogs?: boolean;
  /** Called once the dataset has answered, before the fields are read: searches may go from then. */
  onToken: (token: string) => void;
}

/**
 * Opens a dataset for searching: checks it exists and the key reaches it, then reads its fields and
 * a blank search's facets. Throws on a failure, explained on the console; the caller keeps it as
 * the search's setup error. No framework: createSearch runs it (until 25 Nov 2026 useIndxAuth).
 */
export async function initializeDataset({
  url,
  team,
  dataset,
  preAuthenticatedToken,
  enableDebugLogs = false,
  onToken,
}: InitializeOptions): Promise<DatasetInfo> {
  try {
    if (!preAuthenticatedToken) {
      console.error('[Auth] ❌ Missing bearer token');
      console.error('[Auth] 💡 Pass preAuthenticatedToken to SearchProvider (create a token on the Indx Dashboard)');
      throw new SearchSetupError('A bearer token is required. Check console for instructions.');
    }
    if (!url) {
      console.error('[Auth] ❌ Missing INDX server URL');
      console.error('[Auth] 💡 Pass a url to SearchProvider');
      throw new SearchSetupError('INDX server URL is required. Check console for instructions.');
    }
    if (!dataset) {
      console.error('[Auth] ❌ Missing dataset name');
      console.error('[Auth] 💡 Pass dataset="your-dataset-name" to SearchProvider');
      throw new SearchSetupError('Dataset name is required. Check console for instructions.');
    }

    if (enableDebugLogs) console.log('[Auth] ✅ Using bearer token');
    const sessionToken = preAuthenticatedToken;

    const authFetch = (fetchUrl: string) =>
      fetch(fetchUrl, {
        method: 'GET',
        headers: { accept: 'text/plain', 'Authorization': `Bearer ${sessionToken}` },
      });

    // Check dataset status. A typo'd dataset name is a clear 404 here; nothing on this path
    // can create a dataset.
    if (enableDebugLogs) console.log('[Auth] 🔍 Checking dataset status...');
    const statusRes = await authFetch(`${url}/api/teams/${team}/datasets/${dataset}/status`);

    if (!statusRes.ok) {
      if (statusRes.status === 401) {
        console.error('[Auth] ❌ Authentication failed (401 Unauthorized)');
        console.error('[Auth] 💡 Your token may be expired or invalid');
        console.error('[Auth] 💡 Create or refresh your token on the Indx Dashboard');
        throw await IndxApiError.fromResponse('Dataset status', statusRes);
      } else if (statusRes.status === 404) {
        console.error('[Auth] ❌ Dataset "' + dataset + '" not found (404)');
        console.error('[Auth] 💡 Available datasets can be checked with: curl -X GET "' + url + '/api/me/datasets" -H "Authorization: Bearer YOUR_TOKEN"');
        console.error('[Auth] 💡 Make sure you spelled the dataset name correctly');
        throw await IndxApiError.fromResponse('Dataset status', statusRes);
      } else {
        // 403 is a key that does not reach this dataset, 409 a dataset that cannot be searched
        // yet; none of them is a connection failure, which this branch used to report.
        console.error('[Auth] ❌ Failed to get dataset status:', statusRes.status);
        throw await IndxApiError.fromResponse('Dataset status', statusRes);
      }
    }

    const statusData = await statusRes.json();
    if (enableDebugLogs) console.log('[Auth] 📊 Dataset status:', statusData);

    // The dataset exists (the status call above also wakes a hibernated one server-side). There
    // is no separate "open": earlier versions sent PUT …/datasets/{name} here, which is the
    // create endpoint and needs write access — so every front-end had to ship a key that could
    // change data. A Search-level API key is all a search UI needs.
    onToken(sessionToken);
    if (enableDebugLogs) console.log('[Auth] ✅ Dataset session established');

    if (statusData.systemState !== undefined && statusData.systemState !== SystemState.Ready) {
      console.warn('[Auth] ⚠️ Dataset is not ready yet. Current state:', statusData.systemState);
      console.warn('[Auth] 💡 Wait for indexing to complete before searching');
    }

    const recordCount = statusData.documentCount ?? statusData.numberOfRecords ?? 0;
    if (recordCount === 0) {
      console.warn('[Auth] ⚠️ Dataset "' + dataset + '" is empty (0 records)');
      console.warn('[Auth] 💡 Add documents to your dataset before searching');
      console.warn('[Auth] 💡 Search will work but return no results');
    } else if (enableDebugLogs) {
      console.log('[Auth] ✅ Dataset has', recordCount, 'records');
    }

    // Fetch field metadata in parallel. The configuration is the one call that may fail
    // without failing initialisation: it needs a server where GET fields/configuration is
    // Search level (25 Sep 2026); an older one answers 403, and then no field has a known
    // type and every selection is a value filter, as before.
    const [filterableRes, facetableRes, sortableRes, configurationRes] = await Promise.all([
      authFetch(`${url}/api/teams/${team}/datasets/${dataset}/fields/filterable`),
      authFetch(`${url}/api/teams/${team}/datasets/${dataset}/fields/facetable`),
      authFetch(`${url}/api/teams/${team}/datasets/${dataset}/fields/sortable`),
      authFetch(`${url}/api/teams/${team}/datasets/${dataset}/fields/configuration`).catch(() => null),
    ]);

    if (!filterableRes.ok) {
      console.error('[Auth] ❌ GetFilterableFields failed:', filterableRes.status);
      throw await IndxApiError.fromResponse('Filterable fields', filterableRes);
    }
    if (!facetableRes.ok) {
      console.error('[Auth] ❌ GetFacetableFields failed:', facetableRes.status);
      throw await IndxApiError.fromResponse('Facetable fields', facetableRes);
    }
    if (!sortableRes.ok) {
      console.error('[Auth] ❌ GetSortableFields failed:', sortableRes.status);
      throw await IndxApiError.fromResponse('Sortable fields', sortableRes);
    }

    const [filterable, facetable, sortable] = await Promise.all([
      filterableRes.json().catch(err => { console.error('Failed to parse GetFilterableFields response:', err); return []; }),
      facetableRes.json().catch(err => { console.error('Failed to parse GetFacetableFields response:', err); return []; }),
      sortableRes.json().catch(err => { console.error('Failed to parse GetSortableFields response:', err); return []; }),
    ]);

    const types: Record<string, string> = {};
    const lists: string[] = [];
    if (configurationRes?.ok) {
      const configuration = await configurationRes.json().catch(err => {
        console.error('Failed to parse GetFieldConfiguration response:', err);
        return [];
      });
      for (const field of configuration ?? []) {
        if (field?.fieldName && field?.fieldType) types[field.fieldName] = field.fieldType;
        if (field?.fieldName && field?.isArray === true) lists.push(field.fieldName);
      }
    } else if (enableDebugLogs) {
      console.log('[Auth] fields/configuration not available', configurationRes?.status,
        '- every selected value will be sent as a value filter');
    }

    // The owner's filters, read beside the blank search; a server without the route answers 404.
    const filterPlanRes: Promise<DatasetInfo['filterPlan']> = authFetch(`${url}/api/teams/${team}/datasets/${dataset}/filter-setup`)
      .then(r => (r.ok ? r.json() : null))
      .then(plan => (Array.isArray(plan) ? plan : null))
      .catch(() => null);

    // Initial blank search to get global facet bounds
    let blankSearchData: any = { facets: {} };
    try {
      const blankSearchResponse = await fetch(`${url}/api/teams/${team}/datasets/${dataset}/search`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({ text: '', maxNumberOfRecordsToReturn: 0, enableFacets: true }),
      });

      if (blankSearchResponse.ok) {
        blankSearchData = await blankSearchResponse.json().catch(err => {
          console.warn('Failed to parse blank search response:', err);
          return { facets: {} };
        });
      } else {
        console.warn('Blank search failed:', blankSearchResponse.status, blankSearchResponse.statusText);
        console.warn('Continuing without initial facet data - facets will be populated after first search');
      }
    } catch (err) {
      console.warn('Blank search error:', err);
      console.warn('Continuing without initial facet data - facets will be populated after first search');
    }

    const newFacetStats: Record<string, { min: number; max: number }> = {};
    if (blankSearchData.facets) {
      for (const [field, values] of Object.entries(blankSearchData.facets)) {
        if (Array.isArray(values) && values.length > 0) {
          const numericValues = (values as any[])
            .map(v => Number(v.key))
            .filter((v: number) => !isNaN(v));
          if (numericValues.length > 0) {
            newFacetStats[field] = {
              min: Math.min(...numericValues),
              max: Math.max(...numericValues),
            };
          }
        }
      }
    }

    const extractedFacetKeys: Record<string, string[]> = {};
    if (blankSearchData.facets) {
      for (const [field, values] of Object.entries(blankSearchData.facets)) {
        if (Array.isArray(values)) {
          extractedFacetKeys[field] = (values as any[]).map(v => v.key);
        }
      }
    }

    return {
      initialFacetStats: newFacetStats,
      initialFacetKeys: extractedFacetKeys,
      filterPlan: await filterPlanRes,
      initialFacets: Object.fromEntries(Object.entries(blankSearchData.facets ?? {}).filter(([, v]) => Array.isArray(v))) as DatasetInfo['initialFacets'],
      filterableFields: filterable || [],
      facetableFields: facetable || [],
      sortableFields: sortable || [],
      fieldTypes: types,
      listFields: lists,
      totalDocumentCount: recordCount,
    };

  } catch (err) {
    console.error('[Auth] ❌ Initialization failed:', err);

    if (err instanceof Error) {
      console.error('[Auth] 💡 Error:', err.message);
    } else if (typeof err === 'object' && err !== null && 'message' in err) {
      console.error('[Auth] 💡 Error:', (err as any).message);
    }

    if (err instanceof TypeError && err.message.includes('fetch')) {
      console.error('[Auth] ❌ Network error - cannot connect to INDX server');
      console.error('[Auth] 💡 Check if the server is running at:', url);
      console.error('[Auth] 💡 Check the url you passed to SearchProvider');
      console.error('[Auth] 💡 For local development, it should be: http://localhost:5001');
    }

    throw err;
  }
}
