/**
 * @file scheduledJobPrismaRepository.ts
 * @description Prisma implementation of the scheduled job repository.
 * @module Repositories/ScheduledJob
 */

// - Prisma's imports
import { Prisma, PrismaClient } from '@prisma/client'

// - DTO's imports
import { saveScheduledJobDTO } from '@application/dtos/scheduledJob/scheduledJob.dto'

// - Entity's imports
import { ScheduledJob } from '@domain/entities/scheduledJob.entity'

// - Interface's imports
import { IScheduledJobRepository } from '@domain/interfaces/scheduledJobRepository'

// - Balance's imports
import { applyToBalances, changeOf, WITH_CATEGORY_TYPE } from '@infrastructure/repositories/prisma/account/accountBalance'

// - Mapper's imports
import { toDomainScheduledJob } from '@infrastructure/mappers/scheduledJob/scheduledJobMapper'

/** Hours added to a day to date its transaction at noon in Mexico: any nearby time zone reads the same day. */
const NOON_OFFSET: number = 18 * 60 * 60 * 1000

/** Relations every read brings along. */
const RELATIONS = { account: true, category: { include: { categoryType: true } } } as const

export class ScheduledJobPrismaRepository implements IScheduledJobRepository {
  private readonly prisma: PrismaClient

  constructor (prisma: PrismaClient) { this.prisma = prisma }

  /**
   * Finds a job by its identifier.
   *
   * @param {number} id - Identifier of the job.
   * @returns {Promise<ScheduledJob | null>} The job, or null when it does not exist.
   */
  public async findById (id: number): Promise<ScheduledJob | null> {
    const job = await this.prisma.scheduledJob.findUnique({ where: { id }, include: RELATIONS })

    return job !== null ? toDomainScheduledJob(job) : null
  }

  /**
   * Jobs of a user, through the accounts they own. The active ones go first,
   * and among them the one that runs sooner.
   *
   * @param {number} idUser - Owner of the accounts.
   * @returns {Promise<ScheduledJob[]>}
   */
  public async findByUser (idUser: number): Promise<ScheduledJob[]> {
    const jobs = await this.prisma.scheduledJob.findMany({
      where: { account: { idUser } },
      include: RELATIONS,
      orderBy: [{ isActive: 'desc' }, { nextRunDate: 'asc' }, { id: 'asc' }]
    })

    return jobs.map((job) => toDomainScheduledJob(job))
  }

  /**
   * Active jobs whose day has come.
   *
   * @param {Date} day - Current day.
   * @returns {Promise<ScheduledJob[]>}
   */
  public async findDue (day: Date): Promise<ScheduledJob[]> {
    const jobs = await this.prisma.scheduledJob.findMany({ where: { isActive: true, nextRunDate: { lte: day } } })

    return jobs.map((job) => toDomainScheduledJob(job))
  }

  /**
   * Stores a new job.
   *
   * @param {saveScheduledJobDTO} job - What the user decided.
   * @param {Date} nextRunDate - First day it runs.
   * @returns {Promise<ScheduledJob>}
   */
  public async create (job: saveScheduledJobDTO, nextRunDate: Date): Promise<ScheduledJob> {
    const savedJob = await this.prisma.scheduledJob.create({ data: { ...job, nextRunDate }, include: RELATIONS })

    return toDomainScheduledJob(savedJob)
  }

  /**
   * Replaces what the user decided about a job.
   *
   * @param {number} id - Identifier of the job.
   * @param {saveScheduledJobDTO} job - The new values.
   * @param {Date} nextRunDate - Next day it runs with them.
   * @returns {Promise<ScheduledJob>}
   */
  public async update (id: number, job: saveScheduledJobDTO, nextRunDate: Date): Promise<ScheduledJob> {
    const updatedJob = await this.prisma.scheduledJob.update({ where: { id }, data: { ...job, nextRunDate }, include: RELATIONS })

    return toDomainScheduledJob(updatedJob)
  }

  /**
   * Pauses or resumes a job.
   *
   * @param {number} id - Identifier of the job.
   * @param {boolean} isActive - Whether it keeps running.
   * @param {Date} nextRunDate - Next day it runs.
   * @returns {Promise<ScheduledJob>}
   */
  public async setActive (id: number, isActive: boolean, nextRunDate: Date): Promise<ScheduledJob> {
    const updatedJob = await this.prisma.scheduledJob.update({ where: { id }, data: { isActive, nextRunDate }, include: RELATIONS })

    return toDomainScheduledJob(updatedJob)
  }

  /**
   * Registers the transaction of a day, moves the balance of its account and
   * moves the job to the next day.
   *
   * They all happen together or not at all, and the day travels in the `where`: if
   * two servers reach the same job, only the first one finds it still waiting
   * for that day, so a payroll can never be registered twice.
   *
   * @param {number} id - Identifier of the job.
   * @param {Date} day - Day being registered.
   * @param {Date} nextRunDate - Day it runs after this one.
   * @returns {Promise<boolean>} False when that day was already registered.
   */
  public async run (id: number, day: Date, nextRunDate: Date): Promise<boolean> {
    return await this.prisma.$transaction(async (transaction: Prisma.TransactionClient): Promise<boolean> => {
      const { count } = await transaction.scheduledJob.updateMany({
        where: { id, isActive: true, nextRunDate: day },
        data: { nextRunDate, lastRunDate: day }
      })

      if (count === 0) return false

      // Read here and not before, so an amount edited a moment ago is the one registered
      const job = await transaction.scheduledJob.findUniqueOrThrow({ where: { id } })

      const registered = await transaction.transactionPF.create({
        data: {
          idAccount: job.idAccount,
          idCategory: job.idCategory,
          idTransactionType: job.idTransactionType,
          amount: job.amount,
          description: job.name,
          thirdParties: false,
          transactionDate: new Date(day.getTime() + NOON_OFFSET),
          movesBalance: true
        },
        include: WITH_CATEGORY_TYPE
      })

      await applyToBalances(transaction, [changeOf(registered)])

      return true
    })
  }

  /**
   * Removes a job. The transactions it already registered stay.
   *
   * @param {number} id - Identifier of the job.
   * @returns {Promise<void>}
   */
  public async delete (id: number): Promise<void> {
    await this.prisma.scheduledJob.delete({ where: { id } })
  }
}
