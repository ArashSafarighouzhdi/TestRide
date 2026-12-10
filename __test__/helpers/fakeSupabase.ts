
type Row = Record<string, unknown>;
type Result = { data: unknown; error: { message: string; code?: string } | null; count?: number | null };

type Options = {
  unique?: Record<string, string[][]>;
  fail?: { table: string; op: string; message?: string };
  user?: { id: string } | null;
};

const DEFAULTS: Record<string, Row> = {
  availability_rules: { is_active: true, slot_duration_minutes: 30 },
  availability_slots: { is_open: true },
  dealer_motorcycle_variants: { is_available: true },
  dealer_motorcycles: {
    allow_customer_configuration: false,
    currency: "SEK",
    is_available_for_test_rides: true,
    minimum_booking_notice_hours: 2,
    test_ride_duration_minutes: 30,
  },
  dealer_photos: { sort_order: 0 },
  motorcycle_inventory_units: { status: "available" },
  bookings: { status: "pending_dealer_confirmation" },
};

let nextId = 1;
const newId = () => {
  const hex = String(nextId++).padStart(12, "0");
  return `00000000-0000-4000-8000-${hex}`;
};

const compare = (a: unknown, b: unknown) => {
  if (a === b) return 0;
  if (a === null || a === undefined) return -1;
  if (b === null || b === undefined) return 1;
  return String(a) < String(b) ? -1 : 1;
};

class Query implements PromiseLike<Result> {
  private op: "select" | "insert" | "update" | "delete" | "upsert" = "select";
  private payload: Row[] = [];
  private changes: Row = {};
  private conflict: string[] = [];
  private filters: ((row: Row) => boolean)[] = [];
  private orders: { column: string; ascending: boolean }[] = [];
  private from = 0;
  private to = Infinity;
  private mode: "many" | "single" | "maybeSingle" = "many";
  private returning = false;
  private head = false;
  private countRows = false;

  constructor(
    private store: Record<string, Row[]>,
    private table: string,
    private options: Options,
    private log: { table: string; op: string; payload?: unknown }[],
  ) {}

  select(_columns?: string, config?: { count?: string; head?: boolean }) {
    if (this.op === "select") {
      this.head = Boolean(config?.head);
      this.countRows = Boolean(config?.count);
    } else {
      this.returning = true;
    }
    return this;
  }

  insert(rows: Row | Row[]) {
    this.op = "insert";
    this.payload = Array.isArray(rows) ? rows : [rows];
    return this;
  }

  upsert(rows: Row | Row[], config?: { onConflict?: string }) {
    this.op = "upsert";
    this.payload = Array.isArray(rows) ? rows : [rows];
    this.conflict = (config?.onConflict ?? "id").split(",").map((column) => column.trim());
    return this;
  }

  update(changes: Row) {
    this.op = "update";
    this.changes = changes;
    return this;
  }

  delete() {
    this.op = "delete";
    return this;
  }

  private where(test: (row: Row) => boolean) {
    this.filters.push(test);
    return this;
  }

  eq(column: string, value: unknown) {
    return this.where((row) => row[column] === value);
  }
  neq(column: string, value: unknown) {
    return this.where((row) => row[column] !== value);
  }
  is(column: string, value: unknown) {
    return this.where((row) => (row[column] ?? null) === value);
  }
  in(column: string, values: unknown[]) {
    return this.where((row) => values.includes(row[column]));
  }
  gt(column: string, value: unknown) {
    return this.where((row) => compare(row[column], value) > 0);
  }
  gte(column: string, value: unknown) {
    return this.where((row) => compare(row[column], value) >= 0);
  }
  lt(column: string, value: unknown) {
    return this.where((row) => compare(row[column], value) < 0);
  }
  lte(column: string, value: unknown) {
    return this.where((row) => compare(row[column], value) <= 0);
  }
  not(column: string, operator: string, value: string) {
    if (operator !== "in") throw new Error(`fakeSupabase: not(${operator}) is not supported`);
    const values = value.replace(/^\(|\)$/g, "").split(",").filter(Boolean);
    return this.where((row) => !values.includes(String(row[column])));
  }

  order(column: string, config?: { ascending?: boolean }) {
    this.orders.push({ column, ascending: config?.ascending ?? true });
    return this;
  }
  range(from: number, to: number) {
    this.from = from;
    this.to = to;
    return this;
  }
  limit(count: number) {
    this.to = this.from + count - 1;
    return this;
  }
  single() {
    this.mode = "single";
    return this;
  }
  maybeSingle() {
    this.mode = "maybeSingle";
    return this;
  }

  private rows() {
    return (this.store[this.table] ??= []);
  }

  private matching() {
    return this.rows().filter((row) => this.filters.every((test) => test(row)));
  }

  private duplicate(row: Row, ignore?: Row) {
    for (const columns of this.options.unique?.[this.table] ?? []) {
      const clash = this.rows().find(
        (other) => other !== ignore && columns.every((column) => other[column] === row[column]),
      );
      if (clash) return true;
    }
    return false;
  }

  private shape(rows: Row[]): Result {
    const copies = rows.map((row) => ({ ...row }));

    if (this.mode === "single") {
      return copies.length === 1
        ? { data: copies[0], error: null }
        : { data: null, error: { message: "JSON object requested, multiple (or no) rows returned", code: "PGRST116" } };
    }
    if (this.mode === "maybeSingle") {
      return { data: copies[0] ?? null, error: null };
    }
    return { data: copies, error: null };
  }

  private run(): Result {
    this.log.push({ table: this.table, op: this.op, payload: this.op === "update" ? this.changes : this.payload });

    const fail = this.options.fail;
    if (fail && fail.table === this.table && fail.op === this.op) {
      return { data: null, error: { message: fail.message ?? "fake failure" } };
    }

    if (this.op === "select") {
      let rows = this.matching();
      for (const { column, ascending } of [...this.orders].reverse()) {
        rows = [...rows].sort((a, b) => compare(a[column], b[column]) * (ascending ? 1 : -1));
      }
      const total = rows.length;
      rows = rows.slice(this.from, this.to === Infinity ? undefined : this.to + 1);
      if (this.head) return { data: null, error: null, count: total };
      const result = this.shape(rows);
      return this.countRows ? { ...result, count: total } : result;
    }

    if (this.op === "insert") {
      const added: Row[] = [];
      for (const row of this.payload) {
        const full = { id: newId(), ...DEFAULTS[this.table], ...row };
        if (this.duplicate(full)) {
          return { data: null, error: { message: "duplicate key value", code: "23505" } };
        }
        added.push(full);
      }
      this.rows().push(...added);
      return this.returning || this.mode !== "many" ? this.shape(added) : { data: null, error: null };
    }

    if (this.op === "upsert") {
      for (const row of this.payload) {
        const existing = this.rows().find((other) =>
          this.conflict.every((column) => other[column] === row[column]),
        );
        if (existing) Object.assign(existing, row);
        else this.rows().push({ id: newId(), ...DEFAULTS[this.table], ...row });
      }
      return { data: null, error: null };
    }

    if (this.op === "update") {
      const rows = this.matching();
      for (const row of rows) Object.assign(row, this.changes);
      return this.returning || this.mode !== "many" ? this.shape(rows) : { data: null, error: null };
    }

    const rows = this.matching();
    this.store[this.table] = this.rows().filter((row) => !rows.includes(row));
    return this.returning ? this.shape(rows) : { data: null, error: null };
  }

  then<A = Result, B = never>(
    resolve?: ((value: Result) => A | PromiseLike<A>) | null,
    reject?: ((reason: unknown) => B | PromiseLike<B>) | null,
  ): PromiseLike<A | B> {
    return Promise.resolve()
      .then(() => this.run())
      .then(resolve, reject);
  }
}

export const createFakeSupabase = (tables: Record<string, Row[]> = {}, options: Options = {}) => {
  const store: Record<string, Row[]> = {};
  for (const [name, rows] of Object.entries(tables)) {
    store[name] = rows.map((row) => ({ ...row }));
  }

  const log: { table: string; op: string; payload?: unknown }[] = [];
  const files: Record<string, string[]> = {};

  const client = {
    auth: {
      getUser: async () => ({ data: { user: options.user ?? null }, error: null }),
    },
    from: (table: string) => new Query(store, table, options, log),
    storage: {
      from: (bucket: string) => ({
        remove: async (paths: string[]) => {
          files[bucket] = (files[bucket] ?? []).filter((path) => !paths.includes(path));
          return { data: null, error: null };
        },
        upload: async (path: string) => {
          (files[bucket] ??= []).push(path);
          return { data: { path }, error: null };
        },
        getPublicUrl: (path: string) => ({
          data: { publicUrl: `https://storage.test/${bucket}/${path}` },
        }),
      }),
    },
  };

  return {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    client: client as any,
    table: (name: string) => store[name] ?? [],
    files,
    log,
  };
};
