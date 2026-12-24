/**
 * @file goal.dto.ts
 * @description Data contracts of the goal module.
 * @module DTOs/Goal
 */

// -Entity's import
import { Goal } from '@domain/entities/goal.entity'

/** Body accepted by `POST /goal`. The user comes from the access token. */
export type createGoalDTO = Omit<Goal, 'id' | 'createdAt'>

/** Body accepted by `PUT /goal/:id`. Every field is optional. */
export interface updateGoalDTO {
  name?: string
  targetAmount?: number
  currentAmount?: number
  targetDate?: Date
}

/**
 * Body accepted by `POST /goal/:id/contribution`.
 *
 * The amount is a movement, not a total: the client says how much went in or
 * came out and the server adds it. Sending the new balance instead would make
 * two contributions from different tabs overwrite each other.
 */
export interface contributeGoalDTO {
  amount: number
}
