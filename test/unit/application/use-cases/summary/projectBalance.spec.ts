// -Library and tool imports
import { expect } from 'chai'
import sinon from 'sinon'

// -Use case's import
import { ProjectBalanceUseCase } from '@application/use-cases/summary/projectBalanceUseCase'

// -Entity's imports
import { Account } from '@domain/entities/account.entity'
import { ScheduledJob } from '@domain/entities/scheduledJob.entity'

// -Repository's imports
import { ScheduledJobPrismaRepository } from '@infrastructure/repositories/prisma/scheduledJob/scheduledJobPrismaRepository'
import { UserPFPrismaRepository } from '@infrastructure/repositories/prisma/userPF/userPFPrismaRepository'

const DAY: Date = new Date('2026-03-10T00:00:00.000Z')

const job = (name: string, amount: number, type: string, changes: object): ScheduledJob => ({
  name, amount, idAccount: 1, isActive: true, frequency: 'monthly', dayOfMonth: 20, category: { categoryType: { name: type } }, ...changes
}) as unknown as ScheduledJob

describe('ProjectBalanceUseCase', (): void => {
  let users: sinon.SinonStubbedInstance<UserPFPrismaRepository>
  let jobs: sinon.SinonStubbedInstance<ScheduledJobPrismaRepository>

  const project = async (list: ScheduledJob[]): Promise<any> => {
    jobs.findByUser.resolves(list)

    return await new ProjectBalanceUseCase(users, jobs).execute(1, DAY)
  }

  beforeEach((): void => {
    users = sinon.createStubInstance(UserPFPrismaRepository)
    jobs = sinon.createStubInstance(ScheduledJobPrismaRepository)
    users.findAccountsByUserId.resolves([
      { id: 1, balance: 1000.1, accountType: { name: 'Debit' } },
      { id: 2, balance: 200.2, accountType: { name: 'cash' } },
      { id: 3, balance: 0, creditUsed: 5000, accountType: { name: 'Credit' } }
    ] as unknown as Account[])
  })

  afterEach((): void => sinon.restore())

  it('should stay the same with nothing scheduled, without counting the cards', async (): Promise<void> => {
    expect(await project([])).to.deep.equal({ until: '2026-03-31', balance: 1200.3, projected: 1200.3, lowest: null, cardCharges: 0, movements: [] })
  })

  it('should follow every run until the end of the month', async (): Promise<void> => {
    const { projected, movements } = await project([job('Clases', 100, 'Home', { frequency: 'weekly', startDate: DAY, nextRunDate: new Date('2026-03-17T00:00:00.000Z') })])

    expect(movements.map(({ day }: any) => day)).to.deep.equal(['2026-03-17', '2026-03-24', '2026-03-31'])
    expect(projected).to.equal(900.3)
  })

  it('should warn about the lowest point, with the expenses of a day before its income', async (): Promise<void> => {
    const nextRunDate: Date = new Date('2026-03-15T00:00:00.000Z')
    const { projected, lowest } = await project([
      job('Nómina', 3000, 'Income', { startDate: nextRunDate, nextRunDate, dayOfMonth: 15 }),
      job('Renta', 1500, 'Home', { startDate: nextRunDate, nextRunDate, dayOfMonth: 15 })
    ])

    expect(lowest).to.deep.equal({ day: '2026-03-15', balance: -299.7 })
    expect(projected).to.equal(2700.3)
  })

  it('should leave out what is paused, what comes later and what goes to a card', async (): Promise<void> => {
    const nextRunDate: Date = new Date('2026-03-20T00:00:00.000Z')
    const { projected, cardCharges } = await project([
      job('Pausado', 10, 'Home', { startDate: nextRunDate, nextRunDate, isActive: false }),
      job('Abril', 10, 'Home', { startDate: nextRunDate, nextRunDate: new Date('2026-04-01T00:00:00.000Z') }),
      job('Streaming', 199, 'Home', { startDate: nextRunDate, nextRunDate, idAccount: 3 })
    ])

    expect(projected).to.equal(1200.3)
    expect(cardCharges).to.equal(199)
  })
})
