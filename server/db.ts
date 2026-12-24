/** The part of a `pg` Pool that the handlers use. */
export interface Db {
  query(text: string, params?: unknown[]): Promise<{ rows: any[] }>;
}
