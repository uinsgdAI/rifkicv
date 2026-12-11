export interface DbPreparedStatement {
  bind(...values: unknown[]): DbPreparedStatement;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  run(): Promise<{ meta: { last_row_id?: number; changes?: number } }>;
}

export interface DbLike {
  prepare(query: string): DbPreparedStatement;
}

export interface MediaObjectLike {
  body: ReadableStream<Uint8Array> | Uint8Array | ArrayBuffer;
  httpMetadata?: { contentType?: string };
}

export interface MediaBucketLike {
  put(
    key: string,
    value: ArrayBuffer | Uint8Array,
    options?: { httpMetadata?: { contentType?: string } }
  ): Promise<unknown>;
  get(key: string): Promise<MediaObjectLike | null>;
  delete(key: string): Promise<unknown>;
}

export interface WorkerEnv {
  DB: DbLike;
  MEDIA: MediaBucketLike;
  ASSETS?: { fetch(request: Request): Promise<Response> };
  TEAM_DOMAIN?: string;
  POLICY_AUD?: string;
  ADMIN_EMAILS?: string;
  ADMIN_SESSION_SECRET?: string;
  ADMIN_PASSCODE?: string;
}
