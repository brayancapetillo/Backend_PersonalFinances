// -Library and tool imports
import { expect } from 'chai'

// -Utility's import
import { nextMonthly, nextRunAfter, scheduleRule, today, toDayString, upcomingRuns } from '@shared/utils/schedule/schedule'

const day = (value: string): Date => new Date(`${value}T00:00:00.000Z`)

const rule = (changes: Partial<scheduleRule>): scheduleRule => ({
  frequency: 'semimonthly',
  dayOfMonth: null,
  startDate: day('2026-01-01'),
  advanceWeekend: false,
  ...changes
})

const runs = (schedule: scheduleRule, after: string, count: number): string[] =>
  upcomingRuns(schedule, nextRunAfter(schedule, day(after)), count).map(toDayString)

describe('schedule of the jobs', (): void => {
  it('should move the date of a card to the following month once it has passed', (): void => {
    const dates: Array<[string, string, string]> = [
      ['2026-12-28', '2026-12-27', '2026-12-28'],
      ['2026-12-28', '2026-12-28', '2026-12-28'],
      ['2026-12-28', '2026-12-29', '2027-01-28'],
      ['2026-10-31', '2027-02-01', '2027-02-28'],
      ['2026-10-31', '2027-03-01', '2027-03-31'],
      ['2025-01-10', '2027-01-10', '2027-01-10']
    ]

    for (const [date, now, expected] of dates) expect(toDayString(nextMonthly(day(date), day(now))), `${date} on ${now}`).to.equal(expected)
  })

  it('should run a payroll on the 15th and the last day of each month', (): void => {
    expect(runs(rule({}), '2026-12-23', 5)).to.deep.equal(['2026-12-31', '2027-01-15', '2027-01-31', '2027-02-15', '2027-02-28'])
  })

  it('should pay on Friday when the day falls on a weekend', (): void => {
    // 2027-01-31 is a Sunday, 2027-05-15 a Saturday
    expect(runs(rule({ advanceWeekend: true }), '2027-01-15', 1)).to.deep.equal(['2027-01-29'])
    expect(runs(rule({ advanceWeekend: true }), '2027-01-29', 1)).to.deep.equal(['2027-02-15'])
    expect(runs(rule({ advanceWeekend: true }), '2027-04-30', 1)).to.deep.equal(['2027-05-14'])
  })

  it('should count the 29th of February', (): void => {
    expect(runs(rule({}), '2028-02-15', 1)).to.deep.equal(['2028-02-29'])
  })

  it('should use the last day when a month is shorter than the chosen one', (): void => {
    expect(runs(rule({ frequency: 'monthly', dayOfMonth: 31 }), '2027-01-31', 3)).to.deep.equal(['2027-02-28', '2027-03-31', '2027-04-30'])
  })

  it('should move the 1st to the month before when it falls on a weekend', (): void => {
    // 2027-08-01 is a Sunday
    expect(runs(rule({ frequency: 'monthly', dayOfMonth: 1, advanceWeekend: true }), '2027-07-01', 2)).to.deep.equal(['2027-07-30', '2027-09-01'])
  })

  it('should repeat every 7 and every 14 days from the start date', (): void => {
    expect(runs(rule({ frequency: 'weekly', startDate: day('2026-12-24') }), '2026-12-23', 3)).to.deep.equal(['2026-12-24', '2026-12-31', '2027-01-07'])
    expect(runs(rule({ frequency: 'biweekly', startDate: day('2026-12-10') }), '2026-12-23', 2)).to.deep.equal(['2026-12-24', '2027-01-07'])
  })

  it('should not run before the start date', (): void => {
    expect(runs(rule({ startDate: day('2027-03-15') }), '2026-12-23', 2)).to.deep.equal(['2027-03-15', '2027-03-31'])
  })

  it('should decide what day it is in Mexico and not in UTC', (): void => {
    expect(toDayString(today(new Date('2026-12-31T05:59:00.000Z')))).to.equal('2026-12-30')
    expect(toDayString(today(new Date('2026-12-31T06:00:00.000Z')))).to.equal('2026-12-31')
  })
})
