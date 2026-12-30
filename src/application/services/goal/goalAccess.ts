/**
 * @file goalAccess.ts
 * @description Checks shared by the use cases that write the goals of a user.
 * @module Services/Goal
 */

// -Entity's imports
import { Account } from '@domain/entities/account.entity'
import { Goal } from '@domain/entities/goal.entity'
import { GoalMovement } from '@domain/entities/goalMovement.entity'

// -Repository's imports
import { AccountPrismaRepository } from '@infrastructure/repositories/prisma/account/accountPrismaRepository'
import { GoalPrismaRepository } from '@infrastructure/repositories/prisma/goal/goalPrismaRepository'

// -Constant's import
import { isCreditAccountType } from '@shared/constants/finance/accountType'

// -Utility's import for HTTP responses and error handling
import { clientErrorStatusCodes } from '@shared/constants/http/clientErroStatusCode'
import { HttpError } from '@shared/utils/error/httpError'

/**
 * @class GoalAccess
 * @description Guards the goals of a user and what they point at.
 */
export class GoalAccess {
  constructor (
    private readonly goalRepository: GoalPrismaRepository,
    private readonly accountRepository: AccountPrismaRepository
  ) {}

  /**
   * A goal, as long as it belongs to the caller.
   *
   * @param {number} goalId - Goal to read.
   * @param {number} idUser - The caller, taken from the access token.
   * @returns {Promise<Goal>}
   * @throws {HttpError} When it does not exist or belongs to somebody else.
   */
  public async ownedGoal (goalId: number, idUser: number): Promise<Goal> {
    const goal: Goal | null = await this.goalRepository.findById(goalId)
    if (goal === null) throw new HttpError(clientErrorStatusCodes.NOT_FOUND, 'goal not found')
    if (goal.idUser !== idUser) throw new HttpError(clientErrorStatusCodes.FORBIDDEN, 'goal does not belong to the user')

    return goal
  }

  /**
   * A goal that has movements of its own. One that follows an account changes
   * with the movements of the account.
   *
   * @param {number} goalId - Goal to read.
   * @param {number} idUser - The caller, taken from the access token.
   * @returns {Promise<Goal>}
   * @throws {HttpError} When it cannot be used, or it follows an account.
   */
  public async goalWithMovements (goalId: number, idUser: number): Promise<Goal> {
    const goal: Goal = await this.ownedGoal(goalId, idUser)
    if (goal.idAccount !== null) throw new HttpError(clientErrorStatusCodes.CONFLICT, 'the goal follows an account')

    return goal
  }

  /**
   * One of the movements of a goal.
   *
   * @param {Goal} goal - The goal, with its movements.
   * @param {number} idMovement - Movement to look for.
   * @returns {GoalMovement}
   * @throws {HttpError} When the goal does not have it.
   */
  public movementOf (goal: Goal, idMovement: number): GoalMovement {
    const movement: GoalMovement | undefined = goal.movements.find((item: GoalMovement) => item.id === idMovement)
    if (movement === undefined) throw new HttpError(clientErrorStatusCodes.NOT_FOUND, 'goal movement not found')

    return movement
  }

  /**
   * Checks that a goal can follow an account: what a credit card has is a debt,
   * not savings.
   *
   * @param {number} idAccount - The account.
   * @param {number} idUser - The caller, taken from the access token.
   * @returns {Promise<void>}
   * @throws {HttpError} When it is not of the caller, or cannot be followed.
   */
  public async validateAccount (idAccount: number, idUser: number): Promise<void> {
    const account: Account | null = await this.accountRepository.findById(idAccount)
    if (account === null) throw new HttpError(clientErrorStatusCodes.NOT_FOUND, 'account not found')
    if (account.idUser !== idUser) throw new HttpError(clientErrorStatusCodes.FORBIDDEN, 'the account does not belong to the authenticated user')
    if (account.isArchived) throw new HttpError(clientErrorStatusCodes.BAD_REQUEST, 'the account is archived')
    if (isCreditAccountType(account.accountType?.name)) throw new HttpError(clientErrorStatusCodes.BAD_REQUEST, 'a goal cannot follow a credit card')
  }

  /**
   * What to answer when a movement does not fit in its goal.
   *
   * @param {number} amount - What was going to change in the goal.
   * @returns {HttpError}
   */
  public doesNotFit (amount: number): HttpError {
    return new HttpError(clientErrorStatusCodes.BAD_REQUEST, amount < 0 ? 'the goal cannot hold a negative balance' : 'the contribution exceeds the target amount')
  }
}
