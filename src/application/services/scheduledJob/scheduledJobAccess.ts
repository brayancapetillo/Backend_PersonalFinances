/**
 * @file scheduledJobAccess.ts
 * @description Checks shared by the use cases that write a scheduled job.
 *
 * @module Services/ScheduledJob
 */

// -DTO's import
import { saveScheduledJobDTO } from '@application/dtos/scheduledJob/scheduledJob.dto'

// -Entity's imports
import { Account } from '@domain/entities/account.entity'
import { Category } from '@domain/entities/category.entity'
import { ScheduledJob } from '@domain/entities/scheduledJob.entity'
import { TransactionType } from '@domain/entities/transactionType'

// -Repository's imports
import { AccountPrismaRepository } from '@infrastructure/repositories/prisma/account/accountPrismaRepository'
import { CategoryPrismaRepository } from '@infrastructure/repositories/prisma/category/categoryPrismaRepository'
import { ScheduledJobPrismaRepository } from '@infrastructure/repositories/prisma/scheduledJob/scheduledJobPrismaRepository'
import { TransactionTypePrismaRepository } from '@infrastructure/repositories/prisma/transactionType/transactionTypePrismaRepository'

// -Utility's import for HTTP responses and error handling
import { clientErrorStatusCodes } from '@shared/constants/http/clientErroStatusCode'
import { HttpError } from '@shared/utils/error/httpError'

/**
 * @class ScheduledJobAccess
 * @description Guards what a job points at. A job writes on its own later, with
 * no user in front of it, so everything has to be right when it is saved.
 */
export class ScheduledJobAccess {
  constructor (
    private readonly scheduledJobRepository: ScheduledJobPrismaRepository,
    private readonly accountRepository: AccountPrismaRepository,
    private readonly categoryRepository: CategoryPrismaRepository,
    private readonly transactionTypeRepository: TransactionTypePrismaRepository
  ) {}

  /**
   * A job, as long as it belongs to the caller.
   *
   * @param {number} jobId - Job to read.
   * @param {number} idUser - The caller, taken from the access token.
   * @returns {Promise<ScheduledJob>}
   * @throws {HttpError} When it does not exist or belongs to somebody else.
   */
  public async ownedJob (jobId: number, idUser: number): Promise<ScheduledJob> {
    const job: ScheduledJob | null = await this.scheduledJobRepository.findById(jobId)

    if (job === null) throw new HttpError(clientErrorStatusCodes.NOT_FOUND, 'scheduled job not found')
    if (job.account?.idUser !== idUser) throw new HttpError(clientErrorStatusCodes.FORBIDDEN, 'scheduled job does not belong to the user')

    return job
  }

  /**
   * Checks the account, the category and the transaction type of a job.
   *
   * @param {saveScheduledJobDTO} job - Job about to be saved.
   * @param {number} idUser - The caller, taken from the access token.
   * @returns {Promise<void>}
   * @throws {HttpError} When any of them does not exist, or the account belongs
   * to somebody else.
   */
  public async validate (job: saveScheduledJobDTO, idUser: number): Promise<void> {
    const account: Account | null = await this.accountRepository.findById(job.idAccount)
    if (account === null) throw new HttpError(clientErrorStatusCodes.NOT_FOUND, 'account not found')
    if (account.idUser !== idUser) throw new HttpError(clientErrorStatusCodes.FORBIDDEN, 'the account does not belong to the authenticated user')

    const categories: Category[] = await this.categoryRepository.getCategories()
    if (!categories.some((category: Category) => category.id === job.idCategory)) {
      throw new HttpError(clientErrorStatusCodes.NOT_FOUND, 'category not found')
    }

    const types: TransactionType[] = await this.transactionTypeRepository.getTransactionsType()
    if (!types.some((type: TransactionType) => type.id === job.idTransactionType)) {
      throw new HttpError(clientErrorStatusCodes.NOT_FOUND, 'transaction type not found')
    }
  }
}
