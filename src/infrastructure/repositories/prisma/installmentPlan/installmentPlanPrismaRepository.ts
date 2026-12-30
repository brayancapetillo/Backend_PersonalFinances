/**
 * @file installmentPlanPrismaRepository.ts
 * @description Purchases in installments and the movements they register.
 * @module Repositories/InstallmentPlan
 */

// -Prisma's import
import { Prisma, PrismaClient } from '@prisma/client'

// -DTO's import
import { createInstallmentPlanDTO } from '@application/dtos/installmentPlan/installmentPlan.dto'

// -Entity's import
import { InstallmentPlan } from '@domain/entities/installmentPlan.entity'

// -Interface's import
import { IInstallmentPlanRepository } from '@domain/interfaces/installmentPlanRepository'

// -Mapper's import
import { toDomainInstallmentPlan } from '@infrastructure/mappers/installmentPlan/installmentPlanMapper'

// -Repository's import
import { applyToBalances } from '@infrastructure/repositories/prisma/account/accountBalance'

// -Constant's import
import { NOON_OFFSET } from '@shared/constants/finance/schedule'

// -Utility's import
import { amountAfter, installmentAmount, installmentDate } from '@shared/utils/finance/installments'

/** Relations the domain entity needs. */
const RELATIONS = { account: true, category: { include: { categoryType: true } } } as const

/**
 * @class InstallmentPlanPrismaRepository
 * @description Prisma implementation of the purchases in installments.
 */
export class InstallmentPlanPrismaRepository implements IInstallmentPlanRepository {
  private readonly prisma: PrismaClient

  constructor (prisma: PrismaClient) { this.prisma = prisma }

  /**
   * @param {number} id - Purchase to read.
   * @returns {Promise<InstallmentPlan | null>}
   */
  public async findById (id: number): Promise<InstallmentPlan | null> {
    const plan = await this.prisma.installmentPlan.findUnique({ where: { id }, include: RELATIONS })

    return plan !== null ? toDomainInstallmentPlan(plan) : null
  }

  /**
   * Purchases of a user, the ones with something left to charge first.
   *
   * @param {number} idUser - Owner of the cards.
   * @returns {Promise<InstallmentPlan[]>}
   */
  public async findByUser (idUser: number): Promise<InstallmentPlan[]> {
    const plans = await this.prisma.installmentPlan.findMany({ where: { account: { idUser } }, include: RELATIONS, orderBy: { purchaseDate: 'desc' } })

    return plans
      .map((plan) => toDomainInstallmentPlan(plan))
      .sort((first: InstallmentPlan, second: InstallmentPlan) => Number(first.nextChargeDate === null) - Number(second.nextChargeDate === null))
  }

  /**
   * @param {Date} day - Current day.
   * @returns {Promise<InstallmentPlan[]>} The ones with an installment that day or before.
   */
  public async findDue (day: Date): Promise<InstallmentPlan[]> {
    const plans = await this.prisma.installmentPlan.findMany({ where: { nextChargeDate: { lte: day } } })

    return plans.map((plan) => toDomainInstallmentPlan(plan))
  }

  /**
   * The bank takes the whole purchase from the credit line at once, so the card
   * owes it from the first day.
   *
   * @param {createInstallmentPlanDTO} plan - What the user decided.
   * @returns {Promise<InstallmentPlan>}
   */
  public async create (plan: createInstallmentPlanDTO): Promise<InstallmentPlan> {
    return await this.prisma.$transaction(async (client: Prisma.TransactionClient): Promise<InstallmentPlan> => {
      const saved = await client.installmentPlan.create({
        data: { ...plan, chargedCount: plan.paidBefore, nextChargeDate: installmentDate(plan.purchaseDate, plan.paidBefore + 1) },
        include: RELATIONS
      })
      await applyToBalances(client, [{ idAccount: plan.idAccount, delta: this.debtOf(plan).negated() }])

      return toDomainInstallmentPlan(saved)
    })
  }

  /**
   * Registers the next installment as an expense of its month. The balance does
   * not move: the card already owes the whole purchase.
   *
   * @param {InstallmentPlan} plan - Purchase to charge.
   * @returns {Promise<boolean>} False when somebody else registered it first.
   */
  public async charge (plan: InstallmentPlan): Promise<boolean> {
    const day: Date | null = plan.nextChargeDate
    if (day === null) return false

    return await this.prisma.$transaction(async (client: Prisma.TransactionClient): Promise<boolean> => {
      const number: number = plan.chargedCount + 1
      const { count } = await client.installmentPlan.updateMany({
        where: { id: plan.id, chargedCount: plan.chargedCount },
        data: { chargedCount: number, nextChargeDate: number < plan.months ? installmentDate(plan.purchaseDate, number + 1) : null }
      })
      if (count === 0) return false

      await client.transactionPF.create({
        data: {
          idAccount: plan.idAccount,
          idCategory: plan.idCategory,
          idTransactionType: plan.idTransactionType,
          amount: installmentAmount(plan.totalAmount, plan.months, number),
          concept: plan.description,
          description: '',
          thirdParties: false,
          transactionDate: new Date(day.getTime() + NOON_OFFSET),
          movesBalance: false,
          idInstallmentPlan: plan.id,
          installmentNumber: number
        }
      })

      return true
    })
  }

  /**
   * @param {number} id - Purchase to remove.
   * @returns {Promise<void>}
   */
  public async delete (id: number): Promise<void> {
    await this.prisma.$transaction(async (client: Prisma.TransactionClient): Promise<void> => {
      const plan = await client.installmentPlan.findUnique({ where: { id } })
      if (plan === null) return

      await client.transactionPF.deleteMany({ where: { idInstallmentPlan: id } })
      // Whoever deletes it first is the one who gives the money back
      const { count } = await client.installmentPlan.deleteMany({ where: { id } })
      if (count === 0) return

      await applyToBalances(client, [{ idAccount: plan.idAccount, delta: this.debtOf({ ...plan, totalAmount: plan.totalAmount.toNumber() }) }])
    })
  }

  /**
   * What a purchase added to the debt when it was registered.
   *
   * @private
   * @param {object} plan - The purchase.
   * @returns {Prisma.Decimal}
   */
  private debtOf (plan: Pick<InstallmentPlan, 'totalAmount' | 'months' | 'paidBefore'>): Prisma.Decimal {
    return new Prisma.Decimal(amountAfter(plan.totalAmount, plan.months, plan.paidBefore))
  }
}
