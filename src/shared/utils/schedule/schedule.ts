/**
 * @file schedule.ts
 * @description Calendar arithmetic of the scheduled jobs.
 *
 * Every date here is a calendar day, kept as midnight UTC: that is how Prisma
 * reads and writes a `DATE` column, and in UTC no day is ever 23 or 25 hours
 * long.
 *
 * @module Utils/Schedule
 */

// -Constant's import
import { SCHEDULE_TIME_ZONE } from '@shared/constants/finance/schedule'

// -Type's import
import { jobFrequency } from '@shared/types/jobFrequency.type'

/** Milliseconds in a day. */
const MS_PER_DAY: number = 86400000

/** What decides the days a job runs on. */
export interface scheduleRule {
  frequency: jobFrequency
  /** Day of a monthly job; past the end of a month it means its last day. */
  dayOfMonth: number | null
  /** Nothing runs before this day, and weekly jobs count from it. */
  startDate: Date
  /** Whether a Saturday or a Sunday is moved to the Friday before. */
  advanceWeekend: boolean
}

/**
 * Adds days to a calendar day.
 *
 * @param {Date} date - Day to start from.
 * @param {number} days - Days to add; negative goes back.
 * @returns {Date}
 */
export const addDays = (date: Date, days: number): Date => new Date(date.getTime() + days * MS_PER_DAY)

/**
 * The most recent of several days.
 *
 * @param {Date[]} dates - Days to compare.
 * @returns {Date}
 */
export const latest = (...dates: Date[]): Date => new Date(Math.max(...dates.map((date: Date) => date.getTime())))

/**
 * A calendar day as `yyyy-MM-dd`.
 *
 * @param {Date} date - Day to format.
 * @returns {string}
 */
export const toDayString = (date: Date): string => date.toISOString().slice(0, 10)

/**
 * Today, in the time zone of the users.
 *
 * @param {Date} now - Current moment.
 * @returns {Date}
 */
export const today = (now: Date = new Date()): Date => {
  // The Swedish format is the ISO one
  return new Date(`${new Intl.DateTimeFormat('sv-SE', { timeZone: SCHEDULE_TIME_ZONE }).format(now)}T00:00:00.000Z`)
}

/**
 * The first day a job has to run after another one.
 *
 * @param {scheduleRule} rule - When the job repeats.
 * @param {Date} after - Day to look from, not included.
 * @returns {Date}
 */
export const nextRunAfter = (rule: scheduleRule, after: Date): Date => {
  // The start date itself is a valid day, so the search begins the day before
  const from: Date = latest(after, addDays(rule.startDate, -1))

  if (rule.frequency === 'weekly' || rule.frequency === 'biweekly') {
    const step: number = rule.frequency === 'weekly' ? 7 : 14
    const elapsed: number = Math.round((from.getTime() - rule.startDate.getTime()) / MS_PER_DAY)

    return addDays(rule.startDate, (Math.floor(elapsed / step) + 1) * step)
  }

  // Three months always hold the answer, even when a weekend moves the 1st into the month before
  return [0, 1, 2]
    .flatMap((offset: number) => daysOfMonth(rule, from.getUTCFullYear(), from.getUTCMonth() + offset))
    .map((date: Date) => rule.advanceWeekend ? beforeWeekend(date) : date)
    .find((date: Date) => date > from) as Date
}

/**
 * The next time a date that repeats every month arrives. A card is given its
 * dates once, and every month they mean the following ones.
 *
 * @param {Date} date - The date it was given.
 * @param {Date} day - Current day.
 * @returns {Date} The same day of a later month, or its last day when the month is shorter.
 */
export const nextMonthly = (date: Date, day: Date): Date => {
  if (date >= day) return date

  return nextRunAfter({ frequency: 'monthly', dayOfMonth: date.getUTCDate(), startDate: date, advanceWeekend: false }, addDays(day, -1))
}

/**
 * The next days a job will run.
 *
 * @param {scheduleRule} rule - When the job repeats.
 * @param {Date} first - First of them, already known.
 * @param {number} count - How many to list.
 * @returns {Date[]}
 */
export const upcomingRuns = (rule: scheduleRule, first: Date, count: number): Date[] => {
  const runs: Date[] = [first]

  while (runs.length < count) runs.push(nextRunAfter(rule, runs[runs.length - 1]))

  return runs
}

/**
 * Days of a month a job falls on, before looking at the weekends.
 *
 * @param {scheduleRule} rule - When the job repeats.
 * @param {number} year - Year.
 * @param {number} month - Month from 0; past 11 it goes on into the next year.
 * @returns {Date[]}
 */
const daysOfMonth = (rule: scheduleRule, year: number, month: number): Date[] => {
  // Day 0 of a month is the last one of the month before
  const lastDay: number = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  const days: number[] = rule.frequency === 'semimonthly' ? [15, lastDay] : [Math.min(rule.dayOfMonth ?? lastDay, lastDay)]

  return days.map((day: number) => new Date(Date.UTC(year, month, day)))
}

/**
 * Moves a Saturday or a Sunday to the Friday before, the way payrolls are paid.
 *
 * @param {Date} date - Day to check.
 * @returns {Date}
 */
const beforeWeekend = (date: Date): Date => {
  const weekday: number = date.getUTCDay()

  if (weekday === 6) return addDays(date, -1)
  if (weekday === 0) return addDays(date, -2)

  return date
}
