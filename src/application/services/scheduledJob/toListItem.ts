// -DTO's import
import { scheduledJobListItemDTO } from '@application/dtos/scheduledJob/scheduledJob.dto'

// -Entity's import
import { ScheduledJob } from '@domain/entities/scheduledJob.entity'

// -Constant's import
import { isIncomeCategoryType } from '@shared/constants/finance/categoryType'

// -Utility's import
import { toDayString, upcomingRuns } from '@shared/utils/schedule/schedule'

/** Dates listed ahead: enough to see the pattern repeat. */
const UPCOMING_RUNS: number = 3

/**
 * Shapes a job for the screen.
 *
 * @param {ScheduledJob} job - Job to shape, with its relations.
 * @returns {scheduledJobListItemDTO}
 */
export function toListItem (job: ScheduledJob): scheduledJobListItemDTO {
  return {
    id: job.id,
    idAccount: job.idAccount,
    accountName: job.account?.name ?? '',
    idCategory: job.idCategory,
    categoryName: job.category?.name ?? '',
    isOwnCategory: job.category?.isOwn ?? false,
    idCategoryType: job.category?.idCategoryType ?? 0,
    isIncome: isIncomeCategoryType(job.category?.categoryType?.name),
    idTransactionType: job.idTransactionType,
    name: job.name,
    amount: job.amount,
    frequency: job.frequency,
    dayOfMonth: job.dayOfMonth,
    startDate: toDayString(job.startDate),
    advanceWeekend: job.advanceWeekend,
    isActive: job.isActive,
    lastRunDate: job.lastRunDate !== null ? toDayString(job.lastRunDate) : null,
    upcoming: job.isActive ? upcomingRuns(job, job.nextRunDate, UPCOMING_RUNS).map(toDayString) : []
  }
}
