/**
 * @file balanceProjection.dto.ts
 * @description How much money there will be at the end of the month.
 * @module DTO/Summary
 */

/** A scheduled movement still to come this month. */
export interface projectedMovementDTO {
  /** Calendar day, as `yyyy-MM-dd`. */
  day: string
  name: string
  /** Negative when it takes money. */
  amount: number
  /** Money in debit and cash once it happens. */
  balance: number
}

export interface balanceProjectionDTO {
  /** Last day of the month, as `yyyy-MM-dd`. */
  until: string
  /** Money in debit and cash right now. */
  balance: number
  /** What it will be, if nothing else happens. */
  projected: number
  /** The least there will be on the way, and when; null when it never goes below today. */
  lowest: { day: string, balance: number } | null
  /** What the scheduled movements will charge to credit cards. */
  cardCharges: number
  movements: projectedMovementDTO[]
}
