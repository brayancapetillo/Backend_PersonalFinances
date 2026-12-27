/**
 * @file createInstallmentPlanUseCase.ts
 * @description Registers a purchase in installments.
 * @module UseCases/InstallmentPlan
 */

// -DTO's import
import { createInstallmentPlanDTO, installmentPlanListItemDTO } from '@application/dtos/installmentPlan/installmentPlan.dto'

// -Entity's import
import { InstallmentPlan } from '@domain/entities/installmentPlan.entity'

// -Service's imports
import { toListItem } from '@application/services/installmentPlan/toListItem'
import { MovementAccess, movementReferences } from '@application/services/movement/movementAccess'

// -Use Case's import
import { ChargeDuePlansUseCase } from '@application/use-cases/installmentPlan/chargeDuePlansUseCase'

// -Repository's import
import { InstallmentPlanPrismaRepository } from '@infrastructure/repositories/prisma/installmentPlan/installmentPlanPrismaRepository'

// -Constant's imports
import { isCreditAccountType } from '@shared/constants/finance/accountType'
import { isIncomeCategoryType } from '@shared/constants/finance/categoryType'

// -Utility's import for HTTP responses and error handling
import { clientErrorStatusCodes } from '@shared/constants/http/clientErroStatusCode'
import { HttpError } from '@shared/utils/error/httpError'

/**
 * @class CreateInstallmentPlanUseCase
 * @description Registers a purchase in installments.
 */
export class CreateInstallmentPlanUseCase {
  constructor (
    private readonly planRepository: InstallmentPlanPrismaRepository,
    private readonly movementAccess: MovementAccess,
    private readonly chargeDuePlansUseCase: ChargeDuePlansUseCase
  ) {}

  /**
   * The installments that are already due are registered right away, so the
   * purchase shows in its month from the start.
   *
   * @param {createInstallmentPlanDTO} plan - What the user decided.
   * @param {number} idUser - The caller, taken from the access token.
   * @returns {Promise<installmentPlanListItemDTO>}
   * @throws {HttpError} When it is not an expense of a credit card of the caller.
   */
  public async execute (plan: createInstallmentPlanDTO, idUser: number): Promise<installmentPlanListItemDTO> {
    const { account, category }: movementReferences = await this.movementAccess.validate(plan, idUser)

    if (!isCreditAccountType(account.accountType?.name)) throw new HttpError(clientErrorStatusCodes.BAD_REQUEST, 'installments need a credit card')
    if (isIncomeCategoryType(category.categoryType?.name)) throw new HttpError(clientErrorStatusCodes.BAD_REQUEST, 'an income cannot be paid in installments')

    const { id }: InstallmentPlan = await this.planRepository.create(plan)
    await this.chargeDuePlansUseCase.execute()

    return toListItem(await this.planRepository.findById(id) as InstallmentPlan)
  }
}
