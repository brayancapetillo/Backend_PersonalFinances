// - Prisma's imports
import { account as prismaAccount, category as prismaCategory, transactionPF as prismaTransactionPF } from '@prisma/client'

// - Entity's imports
import { TransactionPF, transactionInstallment } from '@domain/entities/transactionPF.entity'

// - Mapper's imports
import { toDomainCategory } from '../category/categoryMapper'
import { toDomainAccount } from '../account/accountMapper'

export function toDomainTransactionPF (prismaTransactionPF: (prismaTransactionPF & { category?: prismaCategory } & { account?: prismaAccount } & { installmentPlan?: { months: number } | null } & { receipt?: { idTransaction: number } | null })): TransactionPF {
  return new TransactionPF(
    prismaTransactionPF.id,
    prismaTransactionPF.idCategory,
    prismaTransactionPF.idAccount,
    prismaTransactionPF.amount.toNumber(),
    prismaTransactionPF.transactionDate,
    prismaTransactionPF.idTransactionType,
    prismaTransactionPF.thirdParties,
    prismaTransactionPF.description,
    prismaTransactionPF.createdAt,
    prismaTransactionPF.category !== undefined ? toDomainCategory(prismaTransactionPF.category) : undefined,
    prismaTransactionPF.account !== undefined ? toDomainAccount(prismaTransactionPF.account) : undefined,
    prismaTransactionPF.movesBalance,
    toInstallment(prismaTransactionPF),
    prismaTransactionPF.receipt != null,
    prismaTransactionPF.concept
  )
}

/**
 * Which payment of a purchase in installments a transaction is.
 *
 * @param {object} transaction - The row, with its plan when it was read.
 * @returns {transactionInstallment | null}
 */
const toInstallment = (transaction: prismaTransactionPF & { installmentPlan?: { months: number } | null }): transactionInstallment | null => {
  if (transaction.idInstallmentPlan === null || transaction.installmentNumber === null) return null

  return { idInstallmentPlan: transaction.idInstallmentPlan, number: transaction.installmentNumber, months: transaction.installmentPlan?.months }
}
