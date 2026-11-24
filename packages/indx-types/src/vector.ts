import { FilterProxy } from './filters.js';

export interface VectorQueryProxy {
  fieldName?: string | null;
  vector?: number[] | null;
  maxResults?: number;
  filter?: FilterProxy | null;
}

export interface HybridQueryProxy {
  text?: string | null;
  maxNumberOfRecordsToReturn?: number;
  filter?: FilterProxy | null;
  timeOutLimitMilliseconds?: number;
  embeddingField?: string | null;
  vector?: number[] | null;
  alpha?: number;
}

export interface EmbeddingResultEntry {
  documentKey: number;
  /** The key as text (6.0: keys are text); a text key's documentKey is past what a number holds exactly. */
  key?: string;
  score: number;
}
