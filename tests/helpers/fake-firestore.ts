import type {
  CollectionLike,
  DocRefLike,
  DocSnapLike,
  FirestoreLike,
  QueryLike,
} from "@/lib/db/firestore-types";

type Row = Record<string, unknown>;

/** In-memory stand-in for the Firestore subset used by FirebaseRepository. */
export class FakeFirestore implements FirestoreLike {
  readonly data = new Map<string, Map<string, Row>>();
  writes = 0;

  private col(name: string) {
    if (!this.data.has(name)) this.data.set(name, new Map());
    return this.data.get(name)!;
  }

  collection(name: string): CollectionLike {
    const store = () => this.col(name);
    const snap = (id: string, row?: Row): DocSnapLike => ({
      id,
      exists: row !== undefined,
      data: () => (row ? structuredClone(row) : undefined),
    });
    const doc = (id: string): DocRefLike => ({
      get: async () => snap(id, store().get(id)),
      set: async (d) => {
        this.writes++;
        store().set(id, structuredClone(d));
      },
      create: async (d) => {
        if (store().has(id)) throw Object.assign(new Error("exists"), { code: 6 });
        this.writes++;
        for (const v of Object.values(d)) {
          if (v === undefined) throw new Error("undefined value in Firestore document");
        }
        store().set(id, structuredClone(d));
      },
      update: async (d) => {
        const cur = store().get(id);
        if (!cur) throw Object.assign(new Error("not found"), { code: 5 });
        this.writes++;
        store().set(id, { ...cur, ...structuredClone(d) });
      },
      delete: async () => {
        this.writes++;
        store().delete(id);
      },
    });
    const query = (
      filters: Array<[string, string, unknown]>,
      order: [string, "asc" | "desc"] | null,
      lim: number | null
    ): QueryLike => ({
      where: (f, op, v) => query([...filters, [f, op, v]], order, lim),
      orderBy: (f, dir = "asc") => query(filters, [f, dir], lim),
      limit: (n) => query(filters, order, n),
      get: async () => {
        let rows = [...store().entries()].filter(([, r]) =>
          filters.every(([f, op, v]) => {
            const x = r[f] as string | number;
            if (op === "==") return x === v;
            if (op === ">=") return x >= (v as string | number);
            return x <= (v as string | number);
          })
        );
        if (order) {
          const [f, dir] = order;
          rows.sort(([, a], [, b]) => {
            const c = String(a[f] ?? "").localeCompare(String(b[f] ?? ""));
            return dir === "asc" ? c : -c;
          });
        }
        if (lim !== null) rows = rows.slice(0, lim);
        return { docs: rows.map(([id, r]) => snap(id, r)) };
      },
    });
    return { ...query([], null, null), doc };
  }
}
