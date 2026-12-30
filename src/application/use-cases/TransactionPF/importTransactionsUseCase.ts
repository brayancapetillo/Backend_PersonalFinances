/**
 * @file importTransactionsUseCase.ts
 * @description Registers the lines of a bank statement the user confirmed.
 * @module UseCases/TransactionPF
 */

// -DTO's imports
import { importLineDTO, importTransactionsDTO } from '@application/dtos/TransactionPF/importTransactions.dto'

// -Service's import
import { MovementAccess } from '@application/services/movement/movementAccess'

// -Repository's import
import { TransactionPFPrismaRepository } from '@infrastructure/repositories/prisma/transactionPF/transactionPFPrismaRepository'

// -Utility's import
import { tidyConcept } from '@shared/utils/text/conceptKey'

/**
 * @class ImportTransactionsUseCase
 * @description Registers the lines of a bank statement the user confirmed.
 */
export class ImportTransactionsUseCase {
  constructor (
    private readonly transactionRepository: TransactionPFPrismaRepository,
    private readonly movementAccess: MovementAccess
  ) {}

  /**
   * All of them or none: half a statement would be hard to put right.
   *
   * @param {importTransactionsDTO} statement - What the user confirmed.
   * @param {number} idUser - The caller, taken from the access token.
   * @returns {Promise<number>} How many were registered.
   * @throws {HttpError} When the account is not of the caller, or a category or the type do not exist.
   */
  public async execute (statement: importTransactionsDTO, idUser: number): Promise<number> {
    const categories: Set<number> = new Set(statement.lines.map((line: importLineDTO) => line.idCategory))
    for (const idCategory of categories) await this.movementAccess.validate({ ...statement, idCategory }, idUser)

    return await this.transactionRepository.createMany({
      ...statement,
      lines: statement.lines.map((line: importLineDTO) => ({ ...line, concept: tidyConcept(line.concept) }))
    })
  }
}
