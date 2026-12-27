// -DTO's import
import { createInstallmentPlanDTO } from '@application/dtos/installmentPlan/installmentPlan.dto'

// -Entity's import
import { InstallmentPlan } from '@domain/entities/installmentPlan.entity'

/**
 * @interface IInstallmentPlanRepository
 * @description Defines the methods required for the purchases in installments.
 */
export interface IInstallmentPlanRepository {
  findById: (id: number) => Promise<InstallmentPlan | null>
  findByUser: (idUser: number) => Promise<InstallmentPlan[]>
  /** The ones with an installment that day or before. */
  findDue: (day: Date) => Promise<InstallmentPlan[]>
  /** Stores a purchase and adds what is left of it to the debt of the card. */
  create: (plan: createInstallmentPlanDTO) => Promise<InstallmentPlan>
  /** Registers the next installment; false when it was already registered. */
  charge: (plan: InstallmentPlan) => Promise<boolean>
  /** Removes a purchase, its installments and what it added to the debt. */
  delete: (id: number) => Promise<void>
}
