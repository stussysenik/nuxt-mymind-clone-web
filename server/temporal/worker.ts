// Standalone Temporal worker entrypoint. Run it alongside `nuxt dev`:
//
//   temporal server start-dev      # local Temporal (no Docker)
//   pnpm worker                    # this process
//
// It polls the `mymind-queue` task queue and runs AI enrichment durably, so a
// crash/restart resumes exactly where it left off. Env is loaded from `.env`
// because this is a plain Node process, not Nitro.

try {
  process.loadEnvFile('.env')
} catch {
  // No .env file (e.g. CI / env already injected) — fall back to process env.
}

import { Worker } from '@temporalio/worker'
import * as activities from './activities'

async function run() {
  const worker = await Worker.create({
    workflowsPath: new URL('./workflows.ts', import.meta.url).pathname,
    activities,
    taskQueue: 'mymind-queue'
  })

  console.log('[temporal] worker listening on task queue "mymind-queue"')
  await worker.run()
}

run().catch((err) => {
  console.error('[temporal] worker failed:', err)
  process.exit(1)
})
