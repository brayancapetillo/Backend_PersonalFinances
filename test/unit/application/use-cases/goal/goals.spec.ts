// -Library and tool imports
import { expect } from 'chai'
import sinon from 'sinon'

// -Use case's imports
import { ContributeGoalUseCase } from '@application/use-cases/goal/contributeGoalUseCase'
import { CreateGoalUseCase } from '@application/use-cases/goal/createGoalUseCase'
import { DeleteGoalUseCase } from '@application/use-cases/goal/deleteGoalUseCase'
import { UpdateGoalUseCase } from '@application/use-cases/goal/updateGoalUseCase'

// -Entity's import
import { Goal } from '@domain/entities/goal.entity'

// -Repository's import
import { GoalPrismaRepository } from '@infrastructure/repositories/prisma/goal/goalPrismaRepository'

// -Support's import
import { resultOf } from 'test/support/resultOf'

const OWNER: number = 1
const future: Date = new Date(Date.now() + 86400000)
const goal: Goal = new Goal(7, OWNER, 'Viaje', 1000, 400, future, new Date())

describe('goal use cases', (): void => {
  let goals: sinon.SinonStubbedInstance<GoalPrismaRepository>

  beforeEach((): void => {
    goals = sinon.createStubInstance(GoalPrismaRepository)
    goals.findById.resolves(null)
    goals.findById.withArgs(goal.id).resolves(goal)
    goals.findByUserAndName.resolves(null)
    goals.contribute.resolves(goal)
  })

  afterEach((): void => sinon.restore())

  it('should create a goal that still makes sense, with a name of its own', async (): Promise<void> => {
    const useCase = new CreateGoalUseCase(goals)
    const values = { idUser: OWNER, name: 'Viaje', targetAmount: 1000, currentAmount: 0, targetDate: future }

    expect(await resultOf(useCase.execute(values))).to.equal('done')
    expect(await resultOf(useCase.execute({ ...values, targetDate: new Date(0) }))).to.equal('400 targetDate must be in the future')
    expect(await resultOf(useCase.execute({ ...values, currentAmount: 1001 }))).to.equal('400 currentAmount cannot exceed targetAmount')

    goals.findByUserAndName.resolves(goal)
    expect(await resultOf(useCase.execute(values))).to.equal('409 a goal with that name already exists')
    expect(goals.create.callCount).to.equal(1)
  })

  it('should not lower the target below what is already saved', async (): Promise<void> => {
    const useCase = new UpdateGoalUseCase(goals)

    expect(await resultOf(useCase.execute(goal.id, OWNER, { targetAmount: 399 }))).to.equal('400 currentAmount cannot exceed targetAmount')
    expect(await resultOf(useCase.execute(goal.id, OWNER, { targetAmount: 400 }))).to.equal('done')
  })

  it('should let a goal keep its own name', async (): Promise<void> => {
    goals.findByUserAndName.resolves(goal)
    const useCase = new UpdateGoalUseCase(goals)

    expect(await resultOf(useCase.execute(goal.id, OWNER, { name: goal.name }))).to.equal('done')
    expect(await resultOf(useCase.execute(goal.id, OWNER, { name: 'Casa' }))).to.equal('409 a goal with that name already exists')
  })

  it('should say which way a contribution does not fit', async (): Promise<void> => {
    const useCase = new ContributeGoalUseCase(goals)
    expect(await resultOf(useCase.execute(goal.id, OWNER, 100))).to.equal('done')

    goals.contribute.resolves(null)
    expect(await resultOf(useCase.execute(goal.id, OWNER, 700))).to.equal('400 the contribution exceeds the target amount')
    expect(await resultOf(useCase.execute(goal.id, OWNER, -500))).to.equal('400 the goal cannot hold a negative balance')
  })

  it('should not touch the goals of somebody else', async (): Promise<void> => {
    const actions = [
      async (id: number, user: number) => await new UpdateGoalUseCase(goals).execute(id, user, { name: 'Casa' }),
      async (id: number, user: number) => await new ContributeGoalUseCase(goals).execute(id, user, 1),
      async (id: number, user: number) => await new DeleteGoalUseCase(goals).execute(id, user)
    ]

    for (const action of actions) {
      expect(await resultOf(action(99, OWNER))).to.equal('404 goal not found')
      expect(await resultOf(action(goal.id, OWNER + 1))).to.equal('403 goal does not belong to the user')
    }
    expect([goals.update.called, goals.contribute.called, goals.delete.called]).to.deep.equal([false, false, false])
  })
})
