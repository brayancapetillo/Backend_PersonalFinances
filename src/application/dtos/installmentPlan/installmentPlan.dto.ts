import { InstallmentPlan } from '@domain/entities/installmentPlan.entity'

/** What the user decides about a purchase in installments. */
export type createInstallmentPlanDTO = Pick<
InstallmentPlan,
'idAccount' | 'idCategory' | 'idTransactionType' | 'description' | 'totalAmount' | 'months' | 'purchaseDate' | 'paidBefore'
>

/** A purchase in installments, as the screen shows it. Its dates are calendar days, as `yyyy-MM-dd`. */
export interface installmentPlanListItemDTO {
  id: number
  idAccount: number
  accountName: string
  idCategory: number
  categoryName: string
  /** True when the user created the category, so its name is not to be translated */
  isOwnCategory: boolean
  /** Its type, which is what gives it a colour on the screens */
  idCategoryType: number
  description: string
  totalAmount: number
  months: number
  monthlyAmount: number
  purchaseDate: string
  chargedCount: number
  /** What the next months will charge. */
  remainingAmount: number
  nextChargeDate: string | null
}
