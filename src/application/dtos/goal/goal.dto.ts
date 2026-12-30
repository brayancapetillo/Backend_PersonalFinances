/**
 * @file goal.dto.ts
 * @description Data that crosses the application boundary for the goals.
 * @module DTO/Goal
 */

// -Entity's imports
import { Goal } from '@domain/entities/goal.entity'
import { GoalMovement } from '@domain/entities/goalMovement.entity'

/** `currentAmount` is what it starts with, and does not count when it follows an account. */
export type createGoalDTO = Pick<Goal, 'idUser' | 'name' | 'targetAmount' | 'currentAmount' | 'targetDate'> & Partial<Pick<Goal, 'idAccount'>>

/**
 * The fields of a goal that can change after it was created. What it holds is
 * not one of them: it changes with its movements, or with its account.
 */
export interface updateGoalDTO {
  name?: string
  targetAmount?: number
  targetDate?: Date
  /** Account to follow; null to go back to movements of its own. */
  idAccount?: number | null
}

/** Money put into a goal, or taken out of it when the amount is negative. */
export type saveGoalMovementDTO = Pick<GoalMovement, 'amount' | 'note' | 'movementDate'>
