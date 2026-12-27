/**
 * @file scheduledJobRepository.ts
 * @description This interface defines the contract for scheduled job repository
 * operations. It includes CRUD operations and registering a run.
 *
 * @module Repositories/ScheduledJob
 */

// -DTO's import
import { saveScheduledJobDTO } from '@application/dtos/scheduledJob/scheduledJob.dto'

// -Entity's import
import { ScheduledJob } from '@domain/entities/scheduledJob.entity'

/**
 * @interface IScheduledJobRepository
 * @description Defines the methods required for the scheduled job repository.
 */
export interface IScheduledJobRepository {
  findById: (id: number) => Promise<ScheduledJob | null>
  findByUser: (idUser: number) => Promise<ScheduledJob[]>
  /** Active jobs whose day has come, whether it is today or was missed. */
  findDue: (day: Date) => Promise<ScheduledJob[]>
  create: (job: saveScheduledJobDTO, nextRunDate: Date) => Promise<ScheduledJob>
  update: (id: number, job: saveScheduledJobDTO, nextRunDate: Date) => Promise<ScheduledJob>
  setActive: (id: number, isActive: boolean, nextRunDate: Date) => Promise<ScheduledJob>
  /** Registers the transaction of a day; false when somebody else already did. */
  run: (id: number, day: Date, nextRunDate: Date) => Promise<boolean>
  delete: (id: number) => Promise<void>
}
