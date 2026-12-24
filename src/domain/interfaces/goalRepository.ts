/**
 * @file goalRepository.ts
 * @description This interface defines the contract for goal repository operations.
 * It includes retrieval by user and CRUD operations.
 *
 * @module Repositories/Goal
 */

// -DTO's import
import { updateGoalDTO } from '@application/dtos/goal/goal.dto'

// -Entity's import
import { Goal } from '@domain/entities/goal.entity'

/**
 * @interface IGoalRepository
 * @description Defines the methods required for the goal repository.
 */
export interface IGoalRepository {
  findById: (id: number) => Promise<Goal | null>
  findByUser: (idUser: number) => Promise<Goal[]>
  findByUserAndName: (idUser: number, name: string) => Promise<Goal | null>
  create: (goal: Goal) => Promise<Goal>
  update: (id: number, goal: updateGoalDTO) => Promise<Goal>
  /** Adds to the balance in the database; null when it would leave zero..target. */
  contribute: (goal: Goal, amount: number) => Promise<Goal | null>
  delete: (id: number) => Promise<void>
}
