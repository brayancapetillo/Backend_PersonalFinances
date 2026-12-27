/**
 * @file getInstallmentPlansUseCase.ts
 * @description Lists the purchases in installments of a user.
 * @module UseCases/InstallmentPlan
 */

// -DTO's import
import { installmentPlanListItemDTO } from '@application/dtos/installmentPlan/installmentPlan.dto'

// -Service's import
import { toListItem } from '@application/services/installmentPlan/toListItem'

// -Repository's import
import { InstallmentPlanPrismaRepository } from '@infrastructure/repositories/prisma/installmentPlan/installmentPlanPrismaRepository'

/**
 * @class GetInstallmentPlansUseCase
 * @description Lists the purchases in installments of a user.
 */
export class GetInstallmentPlansUseCase {
  constructor (private readonly planRepository: InstallmentPlanPrismaRepository) {}

  /**
   * @param {number} idUser - The caller, taken from the access token.
   * @returns {Promise<installmentPlanListItemDTO[]>}
   */
  public async execute (idUser: number): Promise<installmentPlanListItemDTO[]> {
    return (await this.planRepository.findByUser(idUser)).map(toListItem)
  }
}
