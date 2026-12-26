/**
 * @file scheduler.service.ts
 * @description Clock of the scheduled jobs.
 *
 * @module Services/Scheduler
 */

// -Use case's import
import { RunDueJobsUseCase } from '@application/use-cases/scheduledJob/runDueJobsUseCase'

/** How often it looks for jobs whose day has come. */
const CHECK_INTERVAL: number = 60 * 1000

/**
 * @class SchedulerService
 * @description Asks for the due jobs when the server starts and once a minute.
 *
 * It holds no calendar of its own: the next day of each job is in the
 * database, so restarting the server loses nothing.
 */
export class SchedulerService {
  private isRunning: boolean = false

  constructor (private readonly runDueJobsUseCase: RunDueJobsUseCase) {}

  /**
   * Starts the clock.
   *
   * @returns {void}
   */
  public start (): void {
    void this.check()
    setInterval(() => { void this.check() }, CHECK_INTERVAL)
  }

  /**
   * One round. A round that takes longer than the interval is not overlapped.
   *
   * @returns {Promise<void>}
   */
  public async check (): Promise<void> {
    if (this.isRunning) return

    this.isRunning = true

    try {
      const registered: number = await this.runDueJobsUseCase.execute()
      if (registered > 0) console.log(`Scheduled jobs: ${registered} transaction(s) registered`)
    } catch (error) {
      // The database may be down for a moment: the server goes on and the next round tries again
      console.error('Scheduled jobs could not be checked', error)
    } finally {
      this.isRunning = false
    }
  }
}
