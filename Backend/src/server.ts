import { createApp } from './app.js'
import { connectDatabase } from './config/db.js'
import { env } from './config/env.js'

async function main() {
  await connectDatabase(env.MONGODB_URI)
  const app = createApp()

  app.listen(env.PORT, () => {
    console.log(`The Cloves Backend (Phase 1) listening on http://localhost:${env.PORT}`)
  })
}

main().catch((err) => {
  console.error('Failed to start server:', err)
  process.exit(1)
})
