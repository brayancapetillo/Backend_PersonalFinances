/**
 * @file chargeDuePlansUseCase.ts
 * @description Registers the installments whose day has come.
 * @module UseCases/InstallmentPlan
 */

// -Entity's import
import { InstallmentPlan } from '@domain/entities/installmentPlan.entity'

// -Repository's import
import { InstallmentPlanPrismaRepository } from '@infrastructure/repositories/prisma/installmentPlan/installmentPlanPrismaRepository'

// -Utility's import
import { today } from '@shared/utils/schedule/schedule'

/**
 * @class ChargeDuePlansUseCase
 * @description Registers the installments whose day has come.
 */
export class ChargeDuePlansUseCase {
  constructor (private readonly planRepository: InstallmentPlanPrismaRepository) {}

  /**
   * The months that went by with the server off are registered too, each one on
   * its own date.
   *
   * @param {Date} day - Current day.
   * @returns {Promise<number>} How many installments were registered.
   */
  public async execute (day: Date = today()): Promise<number> {
    let registered: number = 0

    for (const due of await this.planRepository.findDue(day)) {
      try {
        let plan: InstallmentPlan | null = due

        while (plan?.nextChargeDate != null && plan.nextChargeDate <= day) {
          if (await this.planRepository.charge(plan)) registered++
          plan = await this.planRepository.findById(plan.id)
        }
      } catch (error) {
        // One that fails must not leave the rest without charging; it is tried again in the next round
        console.error(`Installment plan ${due.id} could not be charged`, error)
      }
    }

    return registered
  }
}
