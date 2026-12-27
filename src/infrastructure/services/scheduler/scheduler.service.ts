/**
 * @file scheduler.service.ts
 * @description Clock of everything the server does on its own.
 * @module Services/Scheduler
 */

/** How often it looks for what is due. */
const CHECK_INTERVAL: number = 60 * 1000

/** Something to do in every round. */
export interface scheduledTask {
  /** What it is called in the log. */
  name: string
  /** Does what is due and says how much it was. */
  run: () => Promise<number>
}

/**
 * @class SchedulerService
 * @description Does what is due when the server starts and once a minute.
 *
 * It holds no calendar of its own: what is due is in the database, so
 * restarting the server loses nothing.
 */
export class SchedulerService {
  private isRunning: boolean = false

  constructor (private readonly tasks: scheduledTask[]) {}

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
   * One round, with the tasks in their order. A round that takes longer than
   * the interval is not overlapped.
   *
   * @returns {Promise<void>}
   */
  public async check (): Promise<void> {
    if (this.isRunning) return

    this.isRunning = true

    for (const { name, run } of this.tasks) {
      try {
        const count: number = await run()
        if (count > 0) console.log(`${name}: ${count}`)
      } catch (error) {
        // The database may be down for a moment: the server goes on and the next round tries again
        console.error(`${name} could not be checked`, error)
      }
    }

    this.isRunning = false
  }
}
