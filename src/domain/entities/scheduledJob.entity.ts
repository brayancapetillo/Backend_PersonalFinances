import { Account } from '@domain/entities/account.entity'
import { Category } from '@domain/entities/category.entity'
import { jobFrequency } from '@shared/types/jobFrequency.type'

/** A movement that registers itself on the days it is scheduled for. */
export class ScheduledJob {
  constructor (
    public readonly id: number,
    public idAccount: number,
    public idCategory: number,
    public idTransactionType: number,
    public name: string,
    public amount: number,
    public frequency: jobFrequency,
    public dayOfMonth: number | null,
    public startDate: Date,
    public advanceWeekend: boolean,
    public isActive: boolean,
    public nextRunDate: Date,
    public lastRunDate: Date | null,
    public createdAt: Date,
    public account?: Account,
    public category?: Category
  ) {}
}
