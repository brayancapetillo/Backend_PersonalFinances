// -DTO's import
import { installmentPlanListItemDTO } from '@application/dtos/installmentPlan/installmentPlan.dto'

// -Entity's import
import { InstallmentPlan } from '@domain/entities/installmentPlan.entity'

// -Utility's imports
import { amountAfter, installmentAmount } from '@shared/utils/finance/installments'
import { toDayString } from '@shared/utils/schedule/schedule'

/**
 * Shapes a purchase in installments for the screen.
 *
 * @param {InstallmentPlan} plan - Purchase to shape, with its relations.
 * @returns {installmentPlanListItemDTO}
 */
export function toListItem (plan: InstallmentPlan): installmentPlanListItemDTO {
  return {
    id: plan.id,
    idAccount: plan.idAccount,
    accountName: plan.account?.name ?? '',
    idCategory: plan.idCategory,
    categoryName: plan.category?.name ?? '',
    isOwnCategory: plan.category?.isOwn ?? false,
    idCategoryType: plan.category?.idCategoryType ?? 0,
    description: plan.description,
    totalAmount: plan.totalAmount,
    months: plan.months,
    monthlyAmount: installmentAmount(plan.totalAmount, plan.months, 1),
    purchaseDate: toDayString(plan.purchaseDate),
    chargedCount: plan.chargedCount,
    remainingAmount: amountAfter(plan.totalAmount, plan.months, plan.chargedCount),
    nextChargeDate: plan.nextChargeDate !== null ? toDayString(plan.nextChargeDate) : null
  }
}
