/**
 * @file renameConcept.dto.ts
 * @description What travels when the user renames a concept, or joins several.
 * @module DTO/TransactionPF
 */

export interface renameConceptDTO {
  /** The concepts live inside a category: "Gift" can be two different things. */
  idCategory: number
  /** The ones that change. */
  concepts: string[]
  /** The name they get. */
  concept: string
}
