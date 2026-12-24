/**
 * @file categoryType.ts
 * @description The rule that tells income from expense.
 * @module Constants/Finance
 */

// -Type's import
import { tcategoryType } from '@shared/types/categoryType.type'

/**
 * Category type that represents money coming in, as seeded in
 * `prisma/seeds/data/categoryType.ts`.
 *
 * This is matched by name rather than by id so reseeding, or inserting a
 * category type ahead of it, cannot silently turn every salary into an
 * expense.
 */
export const INCOME_CATEGORY_TYPE: tcategoryType = 'Income'

/**
 * Whether a category type name represents income.
 *
 * `transactionType` cannot answer this: it is seeded as
 * required / optional / not required, which says nothing about the direction
 * of the money. The category's type is the only signal the model carries.
 *
 * @param {string | undefined} categoryTypeName - Name of the category type.
 * @returns {boolean} True when the transaction adds money.
 */
export const isIncomeCategoryType = (categoryTypeName?: string): boolean => {
  return categoryTypeName === INCOME_CATEGORY_TYPE
}
