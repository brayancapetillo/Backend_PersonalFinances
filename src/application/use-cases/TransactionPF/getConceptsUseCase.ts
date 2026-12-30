/**
 * @file getConceptsUseCase.ts
 * @description Lists the concepts the user has written, to offer them again.
 * @module UseCases/TransactionPF
 */

// -DTO's import
import { conceptUseDTO } from '@application/dtos/TransactionPF/conceptUse.dto'

// -Repository's import
import { TransactionPFPrismaRepository } from '@infrastructure/repositories/prisma/transactionPF/transactionPFPrismaRepository'

// -Utility's import
import { conceptKey } from '@shared/utils/text/conceptKey'

/**
 * @class GetConceptsUseCase
 * @description Use case for listing the concepts of a user.
 */
export class GetConceptsUseCase {
  constructor (private readonly transactionRepository: TransactionPFPrismaRepository) {}

  /**
   * Each concept once in every category, even if it was written in several
   * ways: "tacos" adds to "Tacos".
   *
   * @param {number} idUser - The caller, taken from the access token.
   * @returns {Promise<conceptUseDTO[]>} The most used first.
   */
  public async execute (idUser: number): Promise<conceptUseDTO[]> {
    const byUses = (first: conceptUseDTO, second: conceptUseDTO): number =>
      second.uses !== first.uses ? second.uses - first.uses : second.lastUsed.getTime() - first.lastUsed.getTime()
    const concepts = new Map<string, conceptUseDTO>()

    // From the most used, so its way of writing it is the one that stays
    for (const item of (await this.transactionRepository.getConcepts(idUser)).sort(byUses)) {
      const key: string = `${item.idCategory}:${conceptKey(item.concept)}`
      const known: conceptUseDTO | undefined = concepts.get(key)

      concepts.set(key, known === undefined
        ? item
        : { ...known, uses: known.uses + item.uses, lastUsed: item.lastUsed > known.lastUsed ? item.lastUsed : known.lastUsed })
    }

    return Array.from(concepts.values()).sort(byUses)
  }
}
