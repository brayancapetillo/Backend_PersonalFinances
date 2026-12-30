/**
 * @file sendTestNoticeUseCase.ts
 * @description Use case to let a user see that the notices arrive.
 * @module UseCases/Push
 */

// -Entity's import
import { PushSubscription } from '@domain/entities/pushSubscription.entity'

// -Service's import
import { textsIn } from '@application/services/push/noticeTexts'

// -Repository's import
import { PushPrismaRepository } from '@infrastructure/repositories/prisma/push/pushPrismaRepository'

// -Infrastructure service's imports
import { PushService, pushResult } from '@infrastructure/services/push/push.service'

/**
 * @class SendTestNoticeUseCase
 * @description Sends a notice to every browser of a user, at any hour: they are
 * waiting for it.
 */
export class SendTestNoticeUseCase {
  constructor (
    private readonly pushRepository: PushPrismaRepository,
    private readonly pushService: PushService
  ) {}

  /**
   * @param {number} idUser - The caller, taken from the access token.
   * @returns {Promise<number>} How many browsers it was sent to.
   */
  public async execute (idUser: number): Promise<number> {
    const subscriptions: PushSubscription[] = await this.pushRepository.findByUser(idUser)

    const results: pushResult[] = await Promise.all(subscriptions.map(async (subscription: PushSubscription): Promise<pushResult> => {
      const result: pushResult = await this.pushService.send(subscription, { ...textsIn(subscription.language).test, path: '/dashboard/settings?section=application', tag: 'test' })
      if (result === 'gone') await this.pushRepository.forget(subscription.endpoint)

      return result
    }))

    return results.filter((result: pushResult) => result === 'sent').length
  }
}
