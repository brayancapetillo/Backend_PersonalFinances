// -Library and tool imports
import { expect } from 'chai'
import sinon from 'sinon'

// -Service's import
import { GoalAccess } from '@application/services/goal/goalAccess'

// -Use case's imports
import { ContributeGoalUseCase } from '@application/use-cases/goal/contributeGoalUseCase'
import { CreateGoalUseCase } from '@application/use-cases/goal/createGoalUseCase'
import { DeleteGoalMovementUseCase } from '@application/use-cases/goal/deleteGoalMovementUseCase'
import { DeleteGoalUseCase } from '@application/use-cases/goal/deleteGoalUseCase'
import { UpdateGoalMovementUseCase } from '@application/use-cases/goal/updateGoalMovementUseCase'
import { UpdateGoalUseCase } from '@application/use-cases/goal/updateGoalUseCase'

// -DTO's import
import { saveGoalMovementDTO } from '@application/dtos/goal/goal.dto'

// -Entity's imports
import { Account } from '@domain/entities/account.entity'
import { Goal } from '@domain/entities/goal.entity'
import { GoalMovement } from '@domain/entities/goalMovement.entity'

// -Repository's imports
import { AccountPrismaRepository } from '@infrastructure/repositories/prisma/account/accountPrismaRepository'
import { GoalPrismaRepository } from '@infrastructure/repositories/prisma/goal/goalPrismaRepository'

// -Support's import
import { resultOf } from 'test/support/resultOf'

const OWNER: number = 1
const future: Date = new Date(Date.now() + 86400000)
const saved: GoalMovement = new GoalMovement(3, 7, 400, '', 'manual', new Date(), new Date())
const goal: Goal = new Goal(7, OWNER, 'Viaje', 1000, 400, future, new Date(), null, null, [saved])
const following: Goal = new Goal(8, OWNER, 'Casa', 1000, 1500, future, new Date(), 5, 'Nómina')

/** A movement of a goal. */
const movement = (amount: number): saveGoalMovementDTO => ({ amount, note: 'Imprevisto', movementDate: new Date() })

describe('goal use cases', (): void => {
  let goals: sinon.SinonStubbedInstance<GoalPrismaRepository>
  let accounts: sinon.SinonStubbedInstance<AccountPrismaRepository>
  let access: GoalAccess

  beforeEach((): void => {
    goals = sinon.createStubInstance(GoalPrismaRepository)
    goals.findById.resolves(null)
    goals.findById.withArgs(goal.id).resolves(goal)
    goals.findByUserAndName.resolves(null)
    goals.findById.withArgs(following.id).resolves(following)
    goals.addMovement.resolves(saved)
    goals.updateMovement.resolves(saved)
    goals.deleteMovement.resolves(true)
    accounts = sinon.createStubInstance(AccountPrismaRepository)
    access = new GoalAccess(goals, accounts)
  })

  afterEach((): void => sinon.restore())

  it('should create a goal that still makes sense, with a name of its own', async (): Promise<void> => {
    const useCase = new CreateGoalUseCase(goals, access)
    const values = { idUser: OWNER, name: 'Viaje', targetAmount: 1000, currentAmount: 0, targetDate: future }

    expect(await resultOf(useCase.execute(values))).to.equal('done')
    expect(await resultOf(useCase.execute({ ...values, targetDate: new Date(0) }))).to.equal('400 targetDate must be in the future')
    expect(await resultOf(useCase.execute({ ...values, currentAmount: 1001 }))).to.equal('400 currentAmount cannot exceed targetAmount')

    goals.findByUserAndName.resolves(goal)
    expect(await resultOf(useCase.execute(values))).to.equal('409 a goal with that name already exists')
    expect(goals.create.callCount).to.equal(1)
  })

  it('should not lower the target below what is already saved', async (): Promise<void> => {
    const useCase = new UpdateGoalUseCase(goals, access)

    expect(await resultOf(useCase.execute(goal.id, OWNER, { targetAmount: 399 }))).to.equal('400 currentAmount cannot exceed targetAmount')
    expect(await resultOf(useCase.execute(goal.id, OWNER, { targetAmount: 400 }))).to.equal('done')
  })

  it('should let a goal keep its own name', async (): Promise<void> => {
    goals.findByUserAndName.resolves(goal)
    const useCase = new UpdateGoalUseCase(goals, access)

    expect(await resultOf(useCase.execute(goal.id, OWNER, { name: goal.name }))).to.equal('done')
    expect(await resultOf(useCase.execute(goal.id, OWNER, { name: 'Casa' }))).to.equal('409 a goal with that name already exists')
  })

  it('should say which way a contribution does not fit', async (): Promise<void> => {
    const useCase = new ContributeGoalUseCase(goals, access)
    expect(await resultOf(useCase.execute(goal.id, OWNER, movement(100)))).to.equal('done')

    goals.addMovement.resolves(null)
    expect(await resultOf(useCase.execute(goal.id, OWNER, movement(700)))).to.equal('400 the contribution exceeds the target amount')
    expect(await resultOf(useCase.execute(goal.id, OWNER, movement(-500)))).to.equal('400 the goal cannot hold a negative balance')
  })

  it('should correct and remove the movements of a goal', async (): Promise<void> => {
    const update = new UpdateGoalMovementUseCase(goals, access)
    const remove = new DeleteGoalMovementUseCase(goals, access)

    expect(await resultOf(update.execute(goal.id, saved.id, OWNER, movement(50)))).to.equal('done')
    expect(await resultOf(remove.execute(goal.id, saved.id, OWNER))).to.equal('done')
    expect(await resultOf(update.execute(goal.id, 99, OWNER, movement(50)))).to.equal('404 goal movement not found')
    expect(await resultOf(remove.execute(goal.id, 99, OWNER))).to.equal('404 goal movement not found')

    goals.updateMovement.resolves(null)
    goals.deleteMovement.resolves(false)
    expect(await resultOf(update.execute(goal.id, saved.id, OWNER, movement(1200)))).to.equal('400 the contribution exceeds the target amount')
    expect(await resultOf(update.execute(goal.id, saved.id, OWNER, movement(-10)))).to.equal('400 the goal cannot hold a negative balance')
    expect(await resultOf(remove.execute(goal.id, saved.id, OWNER))).to.equal('400 the goal cannot hold a negative balance')
  })

  it('should leave the movements of a goal that follows an account to the account', async (): Promise<void> => {
    expect(await resultOf(new ContributeGoalUseCase(goals, access).execute(following.id, OWNER, movement(1)))).to.equal('409 the goal follows an account')
    // What the account has can be more than the target
    expect(await resultOf(new UpdateGoalUseCase(goals, access).execute(following.id, OWNER, { targetAmount: 1200 }))).to.equal('done')
  })

  it('should only follow an account of the user that holds money', async (): Promise<void> => {
    const account = (idUser: number, type: 'Debit' | 'Credit', isArchived: boolean = false): Account => {
      const item = new Account(5, idUser, 'Nómina', 1, 1, 100, '1234567890123456', new Date(), new Date())
      return Object.assign(item, { accountType: { id: 1, name: type }, isArchived })
    }
    const follow = async (found: Account | null): Promise<string> => {
      accounts.findById.resolves(found)
      return await resultOf(new UpdateGoalUseCase(goals, access).execute(goal.id, OWNER, { idAccount: 5 }))
    }

    expect(await follow(account(OWNER, 'Debit'))).to.equal('done')
    expect(await follow(null)).to.equal('404 account not found')
    expect(await follow(account(OWNER + 1, 'Debit'))).to.equal('403 the account does not belong to the authenticated user')
    expect(await follow(account(OWNER, 'Credit'))).to.equal('400 a goal cannot follow a credit card')
    expect(await follow(account(OWNER, 'Debit', true))).to.equal('400 the account is archived')
  })

  it('should not touch the goals of somebody else', async (): Promise<void> => {
    const actions = [
      async (id: number, user: number) => await new UpdateGoalUseCase(goals, access).execute(id, user, { name: 'Casa' }),
      async (id: number, user: number) => await new ContributeGoalUseCase(goals, access).execute(id, user, movement(1)),
      async (id: number, user: number) => await new UpdateGoalMovementUseCase(goals, access).execute(id, saved.id, user, movement(1)),
      async (id: number, user: number) => await new DeleteGoalMovementUseCase(goals, access).execute(id, saved.id, user),
      async (id: number, user: number) => await new DeleteGoalUseCase(goals, access).execute(id, user)
    ]

    for (const action of actions) {
      expect(await resultOf(action(99, OWNER))).to.equal('404 goal not found')
      expect(await resultOf(action(goal.id, OWNER + 1))).to.equal('403 goal does not belong to the user')
    }
    expect([goals.update.called, goals.addMovement.called, goals.delete.called]).to.deep.equal([false, false, false])
  })
})
