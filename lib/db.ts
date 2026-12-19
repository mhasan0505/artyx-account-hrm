import { AsyncLocalStorage } from 'node:async_hooks'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/client'
import { Pool } from 'pg'

export const DATABASE_UNAVAILABLE_MESSAGE =
  'Database is currently unavailable. Please try again shortly.'

const PRISMA_CLIENT_VERSION = '2026-ceo-cap-table-v1'

type PrismaClientFactory = (options: {
  adapter: PrismaPg
  log: ('query' | 'error' | 'warn')[]
}) => PrismaClient

interface RequestPrismaContext {
  connectionString?: string
  clientFactory?: PrismaClientFactory
  pool?: Pool
  client?: PrismaClient
}

const requestPrismaStore = new AsyncLocalStorage<RequestPrismaContext>()

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
  prismaVersion: string | undefined
}

function createPoolAndClient(
  overrideConnectionString?: string,
  isWorkerRequest = false,
  clientFactory?: PrismaClientFactory
): { pool?: Pool; client: PrismaClient } {
  if (process.env.VITEST || process.env.NODE_ENV === 'test') {
    if (!process.env.DATABASE_URL_TEST) {
      return {
        pool: undefined,
        client: new Proxy({} as PrismaClient, {
          get(_target, prop) {
            if (prop === 'then' || prop === Symbol.toStringTag || prop === 'constructor') {
              return undefined
            }
            throw new Error(
              `ABORT: Integration test attempted to access prisma.${String(prop)} without DATABASE_URL_TEST. Integration tests must use DATABASE_URL_TEST containing "test" in host or database name. Never fall back to .env.local's DATABASE_URL.`
            )
          },
        }),
      }
    }
  }

  const connectionString =
    (process.env.VITEST || process.env.NODE_ENV === 'test')
      ? process.env.DATABASE_URL_TEST!
      : (overrideConnectionString ||
        process.env.DATABASE_URL ||
        'postgresql://postgres:postgres@localhost:5432/postgres')

  // Determine SSL configuration based on the connection string.
  // - Neon / hosted Postgres: requires SSL, skip cert verification.
  // - Local / VPS Postgres without sslmode in URL: disable SSL entirely.
  const needsSsl = /sslmode=require|sslmode=verify-full|neon\.tech|ssl=/.test(
    connectionString
  )

  const parsedMax = process.env.DATABASE_POOL_MAX
    ? parseInt(process.env.DATABASE_POOL_MAX, 10)
    : 5
  const safeMax = Number.isFinite(parsedMax) && parsedMax > 0 ? parsedMax : 5
  // Cloudflare Workers allows at most 6 simultaneous outbound connections per invocation.
  const poolMax = isWorkerRequest ? Math.min(safeMax, 4) : safeMax

  const pool = new Pool({
    connectionString,
    ssl: needsSsl ? { rejectUnauthorized: false } : undefined,
    // Cap connections per instance so we don't exhaust database limits
    // when running across multiple serverless / containerized instances.
    max: poolMax,
    // Release idle connections quickly to allow PgBouncer / Neon pooler reuse.
    idleTimeoutMillis: isWorkerRequest ? 5_000 : 10_000,
    // Headroom for database cold starts.
    connectionTimeoutMillis: 15_000,
  })

  const adapter = new PrismaPg(pool)
  const log: ('query' | 'error' | 'warn')[] =
    process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error']
  const client = clientFactory
    ? clientFactory({ adapter, log })
    : new PrismaClient({ adapter, log })

  return { pool, client }
}

/**
 * Runs a Cloudflare Worker request with a request-scoped PrismaClient/pg.Pool.
 * Avoids cross-request socket reuse ("Cannot perform I/O on behalf of a different request")
 * and ensures the pool stays alive until streaming SSR responses finish, then closes cleanly.
 */
export async function runWithRequestPrisma<T>(
  connectionString: string | undefined,
  fn: () => Promise<T>,
  ctx?: { waitUntil?: (promise: Promise<unknown>) => void },
  clientFactory?: PrismaClientFactory
): Promise<T> {
  const store: RequestPrismaContext = { connectionString, clientFactory }
  let cleanupScheduled = false

  const cleanup = () => {
    if (cleanupScheduled) return
    cleanupScheduled = true
    const pool = store.pool
    store.pool = undefined
    store.client = undefined
    if (pool) {
      const endPromise = pool.end().catch(() => {})
      if (typeof ctx?.waitUntil === 'function') {
        ctx.waitUntil(endPromise)
      }
    }
  }

  return requestPrismaStore.run(store, async () => {
    try {
      const result = await fn()
      if (
        result instanceof Response &&
        result.status !== 101 &&
        result.status !== 204 &&
        result.status !== 205 &&
        result.status !== 304 &&
        result.body &&
        !result.body.locked
      ) {
        const { readable, writable } = new TransformStream<Uint8Array, Uint8Array>({
          flush() {
            cleanup()
          },
        })
        const pipePromise = result.body
          .pipeTo(writable)
          .catch(() => {})
          .finally(() => cleanup())

        if (typeof ctx?.waitUntil === 'function') {
          ctx.waitUntil(pipePromise)
        }

        return new Response(readable, {
          status: result.status,
          statusText: result.statusText,
          headers: result.headers,
        }) as T
      }

      cleanup()
      return result
    } catch (error) {
      cleanup()
      throw error
    }
  })
}

function extractErrorMessages(error: unknown): string[] {
  if (!error || typeof error !== 'object') return []

  const record = error as Record<string, unknown>
  const messages: string[] = []

  if (typeof record.message === 'string') messages.push(record.message)

  const meta = record.meta
  if (meta && typeof meta === 'object') {
    const driverAdapterError = (meta as Record<string, unknown>)
      .driverAdapterError
    if (driverAdapterError && typeof driverAdapterError === 'object') {
      const adapterRecord = driverAdapterError as Record<string, unknown>
      if (typeof adapterRecord.message === 'string') {
        messages.push(adapterRecord.message)
      }

      const cause = adapterRecord.cause
      if (cause && typeof cause === 'object') {
        const causeRecord = cause as Record<string, unknown>
        if (typeof causeRecord.message === 'string') {
          messages.push(causeRecord.message)
        }
        if (typeof causeRecord.code === 'string') {
          messages.push(causeRecord.code)
        }
      }
    }
  }

  return messages
}

export function isPrismaDatabaseUnavailableError(error: unknown) {
  if (!error || typeof error !== 'object') return false

  const record = error as Record<string, unknown>
  if (
    record.code === 'P1001' ||
    record.code === 'ECONNREFUSED' ||
    record.code === 'ETIMEDOUT' ||
    record.code === 'ENOTFOUND'
  ) {
    return true
  }

  return extractErrorMessages(error).some(
    message =>
      message.includes("Can't reach database server") ||
      message.includes('DatabaseNotReachable') ||
      message.includes('ENOTFOUND') ||
      message.includes('ECONNREFUSED') ||
      message.includes('ETIMEDOUT') ||
      // Neon / pg errors when the server is waking up or the pooler drops the
      // connection mid-flight.
      message.includes('Connection terminated') ||
      message.includes('timeout exceeded when trying to connect') ||
      message.includes('connection timeout')
  )
}

export function getPrismaDatabaseErrorMessage(error: unknown) {
  return isPrismaDatabaseUnavailableError(error)
    ? DATABASE_UNAVAILABLE_MESSAGE
    : null
}

export async function withDatabaseReadFallback<T>(
  operation: () => Promise<T>,
  fallback: T,
  context?: string
) {
  // Neon free-tier databases can take 10-15 s to wake from suspend.
  // Retry transient connection errors once before giving up.
  const MAX_RETRIES = 2
  const RETRY_DELAY_MS = 2_000

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      return await operation()
    } catch (error) {
      const isTransient = isPrismaDatabaseUnavailableError(error)

      if (isTransient && attempt < MAX_RETRIES) {
        console.warn(
          `[db] Attempt ${attempt}/${MAX_RETRIES} failed${context ? ` in ${context}` : ''}, retrying in ${RETRY_DELAY_MS}ms…`
        )
        await new Promise(r => setTimeout(r, RETRY_DELAY_MS))
        continue
      }

      if (!isTransient) {
        throw error
      }

      console.error(
        `[db] All ${MAX_RETRIES} attempts failed${context ? ` in ${context}` : ''}, falling back to safe read value`,
        error
      )

      return fallback
    }
  }

  // Unreachable but satisfies TypeScript.
  return fallback
}

function getActivePrismaClient(): PrismaClient {
  const reqStore = requestPrismaStore.getStore()
  if (reqStore) {
    if (!reqStore.client) {
      const { pool, client } = createPoolAndClient(
        reqStore.connectionString,
        true,
        reqStore.clientFactory
      )
      reqStore.pool = pool
      reqStore.client = client
    }
    return reqStore.client
  }

  // On Node.js (local dev, scripts, Vercel/VPS), lazily cache a single global Pool.
  if (
    !globalForPrisma.prisma ||
    globalForPrisma.prismaVersion !== PRISMA_CLIENT_VERSION ||
    !('projectTask' in (globalForPrisma.prisma as unknown as Record<string, unknown>)) ||
    !('teamChatMessage' in (globalForPrisma.prisma as unknown as Record<string, unknown>)) ||
    !('ceoVaultItem' in (globalForPrisma.prisma as unknown as Record<string, unknown>)) ||
    !('passwordResetToken' in (globalForPrisma.prisma as unknown as Record<string, unknown>)) ||
    !('executiveTask' in (globalForPrisma.prisma as unknown as Record<string, unknown>)) ||
    !('journalEntry' in (globalForPrisma.prisma as unknown as Record<string, unknown>)) ||
    !('revenueSchedule' in (globalForPrisma.prisma as unknown as Record<string, unknown>)) ||
    !('revenueRecognitionLine' in (globalForPrisma.prisma as unknown as Record<string, unknown>)) ||
    !('recurringCommitment' in (globalForPrisma.prisma as unknown as Record<string, unknown>)) ||
    !('guardrailConfig' in (globalForPrisma.prisma as unknown as Record<string, unknown>)) ||
    !('cashFlowScenario' in (globalForPrisma.prisma as unknown as Record<string, unknown>)) ||
    !('agencyAnnualGoal' in (globalForPrisma.prisma as unknown as Record<string, unknown>)) ||
    !('podTarget' in (globalForPrisma.prisma as unknown as Record<string, unknown>)) ||
    !('retainerEvent' in (globalForPrisma.prisma as unknown as Record<string, unknown>)) ||
    !('salesOpportunity' in (globalForPrisma.prisma as unknown as Record<string, unknown>)) ||
    !('valuationProfile' in (globalForPrisma.prisma as unknown as Record<string, unknown>)) ||
    !('shareholder' in (globalForPrisma.prisma as unknown as Record<string, unknown>)) ||
    !('investorSegment' in (globalForPrisma.prisma as unknown as Record<string, unknown>)) ||
    !('investor' in (globalForPrisma.prisma as unknown as Record<string, unknown>))
  ) {
    globalForPrisma.prisma = createPoolAndClient(undefined, false).client
    globalForPrisma.prismaVersion = PRISMA_CLIENT_VERSION
  }

  return globalForPrisma.prisma
}

export const prisma: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    if (prop === 'then') {
      return undefined
    }
    const client = getActivePrismaClient()
    const value = Reflect.get(client, prop, client)
    return typeof value === 'function' ? value.bind(client) : value
  },
  has(_target, prop) {
    return prop in getActivePrismaClient()
  },
  ownKeys() {
    return Reflect.ownKeys(getActivePrismaClient())
  },
  getOwnPropertyDescriptor(_target, prop) {
    return Reflect.getOwnPropertyDescriptor(getActivePrismaClient(), prop)
  },
})
