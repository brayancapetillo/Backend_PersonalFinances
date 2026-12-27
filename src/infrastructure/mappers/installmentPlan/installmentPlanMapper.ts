// -Prisma's import
import {
  account as prismaAccount,
  category as prismaCategory,
  categoryType as prismaCategoryType,
  installmentPlan as prismaInstallmentPlan
} from '@prisma/client'

// -Entity's import
import { InstallmentPlan } from '@domain/entities/installmentPlan.entity'

// -Mapper's imports
import { toDomainAccount } from '@infrastructure/mappers/account/accountMapper'
import { toDomainCategory } from '@infrastructure/mappers/category/categoryMapper'

type planWithRelations = prismaInstallmentPlan & {
  account?: prismaAccount
  category?: prismaCategory & { categoryType?: prismaCategoryType }
}

/**
 * Turns a row into a purchase in installments.
 *
 * @param {planWithRelations} plan - The row.
 * @returns {InstallmentPlan}
 */
export function toDomainInstallmentPlan (plan: planWithRelations): InstallmentPlan {
  return new InstallmentPlan(
    plan.id,
    plan.idAccount,
    plan.idCategory,
    plan.idTransactionType,
    plan.description,
    plan.totalAmount.toNumber(),
    plan.months,
    plan.purchaseDate,
    plan.paidBefore,
    plan.chargedCount,
    plan.nextChargeDate,
    plan.createdAt,
    plan.account !== undefined ? toDomainAccount(plan.account) : undefined,
    plan.category !== undefined ? toDomainCategory(plan.category) : undefined
  )
}
