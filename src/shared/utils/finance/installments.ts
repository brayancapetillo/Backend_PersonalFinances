/**
 * @file installments.ts
 * @description How a purchase in monthly installments without interest is split.
 * @module Utils/Finance
 */

/** Installments without interest a bank offers at most. */
export const MAX_INSTALLMENTS: number = 48

/**
 * Amount of one installment, in cents so that nothing is lost: the last one
 * takes what is left of the division.
 *
 * @param {number} total - Amount of the purchase.
 * @param {number} months - How many installments.
 * @param {number} number - Which one, from 1.
 * @returns {number}
 */
export const installmentAmount = (total: number, months: number, number: number): number => {
  const cents: number = Math.round(total * 100)
  const each: number = Math.floor(cents / months)

  return (number === months ? cents - each * (months - 1) : each) / 100
}

/**
 * What is left to pay after some installments.
 *
 * @param {number} total - Amount of the purchase.
 * @param {number} months - How many installments.
 * @param {number} count - How many went by.
 * @returns {number}
 */
export const amountAfter = (total: number, months: number, count: number): number => {
  if (count >= months) return 0

  return (Math.round(total * 100) - Math.floor(Math.round(total * 100) / months) * count) / 100
}

/**
 * Day of an installment: the same of the purchase, or the last of the month
 * when it is shorter.
 *
 * @param {Date} purchaseDate - Day of the purchase, at midnight UTC.
 * @param {number} number - Which one, from 1. The first one is the purchase itself.
 * @returns {Date}
 */
export const installmentDate = (purchaseDate: Date, number: number): Date => {
  const [year, month] = [purchaseDate.getUTCFullYear(), purchaseDate.getUTCMonth() + number - 1]
  const lastDay: number = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()

  return new Date(Date.UTC(year, month, Math.min(purchaseDate.getUTCDate(), lastDay)))
}
