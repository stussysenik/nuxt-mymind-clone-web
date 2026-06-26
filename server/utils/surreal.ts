// SurrealDB access via an Effect.ts typed layer.
//
// Connection is fully env-driven, so the SAME code runs against Surreal Cloud
// (wss://…surreal.cloud) and a self-hosted box (ws://host:8000/rpc) — only the
// env values change. See `.env.example` for the keys.
//
// Auth: prefer SURREAL_TOKEN (cloud bearer/JWT); fall back to SURREAL_USER/PASS
// (root/system creds, typical for self-hosted). Leave both unset for an
// unauthenticated local dev instance.

import { Surreal } from 'surrealdb'
import { Context, Data, Effect, Layer, Schedule } from 'effect'

// --- Typed error channel (no thrown surprises; handlers map these to status codes) ---
export class SurrealError extends Data.TaggedError('SurrealError')<{ cause: unknown }> {}
export class NotFound extends Data.TaggedError('NotFound')<{ what: string }> {}
export class ValidationError extends Data.TaggedError('ValidationError')<{ message: string }> {}

// --- Service tag: a connected, ns/db-scoped client ---
export class SurrealDb extends Context.Tag('SurrealDb')<SurrealDb, Surreal>() {}

// Retry transient failures on an exponential schedule, capped.
const retryTransient = Schedule.intersect(
  Schedule.exponential('100 millis', 2),
  Schedule.recurs(4)
)

function resolveAuth() {
  const token = process.env.SURREAL_TOKEN
  if (token) return token
  const username = process.env.SURREAL_USER
  const password = process.env.SURREAL_PASS
  if (username && password) return { username, password }
  return undefined
}

const acquire = Effect.gen(function* () {
  const url = process.env.SURREAL_URL
  if (!url) {
    return yield* new SurrealError({ cause: 'SURREAL_URL not configured' })
  }
  const client = new Surreal()
  yield* Effect.tryPromise({
    try: () => client.connect(url, {
      namespace: process.env.SURREAL_NS ?? 'mymind',
      database: process.env.SURREAL_DB ?? 'mymind',
      authentication: resolveAuth()
    }),
    catch: cause => new SurrealError({ cause })
  }).pipe(Effect.retry(retryTransient))
  return client
})

const release = (client: Surreal) =>
  Effect.promise(() => client.close()).pipe(Effect.ignore)

// One connected client per layer scope; disconnected on scope close.
export const SurrealLive = Layer.scoped(
  SurrealDb,
  Effect.acquireRelease(acquire, release)
)

// Run a SurrealQL statement, retried on transient failure, with a typed error.
// `R` is the tuple of per-statement results Surreal returns.
export function query<R extends unknown[] = unknown[]>(
  sql: string,
  bindings?: Record<string, unknown>
) {
  return Effect.gen(function* () {
    const db = yield* SurrealDb
    return yield* Effect.tryPromise({
      try: () => db.query<R>(sql, bindings),
      catch: cause => new SurrealError({ cause })
    }).pipe(Effect.retry(retryTransient))
  })
}

// Interpret a Surreal-backed Effect at the Nitro edge: provides the live layer,
// maps the typed error channel to an H3-friendly result, and runs it.
export function runSurreal<A, E extends SurrealError | NotFound | ValidationError>(
  program: Effect.Effect<A, E, SurrealDb>
): Promise<A> {
  return Effect.runPromise(
    program.pipe(
      Effect.provide(SurrealLive),
      Effect.mapError((e) => {
        const status = e._tag === 'NotFound' ? 404 : e._tag === 'ValidationError' ? 400 : 502
        return createError({ statusCode: status, statusMessage: e._tag, data: e })
      })
    )
  )
}
