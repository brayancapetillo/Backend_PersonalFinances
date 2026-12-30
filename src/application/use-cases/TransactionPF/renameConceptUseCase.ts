/**
 * @file renameConceptUseCase.ts
 * @description Renames a concept of a category, or joins several under one name.
 * @module UseCases/TransactionPF
 */

// -DTO's import
import { renameConceptDTO } from '@application/dtos/TransactionPF/renameConcept.dto'

// -Repository's import
import { TransactionPFPrismaRepository } from '@infrastructure/repositories/prisma/transactionPF/transactionPFPrismaRepository'

// -Utility imports for HTTP responses and error handling
import { clientErrorStatusCodes } from '@shared/constants/http/clientErroStatusCode'
import { HttpError } from '@shared/utils/error/httpError'
import { tidyConcept } from '@shared/utils/text/conceptKey'

/**
 * @class RenameConceptUseCase
 * @description Use case for renaming a concept, or joining several.
 */
export class RenameConceptUseCase {
  constructor (private readonly transactionRepository: TransactionPFPrismaRepository) {}

  /**
   * Only the movements of the caller are looked at, so a category of somebody
   * else simply has none.
   *
   * @param {renameConceptDTO} change - The concepts and their new name.
   * @param {number} idUser - The caller, taken from the access token.
   * @returns {Promise<number>} How many transactions changed.
   * @throws {HttpError} When no transaction has any of the concepts.
   */
  public async execute (change: renameConceptDTO, idUser: number): Promise<number> {
    const changed: number = await this.transactionRepository.renameConcept(idUser, { ...change, concept: tidyConcept(change.concept) })
    if (changed === 0) throw new HttpError(clientErrorStatusCodes.NOT_FOUND, 'concept not found')

    return changed
  }
}
