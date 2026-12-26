// -Entity's import
import { ScheduledJob } from '@domain/entities/scheduledJob.entity'

/** What the user decides about a job; the rest is worked out. */
export type saveScheduledJobDTO = Pick<
ScheduledJob,
'idAccount' | 'idCategory' | 'idTransactionType' | 'name' | 'amount' | 'frequency' | 'dayOfMonth' | 'startDate' | 'advanceWeekend'
>

/** A job as the screen reads it. The dates are calendar days, as `yyyy-MM-dd`. */
export interface scheduledJobListItemDTO {
  id: number
  idAccount: number
  accountName: string
  idCategory: number
  categoryName: string
  isIncome: boolean
  idTransactionType: number
  name: string
  amount: number
  frequency: ScheduledJob['frequency']
  dayOfMonth: number | null
  startDate: string
  advanceWeekend: boolean
  isActive: boolean
  lastRunDate: string | null
  /** Next days it will run; empty while it is paused. */
  upcoming: string[]
}
