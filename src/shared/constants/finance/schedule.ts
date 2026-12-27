import { jobFrequency } from '@shared/types/jobFrequency.type'

/** Every frequency a job can have. */
export const JOB_FREQUENCIES: readonly [jobFrequency, ...jobFrequency[]] = ['semimonthly', 'weekly', 'biweekly', 'monthly']

/**
 * Time zone that decides what day it is. The server can run in another one,
 * and near midnight it would register the payroll a day early or late.
 */
export const SCHEDULE_TIME_ZONE: string = 'America/Mexico_City'

/** Noon in Mexico City, in milliseconds from midnight UTC: far enough from both edges of the day. */
export const NOON_OFFSET: number = 18 * 60 * 60 * 1000
