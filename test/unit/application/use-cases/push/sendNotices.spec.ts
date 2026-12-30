// -Library and tool imports
import { expect } from 'chai'
import sinon from 'sinon'

// -Use case's import
import { SendNoticesUseCase } from '@application/use-cases/push/sendNoticesUseCase'

// -Entity's imports
import { PushSubscription } from '@domain/entities/pushSubscription.entity'

// -Repository's and service's imports
import { BudgetPrismaRepository } from '@infrastructure/repositories/prisma/budget/budgetPrismaRepository'
import { PushPrismaRepository } from '@infrastructure/repositories/prisma/push/pushPrismaRepository'
import { ScheduledJobPrismaRepository } from '@infrastructure/repositories/prisma/scheduledJob/scheduledJobPrismaRepository'
import { TransactionPFPrismaRepository } from '@infrastructure/repositories/prisma/transactionPF/transactionPFPrismaRepository'
import { UserPFPrismaRepository } from '@infrastructure/repositories/prisma/userPF/userPFPrismaRepository'
import { PushService } from '@infrastructure/services/push/push.service'

/** Noon in Mexico City. */
const NOON: Date = new Date('2026-03-10T18:00:00.000Z')
const NIGHT: Date = new Date('2026-03-11T05:00:00.000Z')

const browser = (endpoint: string, language: string = 'es'): PushSubscription => new PushSubscription(1, endpoint, 'p256dh', 'auth', language, 'MXN')

describe('SendNoticesUseCase', (): void => {
  let push: sinon.SinonStubbedInstance<PushPrismaRepository>
  let users: sinon.SinonStubbedInstance<UserPFPrismaRepository>
  let budgets: sinon.SinonStubbedInstance<BudgetPrismaRepository>
  let transactions: sinon.SinonStubbedInstance<TransactionPFPrismaRepository>
  let jobs: sinon.SinonStubbedInstance<ScheduledJobPrismaRepository>
  let service: sinon.SinonStubbedInstance<PushService>
  let claimed: Set<string>
  let publicKey: string | null

  const run = async (now: Date = NOON): Promise<number> => await new SendNoticesUseCase(push, users, budgets, transactions, jobs, service).execute(now)
  const titles = (): string[] => service.send.getCalls().map(({ args }) => (args[1]).title)

  beforeEach((): void => {
    push = sinon.createStubInstance(PushPrismaRepository)
    users = sinon.createStubInstance(UserPFPrismaRepository)
    budgets = sinon.createStubInstance(BudgetPrismaRepository)
    transactions = sinon.createStubInstance(TransactionPFPrismaRepository)
    jobs = sinon.createStubInstance(ScheduledJobPrismaRepository)
    service = sinon.createStubInstance(PushService)
    claimed = new Set()
    publicKey = 'key'
    Object.defineProperty(service, 'publicKey', { get: () => publicKey })

    push.findAll.resolves([browser('a')])
    push.claim.callsFake(async (_idUser: number, key: string) => {
      const isNew: boolean = !claimed.has(key)
      claimed.add(key)

      return isNew
    })
    push.release.callsFake(async (_idUser: number, key: string) => { claimed.delete(key) })
    push.categoryNames.callsFake(async (language: string) => new Map([[7, language === 'es' ? 'Comida' : 'Food']]))
    users.findAccountsByUserId.resolves([])
    budgets.findByUserInRange.resolves([])
    transactions.sumExpensesByCategory.resolves([])
    jobs.findByUser.resolves([])
    service.send.resolves('sent')
  })

  afterEach((): void => sinon.restore())

  const card = (dueDate: string, creditUsed: number = 500): void => {
    users.findAccountsByUserId.resolves([{ id: 3, name: 'Oro', creditUsed, paymentDueDate: new Date(`${dueDate}T00:00:00.000Z`), accountType: { name: 'Credit' } }] as any)
  }

  it('should send nothing at night or without keys', async (): Promise<void> => {
    card('2026-03-11')

    expect(await run(NIGHT)).to.equal(0)
    publicKey = null
    expect(await run()).to.equal(0)
    expect(service.send.called).to.equal(false)
  })

  it('should tell about a card once, and only when something is owed', async (): Promise<void> => {
    card('2026-03-11', 0)
    expect(await run()).to.equal(0)

    card('2026-03-11')
    expect([await run(), await run()]).to.deep.equal([1, 0])
    expect((service.send.firstCall.args[1]).body).to.equal('Vence mañana. Debes $500.00.')

    card('2026-03-17')
    expect(await run()).to.equal(0)
  })

  it('should tell about the payment of this month with the dates of a card from months ago, unless it is archived', async (): Promise<void> => {
    card('2025-11-13')
    expect(await run()).to.equal(1)
    expect((service.send.firstCall.args[1]).body).to.equal('Vence en 3 días. Debes $500.00.')

    // Paid or not, the day after it is due the next one counts
    card('2026-03-09')
    expect(await run()).to.equal(0)

    const [account] = await users.findAccountsByUserId(1)
    users.findAccountsByUserId.resolves([{ ...account, paymentDueDate: new Date('2026-03-10T00:00:00.000Z'), isArchived: true }] as any)
    expect(await run()).to.equal(0)
  })

  it('should warn about a budget and again when it is exceeded, in the language of each browser', async (): Promise<void> => {
    push.findAll.resolves([browser('a'), browser('b', 'en')])
    budgets.findByUserInRange.resolves([{ id: 9, idCategory: 7, amount: 100, category: { name: 'Food' } }] as any)
    transactions.sumExpensesByCategory.resolves([{ idCategory: 7, total: 80 }])
    expect(await run()).to.equal(1)

    transactions.sumExpensesByCategory.resolves([{ idCategory: 7, total: 100.01 }])
    expect(await run()).to.equal(1)
    expect(titles()).to.deep.equal(['Comida está cerca del límite', 'Food is close to the limit', 'Te pasaste en Comida', 'You went over on Food'])
  })

  it('should tell what was registered that day', async (): Promise<void> => {
    const base = { amount: 11980, category: { categoryType: { name: 'Income' } } }
    jobs.findByUser.resolves([
      { ...base, id: 1, name: 'Nómina', lastRunDate: new Date('2026-03-10T00:00:00.000Z') },
      { ...base, id: 2, name: 'Otra', lastRunDate: new Date('2026-03-09T00:00:00.000Z') }
    ] as any)

    expect(await run()).to.equal(1)
    expect((service.send.firstCall.args[1]).body).to.equal('$11,980.00')
  })

  it('should forget a browser that is gone, and try again when it failed', async (): Promise<void> => {
    card('2026-03-11')
    service.send.resolves('failed')
    expect(await run()).to.equal(0)
    service.send.resolves('sent')
    expect(await run()).to.equal(1)

    card('2026-03-10')
    service.send.resolves('gone')
    expect(await run()).to.equal(0)
    expect(push.forget.calledOnceWith('a')).to.equal(true)
  })
})
