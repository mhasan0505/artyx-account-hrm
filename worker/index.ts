import handler from 'vinext/server/fetch-handler'
import type { PrismaClient as NodePrismaClient } from '@prisma/client'
import { PrismaClient as WorkerPrismaClient } from '../lib/generated/prisma-worker/client'
import { runWithRequestPrisma } from '../lib/db'

interface WorkerEnv {
  DATABASE_URL?: string
  [key: string]: unknown
}

interface WorkerExecutionContext {
  waitUntil?: (promise: Promise<unknown>) => void
  passThroughOnException?: () => void
}

const fetchHandler = handler as unknown as {
  fetch: (
    request: Request,
    env?: WorkerEnv,
    ctx?: WorkerExecutionContext
  ) => Promise<Response>
}

const worker = {
  async fetch(
    request: Request,
    env: WorkerEnv,
    ctx: WorkerExecutionContext
  ): Promise<Response> {
    const dbUrl =
      typeof env?.DATABASE_URL === 'string' && env.DATABASE_URL.length > 0
        ? env.DATABASE_URL
        : process.env.DATABASE_URL

    return runWithRequestPrisma(
      dbUrl,
      () => fetchHandler.fetch(request, env, ctx),
      ctx,
      (options) =>
        new WorkerPrismaClient(options) as unknown as NodePrismaClient
    )
  },
}

export default worker
