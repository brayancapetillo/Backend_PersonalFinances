/**
 * @file goalRepository.ts
 * @description Contract of the repository of the goals and their movements.
 * @module Repositories/Goal
 */

// -DTO's imports
import { createGoalDTO, saveGoalMovementDTO, updateGoalDTO } from '@application/dtos/goal/goal.dto'

// -Entity's imports
import { Goal } from '@domain/entities/goal.entity'
import { GoalMovement } from '@domain/entities/goalMovement.entity'

/**
 * @interface IGoalRepository
 * @description Defines the methods required for the goal repository.
 */
export interface IGoalRepository {
  findById: (id: number) => Promise<Goal | null>
  findByUser: (idUser: number) => Promise<Goal[]>
  findByUserAndName: (idUser: number, name: string) => Promise<Goal | null>
  /** What it starts with becomes its first movement. */
  create: (goal: createGoalDTO) => Promise<Goal>
  /** When it stops following an account, it keeps what the account had. */
  update: (goal: Goal, changes: updateGoalDTO) => Promise<Goal>
  /** Null when what the goal would hold does not fit in it. */
  addMovement: (goal: Goal, movement: saveGoalMovementDTO) => Promise<GoalMovement | null>
  /** Null when what the goal would hold does not fit in it, or somebody else changed the movement first. */
  updateMovement: (goal: Goal, previous: GoalMovement, movement: saveGoalMovementDTO) => Promise<GoalMovement | null>
  /** False when the goal would hold less than nothing without it. */
  deleteMovement: (goal: Goal, movement: GoalMovement) => Promise<boolean>
  delete: (id: number) => Promise<void>
}
