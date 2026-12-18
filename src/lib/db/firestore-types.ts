/**
 * Minimal structural subset of the Firestore Admin API used by
 * FirebaseRepository. The real `Firestore` satisfies it, and unit tests can
 * inject an in-memory fake.
 */
export interface DocSnapLike {
  id: string;
  exists: boolean;
  data(): Record<string, unknown> | undefined;
}
export interface DocRefLike {
  get(): Promise<DocSnapLike>;
  set(data: Record<string, unknown>): Promise<unknown>;
  create(data: Record<string, unknown>): Promise<unknown>;
  update(data: Record<string, unknown>): Promise<unknown>;
  delete(): Promise<unknown>;
}
export interface QueryLike {
  where(field: string, op: "==" | ">=" | "<=", value: unknown): QueryLike;
  orderBy(field: string, dir?: "asc" | "desc"): QueryLike;
  limit(n: number): QueryLike;
  get(): Promise<{ docs: DocSnapLike[] }>;
}
export interface CollectionLike extends QueryLike {
  doc(id: string): DocRefLike;
}
export interface FirestoreLike {
  collection(name: string): CollectionLike;
}
