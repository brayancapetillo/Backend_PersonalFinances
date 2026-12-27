/**
 * How often a scheduled job repeats.
 *
 * - `semimonthly`: the 15th and the last day of the month, like a payroll.
 * - `weekly`: every 7 days from the start date.
 * - `biweekly`: every 14 days from the start date.
 * - `monthly`: one fixed day of the month.
 */
export type jobFrequency = 'semimonthly' | 'weekly' | 'biweekly' | 'monthly'
