/**
 * @file accountType.ts
 * @description The rule that tells a credit card from the accounts that hold money.
 * @module Constants/Finance
 */

// -Type's import
import { taccountType } from '@shared/types/accountType.type'

/** Account type of a credit card, as seeded in `prisma/seeds/data/accountType.ts`. */
export const CREDIT_ACCOUNT_TYPE: taccountType = 'Credit'

/** Account type of the money in hand. */
const CASH_ACCOUNT_TYPE: taccountType = 'cash'

/** Account type of the vouchers an employer gives. */
const VOUCHER_ACCOUNT_TYPE: taccountType = 'voucher'

/**
 * Whether an account of a type can have a number. Cash is in no bank.
 *
 * @param {string | undefined} accountTypeName - Name of the account type.
 * @returns {boolean}
 */
export const canHaveNumber = (accountTypeName?: string): boolean => accountTypeName !== CASH_ACCOUNT_TYPE

/**
 * Whether an account of a type needs a number. The card of the vouchers can
 * have one, but not everybody has it at hand and nothing depends on it.
 *
 * @param {string | undefined} accountTypeName - Name of the account type.
 * @returns {boolean}
 */
export const needsNumber = (accountTypeName?: string): boolean => canHaveNumber(accountTypeName) && accountTypeName !== VOUCHER_ACCOUNT_TYPE

/**
 * Whether an account type name is a credit card: what it tracks is what is
 * owed, not what is available.
 *
 * @param {string | undefined} accountTypeName - Name of the account type.
 * @returns {boolean}
 */
export const isCreditAccountType = (accountTypeName?: string): boolean => accountTypeName === CREDIT_ACCOUNT_TYPE
