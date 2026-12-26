/**
 * @file finances.ts
 * @description Accounts and movements for the integration tests.
 * @module Test/Support
 */

// -Prisma client's imports
import prisma from '@infrastructure/database/prisma/prismaClient'
import { account } from '@prisma/client'

let accounts: number = 0

/**
 * Identifier of a row of a catalogue, by its name.
 *
 * @param {'accountType' | 'bank' | 'category' | 'transactionType'} catalogue - Where to look.
 * @param {string} name - Its name.
 * @returns {Promise<number>}
 */
export const idOf = async (catalogue: 'accountType' | 'bank' | 'category' | 'transactionType', name: string): Promise<number> => {
  const row: { id: number } | null = await (prisma[catalogue] as any).findFirst({ where: { name } })
  if (row === null) throw new Error(`${catalogue} ${name} is not in the test database`)

  return row.id
}

/**
 * Opens an account straight in the database.
 *
 * @param {number} idUser - Its owner.
 * @param {'Debit' | 'Credit' | 'cash'} type - Its type.
 * @param {number} amount - Its balance, or what is owed on a card.
 * @returns {Promise<account>}
 */
export const createAccount = async (idUser: number, type: 'Debit' | 'Credit' | 'cash', amount: number): Promise<account> => await prisma.account.create({
  data: {
    idUser,
    name: type,
    idBank: await idOf('bank', 'Banorte'),
    idAccountType: await idOf('accountType', type),
    balance: type === 'Credit' ? 0 : amount,
    creditUsed: type === 'Credit' ? amount : null,
    creditLimit: type === 'Credit' ? 30000 : null,
    accountNumber: String(++accounts).padStart(16, '7')
  }
})

/**
 * What an account holds, or what is owed when it is a card.
 *
 * @param {number} id - The account.
 * @returns {Promise<number>}
 */
export const amountOf = async (id: number): Promise<number> => {
  const { balance, creditUsed, accountType } = await prisma.account.findUniqueOrThrow({ where: { id }, include: { accountType: true } })

  return Number(accountType.name === 'Credit' ? creditUsed : balance)
}
