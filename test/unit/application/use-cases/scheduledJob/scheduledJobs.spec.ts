// -Library and tool imports
import { expect } from 'chai'
import sinon from 'sinon'

// -Service's and use case's imports
import { MovementAccess } from '@application/services/movement/movementAccess'
import { ScheduledJobAccess } from '@application/services/scheduledJob/scheduledJobAccess'
import { CreateScheduledJobUseCase } from '@application/use-cases/scheduledJob/createScheduledJobUseCase'
import { RunDueJobsUseCase } from '@application/use-cases/scheduledJob/runDueJobsUseCase'
import { UpdateScheduledJobUseCase } from '@application/use-cases/scheduledJob/updateScheduledJobUseCase'

// -Entity's imports
import { Category } from '@domain/entities/category.entity'
import { ScheduledJob } from '@domain/entities/scheduledJob.entity'

// -Repository's imports
import { AccountPrismaRepository } from '@infrastructure/repositories/prisma/account/accountPrismaRepository'
import { CategoryPrismaRepository } from '@infrastructure/repositories/prisma/category/categoryPrismaRepository'
import { ScheduledJobPrismaRepository } from '@infrastructure/repositories/prisma/scheduledJob/scheduledJobPrismaRepository'
import { TransactionTypePrismaRepository } from '@infrastructure/repositories/prisma/transactionType/transactionTypePrismaRepository'

// -Utility's imports
import { clientErrorStatusCodes } from '@shared/constants/http/clientErroStatusCode'
import { toDayString } from '@shared/utils/schedule/schedule'

// -Mocks imports
import { accountMock } from 'test/mocks/account/accountMock'

const day = (value: string): Date => new Date(`${value}T00:00:00.000Z`)

const job = (id: number, nextRunDate: string, lastRunDate: string | null = null): ScheduledJob => new ScheduledJob(
  id, accountMock.id, 1, 1, 'Nómina', 11980, 'semimonthly', null, day('2026-01-01'), false, true,
  day(nextRunDate), lastRunDate !== null ? day(lastRunDate) : null, new Date(), accountMock
)

describe('scheduled jobs use cases', (): void => {
  let repository: sinon.SinonStubbedInstance<ScheduledJobPrismaRepository>
  let accounts: sinon.SinonStubbedInstance<AccountPrismaRepository>
  let access: ScheduledJobAccess
  let clock: sinon.SinonFakeTimers

  beforeEach((): void => {
    // Noon of the 31st in Mexico
    clock = sinon.useFakeTimers({ now: new Date('2026-12-31T18:00:00.000Z'), toFake: ['Date'] })

    repository = sinon.createStubInstance(ScheduledJobPrismaRepository)
    accounts = sinon.createStubInstance(AccountPrismaRepository)
    const categories = sinon.createStubInstance(CategoryPrismaRepository)
    const types = sinon.createStubInstance(TransactionTypePrismaRepository)

    accounts.findById.resolves(accountMock)
    categories.getCategories.resolves([{ id: 1, name: 'Salary', idCategoryType: 1 } as unknown as Category])
    types.getTransactionsType.resolves([{ id: 1, name: 'required' }])
    repository.run.resolves(true)
    repository.create.resolves(job(1, '2026-12-31'))
    repository.update.resolves(job(1, '2027-01-15'))

    access = new ScheduledJobAccess(repository, new MovementAccess(accounts, categories, types))
  })

  afterEach((): void => {
    clock.restore()
    sinon.restore()
  })

  it('should register one transaction per missed day, each with its own date', async (): Promise<void> => {
    repository.findDue.resolves([job(1, '2026-11-30')])

    expect(await new RunDueJobsUseCase(repository).execute()).to.equal(3)
    expect(repository.run.args.map(([id, date, next]) => [id, toDayString(date), toDayString(next)])).to.deep.equal([
      [1, '2026-11-30', '2026-12-15'],
      [1, '2026-12-15', '2026-12-31'],
      [1, '2026-12-31', '2027-01-15']
    ])
  })

  it('should stop when another server already registered the day', async (): Promise<void> => {
    repository.findDue.resolves([job(1, '2026-12-15')])
    repository.run.resolves(false)

    expect(await new RunDueJobsUseCase(repository).execute()).to.equal(0)
    expect(repository.run.callCount).to.equal(1)
  })

  it('should run the rest of the jobs when one fails', async (): Promise<void> => {
    sinon.stub(console, 'error')
    repository.findDue.resolves([job(1, '2026-12-31'), job(2, '2026-12-31')])
    repository.run.onFirstCall().rejects(new Error('database error'))

    expect(await new RunDueJobsUseCase(repository).execute()).to.equal(1)
    expect(repository.run.lastCall.args[0]).to.equal(2)
  })

  it('should include today in the first run and never the past', async (): Promise<void> => {
    await new CreateScheduledJobUseCase(repository, access).execute(job(0, '2026-12-31'), accountMock.idUser)

    expect(toDayString(repository.create.firstCall.args[1])).to.equal('2026-12-31')
  })

  it('should not run twice on the same day when it is edited after running', async (): Promise<void> => {
    repository.findById.resolves(job(1, '2027-01-15', '2026-12-31'))

    await new UpdateScheduledJobUseCase(repository, access).execute(1, job(1, '2027-01-15'), accountMock.idUser)

    expect(toDayString(repository.update.firstCall.args[2])).to.equal('2027-01-15')
  })

  it('should refuse an account or a job of another user', async (): Promise<void> => {
    repository.findById.resolves(job(1, '2026-12-31'))

    for (const attempt of [
      async () => await new CreateScheduledJobUseCase(repository, access).execute(job(0, '2026-12-31'), accountMock.idUser + 1),
      async () => await new UpdateScheduledJobUseCase(repository, access).execute(1, job(1, '2026-12-31'), accountMock.idUser + 1)
    ]) {
      let status: number | undefined
      try { await attempt() } catch (error: any) { status = error.status }

      expect(status).to.equal(clientErrorStatusCodes.FORBIDDEN)
    }

    expect(repository.create.callCount + repository.update.callCount).to.equal(0)
  })
})
