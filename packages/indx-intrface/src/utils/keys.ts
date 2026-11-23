/** A record's key as the server takes it back (20 Nov 2026: keys are text). A text key comes as
 *  its text, since the number a server holds it under is past what a JavaScript number holds
 *  exactly; a number key as the number, as before. */
export function recordKey(record: { documentKey: number; key?: string | null }): number | string {
  return record.key != null && record.key !== String(record.documentKey) ? record.key : record.documentKey;
}

/** The key in an event's body: `key` for a text key, `documentKey` for a number. */
export function keyBody(key: number | string): { key: string } | { documentKey: number } {
  return typeof key === 'string' ? { key } : { documentKey: key };
}
