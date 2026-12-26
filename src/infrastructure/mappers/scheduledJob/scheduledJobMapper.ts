// - Prisma's imports
import {
  account as prismaAccount,
  category as prismaCategory,
  categoryType as prismaCategoryType,
  scheduledJob as prismaScheduledJob
} from '@prisma/client'

// - Entity's imports
import { ScheduledJob } from '@domain/entities/scheduledJob.entity'

// - Mapper's imports
import { toDomainAccount } from '@infrastructure/mappers/account/accountMapper'
import { toDomainCategory } from '@infrastructure/mappers/category/categoryMapper'

// - Type's imports
import { jobFrequency } from '@shared/types/jobFrequency.type'

/** A job with the relations the screen needs, when they were asked for. */
type prismaJobWithRelations = prismaScheduledJob & {
  account?: prismaAccount
  category?: prismaCategory & { categoryType?: prismaCategoryType }
}

/**
 * Maps a Prisma scheduled job to a domain ScheduledJob entity.
 *
 * @param {prismaJobWithRelations} job - The job from Prisma Client.
 * @returns {ScheduledJob} - The mapped domain entity.
 */
export function toDomainScheduledJob (job: prismaJobWithRelations): ScheduledJob {
  return new ScheduledJob(
    job.id,
    job.idAccount,
    job.idCategory,
    job.idTransactionType,
    job.name,
    job.amount.toNumber(),
    job.frequency as jobFrequency,
    job.dayOfMonth,
    job.startDate,
    job.advanceWeekend,
    job.isActive,
    job.nextRunDate,
    job.lastRunDate,
    job.createdAt,
    job.account !== undefined ? toDomainAccount(job.account) : undefined,
    job.category !== undefined ? toDomainCategory(job.category) : undefined
  )
}
