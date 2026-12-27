/**
 * @file accountType.ts
 * @description The rule that tells a credit card from the accounts that hold money.
 * @module Constants/Finance
 */

// -Type's import
import { taccountType } from '@shared/types/accountType.type'

/** Account type of a credit card, as seeded in `prisma/seeds/data/accountType.ts`. */
export const CREDIT_ACCOUNT_TYPE: taccountType = 'Credit'

/**
 * Whether an account type name is a credit card: what it tracks is what is
 * owed, not what is available.
 *
 * @param {string | undefined} accountTypeName - Name of the account type.
 * @returns {boolean}
 */
export const isCreditAccountType = (accountTypeName?: string): boolean => accountTypeName === CREDIT_ACCOUNT_TYPE
