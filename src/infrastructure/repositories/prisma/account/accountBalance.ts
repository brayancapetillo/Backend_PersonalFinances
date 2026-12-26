/**
 * @file accountBalance.ts
 * @description Keeps the balance of the accounts in step with their movements.
 * @module Repositories/Account
 */

// -Prisma's import
import { Prisma } from '@prisma/client'

// -Constant's imports
import { isCreditAccountType } from '@shared/constants/finance/accountType'
import { isIncomeCategoryType } from '@shared/constants/finance/categoryType'

/** Money that enters an account (positive) or leaves it (negative). */
export interface balanceChange {
  idAccount: number
  delta: Prisma.Decimal
}

/** What has to be read of a transaction to know what it does to its account. */
export const WITH_CATEGORY_TYPE = { category: { include: { categoryType: true } } } as const

/** A transaction read with `WITH_CATEGORY_TYPE`. */
type transactionWithCategory = Prisma.transactionPFGetPayload<{ include: typeof WITH_CATEGORY_TYPE }>

/**
 * What a transaction does to the balance of its account.
 *
 * @param {transactionWithCategory} transaction - Transaction with its category type.
 * @returns {balanceChange}
 */
export const changeOf = (transaction: transactionWithCategory): balanceChange => ({
  idAccount: transaction.idAccount,
  delta: isIncomeCategoryType(transaction.category.categoryType.name) ? transaction.amount : transaction.amount.negated()
})

/**
 * The change that takes another one back.
 *
 * @param {balanceChange} change - Change to undo.
 * @returns {balanceChange}
 */
export const undo = (change: balanceChange): balanceChange => ({ ...change, delta: change.delta.negated() })

/**
 * Applies changes to the balances. It takes the client of a transaction, never
 * the plain one: a movement and its balance are written together or not at all.
 *
 * The database does the adding (`increment`), so two movements registered at
 * the same time both count. The accounts go in order of identifier, so two
 * opposite transfers do not end up waiting for each other.
 *
 * @param {Prisma.TransactionClient} client - Client of the open transaction.
 * @param {balanceChange[]} changes - Changes to apply.
 * @returns {Promise<void>}
 */
export async function applyToBalances (client: Prisma.TransactionClient, changes: balanceChange[]): Promise<void> {
  const deltas = new Map<number, Prisma.Decimal>()

  for (const { idAccount, delta } of changes) {
    deltas.set(idAccount, delta.plus(deltas.get(idAccount) ?? 0))
  }

  const pending = Array.from(deltas).filter(([, delta]) => !delta.isZero()).sort(([first], [second]) => first - second)

  for (const [id, delta] of pending) {
    const { accountType } = await client.account.findUniqueOrThrow({ where: { id }, select: { accountType: true } })

    if (!isCreditAccountType(accountType.name)) {
      await client.account.update({ where: { id }, data: { balance: { increment: delta } } })
      continue
    }

    // Adding to an empty column leaves it empty, so a card with nothing written starts from zero
    await client.account.updateMany({ where: { id, creditUsed: null }, data: { creditUsed: 0 } })
    await client.account.update({ where: { id }, data: { creditUsed: { decrement: delta } } })
  }
}
