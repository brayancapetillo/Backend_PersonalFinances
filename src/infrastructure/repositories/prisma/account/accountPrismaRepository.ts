import { updateAccountDTO } from '@application/dtos/account/updateAccount.dto'
import { Account } from '@domain/entities/account.entity'
import { AccountType } from '@domain/entities/accountType.entity'
import { Bank } from '@domain/entities/bank.entity'
import { IAccountRepository } from '@domain/interfaces/accountRepository'
import { toDomainGoal } from '@infrastructure/mappers/goal/goalMapper'
import { keepBalance } from '@infrastructure/repositories/prisma/goal/goalPrismaRepository'
import { accountType, bank, account as prismaAccount, Prisma, PrismaClient } from '@prisma/client'
import { taccountType } from '@shared/types/accountType.type'
import { tBank } from '@shared/types/bank.type'

export class AccountPrismaRepository implements IAccountRepository {
  private readonly prisma: PrismaClient

  constructor (prisma: PrismaClient) { this.prisma = prisma }

  public async findById (id: number): Promise<Account | null> {
    const account: prismaAccount | null = await this.prisma.account.findUnique({ where: { id }, include: { bank: true, accountType: true } })
    return account !== null ? this.toDomain(account) : null
  }

  public async findByAccountNumber (accountNumber: string): Promise<Account | null> {
    const account: prismaAccount | null = await this.prisma.account.findFirst({ where: { accountNumber }, include: { bank: true, accountType: true } })
    return account !== null ? this.toDomain(account) : null
  }

  public async create (account: Account): Promise<Account> {
    const savedAccount: prismaAccount = await this.prisma.account.create(
      {
        data:
            {
              idUser: account.idUser,
              name: account.name,
              idBank: account.idBank,
              idAccountType: account.idAccountType,
              balance: account.balance,
              accountNumber: account.accountNumber,
              createdAt: account.createdAt,
              creditUsed: account.creditUsed,
              creditLimit: account.creditLimit,
              cutOffDate: account.cutOffDate,
              paymentDueDate: account.paymentDueDate
            }
      }
    )

    return this.toDomain(savedAccount)
  }

  public async update (id: number, account: updateAccountDTO): Promise<Account> {
    const updateAccount: prismaAccount = await this.prisma.account.update({
      where: { id },
      data: account,
      include: { bank: true, accountType: true }
    })

    return this.toDomain(updateAccount)
  }

  /**
   * Removes an account. The goals that followed it keep what it had.
   *
   * @param {number} id - The account.
   * @returns {Promise<void>}
   */
  public async delete (id: number): Promise<void> {
    await this.prisma.$transaction(async (client: Prisma.TransactionClient): Promise<void> => {
      const goals = await client.goal.findMany({ where: { idAccount: id }, include: { account: true, movements: true } })
      for (const goal of goals.map((row) => toDomainGoal(row))) await keepBalance(client, goal, goal.targetAmount)

      await client.account.delete({ where: { id } })
    })
  }

  /**
   * Whether something points at the account that would be lost with it.
   *
   * @param {number} id - The account.
   * @returns {Promise<boolean>}
   */
  public async hasMovements (id: number): Promise<boolean> {
    const [transaction, transfer, plan] = await Promise.all([
      this.prisma.transactionPF.findFirst({ where: { idAccount: id }, select: { id: true } }),
      this.prisma.transfer.findFirst({ where: { OR: [{ idFromAccount: id }, { idToAccount: id }] }, select: { id: true } }),
      this.prisma.installmentPlan.findFirst({ where: { idAccount: id }, select: { id: true } })
    ])

    return transaction !== null || transfer !== null || plan !== null
  }

  /**
   * Whether the server still has something to register in the account by itself.
   *
   * @param {number} id - The account.
   * @returns {Promise<boolean>}
   */
  public async hasUpcoming (id: number): Promise<boolean> {
    const [job, plan] = await Promise.all([
      this.prisma.scheduledJob.findFirst({ where: { idAccount: id, isActive: true }, select: { id: true } }),
      this.prisma.installmentPlan.findFirst({ where: { idAccount: id, nextChargeDate: { not: null } }, select: { id: true } })
    ])

    return job !== null || plan !== null
  }

  private toDomain (prismaAccount: (prismaAccount & { bank?: bank } & { accountType?: accountType })): Account {
    return new Account(
      prismaAccount.id,
      prismaAccount.idUser,
      prismaAccount.name,
      prismaAccount.idBank,
      prismaAccount.idAccountType,
      prismaAccount.balance.toNumber(),
      prismaAccount.accountNumber,
      prismaAccount.createdAt,
      prismaAccount.updatedAt,
      prismaAccount.creditUsed !== null ? prismaAccount.creditUsed.toNumber() : undefined,
      prismaAccount.creditLimit !== null ? prismaAccount.creditLimit.toNumber() : undefined,
      prismaAccount.cutOffDate !== null ? prismaAccount.cutOffDate : undefined,
      prismaAccount.paymentDueDate !== null ? prismaAccount.paymentDueDate : undefined,
      prismaAccount.bank !== undefined ? new Bank(prismaAccount.bank.id, prismaAccount.bank.name as tBank) : undefined,
      prismaAccount.accountType !== undefined ? new AccountType(prismaAccount.accountType.id, prismaAccount.accountType.name as taccountType) : undefined,
      prismaAccount.isArchived
    )
  }
}
