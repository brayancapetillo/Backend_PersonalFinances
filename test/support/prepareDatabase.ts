/**
 * @file prepareDatabase.ts
 * @description Leaves the test database ready: creates it, applies the migrations and
 * fills in the catalogues the first time.
 *
 * @module Test/Support
 */

// -Node.js imports
import { execSync } from 'child_process'

// -Support's import
import { testDatabaseUrl } from 'test/support/testDatabase'

// -Prisma client's import
import prisma from '@infrastructure/database/prisma/prismaClient'

const run = (command: string): void => {
  execSync(command, { stdio: 'inherit', env: { ...process.env, DATABASE_URL: testDatabaseUrl() } })
}

const main = async (): Promise<void> => {
  run('npx prisma migrate deploy')

  if (await prisma.lenguage.count() === 0) run('npx ts-node -r tsconfig-paths/register prisma/seeds/seeds.ts')
}

main().then(() => process.exit(0), (error: Error) => {
  console.error(error.message)
  process.exit(1)
})
