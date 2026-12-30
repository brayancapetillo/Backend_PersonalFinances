/**
 * @file testDatabase.ts
 * @description What keeps the tests away from any database that is not theirs.
 * @module Test/Support
 */

// -Config's import: it reads the file of the environment, so it goes before the client
import '@shared/config/config'

// -Prisma client's import
import prisma from '@infrastructure/database/prisma/prismaClient'

/** How the name of a database for tests ends. */
const TEST_SUFFIX: RegExp = /_test$/i

/**
 * The address of the test database.
 *
 * @returns {string}
 * @throws {Error} When there is none, or its name does not say that it is for tests.
 */
export const testDatabaseUrl = (): string => {
  const url: string = process.env.DATABASE_URL ?? ''
  const name: string = url.match(/;\s*(?:database|initial catalog)\s*=\s*\{?([^;}]+)/i)?.[1].trim() ?? ''

  if (process.env.NODE_ENV !== 'test' || !TEST_SUFFIX.test(name)) {
    throw new Error(`The tests delete everything in their database, and "${name}" does not end in _test. Copy .env.test.example as .env.test.local`)
  }

  return url
}

/**
 * Deletes everything the users registered. The catalogues stay.
 *
 * @returns {Promise<void>}
 */
export const cleanDatabase = async (): Promise<void> => {
  testDatabaseUrl()

  // From the ones that point to others to the ones that are pointed at
  await prisma.transfer.deleteMany()
  await prisma.receipt.deleteMany()
  await prisma.transactionPF.deleteMany()
  await prisma.installmentPlan.deleteMany()
  await prisma.scheduledJob.deleteMany()
  await prisma.budget.deleteMany()
  await prisma.goal.deleteMany()
  await prisma.account.deleteMany()
  await prisma.category.deleteMany({ where: { idUser: { not: null } } })
  await prisma.pushSubscription.deleteMany()
  await prisma.sentNotice.deleteMany()
  await prisma.syncedOperation.deleteMany()
  await prisma.emailToken.deleteMany()
  await prisma.recoveryCode.deleteMany()
  await prisma.userPF.deleteMany()
}
