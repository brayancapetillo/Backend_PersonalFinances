/**
 * @file conceptUse.dto.ts
 * @description A concept the user has given to the movements of a category.
 * @module DTO/TransactionPF
 */

export interface conceptUseDTO {
  idCategory: number
  /** As it is written most of the times. */
  concept: string
  /** How many movements have it. */
  uses: number
  /** Last time it was used. */
  lastUsed: Date
}
