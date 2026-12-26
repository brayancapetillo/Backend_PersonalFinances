/**
 * @file setup.ts
 * @description What every integration test needs before starting.
 * @module Test/Support
 */

// -Support's import: it reads the configuration and has to go first
import { cleanDatabase } from 'test/support/testDatabase'

// -Library and tool imports
import morgan from 'morgan'
import Sinon from 'sinon'

// -Prisma client's import
import prisma from '@infrastructure/database/prisma/prismaClient'

// -Service's import
import { MailService } from '@infrastructure/services/mail/mail.service'

/** Apart from the one of each test, so restoring theirs does not send emails. */
const mail: Sinon.SinonSandbox = Sinon.createSandbox()

before(async (): Promise<void> => {
  // Without one line for each request the result of the tests can be read
  morgan.token('method', () => undefined)

  await cleanDatabase()

  // The routes are loaded with dynamic imports, which finish after the file that asks for them
  await import('src/main/app')
  await new Promise((resolve) => setImmediate(resolve))
})

beforeEach((): void => {
  // Nothing leaves the computer; whoever needs the emails reads them from here
  mail.stub(MailService.prototype, 'send').resolves()
})

afterEach((): void => mail.restore())

after(async (): Promise<void> => await prisma.$disconnect())
