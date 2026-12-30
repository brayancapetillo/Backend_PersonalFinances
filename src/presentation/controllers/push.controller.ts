/**
 * @file push.controller.ts
 * @description HTTP layer of the notices.
 * @module Controllers/Push
 */

// -Express imports
import { Request, Response } from 'express'

// -Entity's import
import { PushSubscription } from '@domain/entities/pushSubscription.entity'

// -Repository's import
import { PushPrismaRepository } from '@infrastructure/repositories/prisma/push/pushPrismaRepository'

// -Use case's import
import { SendTestNoticeUseCase } from '@application/use-cases/push/sendTestNoticeUseCase'

// -Service's import
import { PushService } from '@infrastructure/services/push/push.service'

// -Utility imports for HTTP responses and error handling
import { successStatusCodes } from '@shared/constants/http/successStatusCode'
import { errorResponseHttp } from '@shared/utils/errorResponseHttp'
import { authenticatedUserId } from '@shared/utils/request/authenticatedUserId'
import { successResponseHttp } from '@shared/utils/successResponseHttp'

/**
 * @class PushController
 * @description Handles the browsers that accept the notices. There is nothing
 * to decide, so it talks to the repository without a use case in between.
 */
export class PushController {
  constructor (
    private readonly pushRepository: PushPrismaRepository,
    private readonly pushService: PushService,
    private readonly sendTestNotice: SendTestNoticeUseCase
  ) {}

  /**
   * Key a browser needs to accept the notices; null while they are not set up.
   *
   * @param {Request} _req - The HTTP request.
   * @param {Response} res - The HTTP response.
   */
  public async getPublicKey (_req: Request, res: Response): Promise<void> {
    try {
      successResponseHttp<string | null>(res, { statusCode: successStatusCodes.OK, data: this.pushService.publicKey, message: 'return public key' })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }

  /**
   * Stores a browser of the signed in user.
   *
   * @param {Request} req - Carries the subscription in the body.
   * @param {Response} res - The HTTP response.
   */
  public async subscribe (req: Request, res: Response): Promise<void> {
    try {
      const { endpoint, keys, language, currency } = req.body
      await this.pushRepository.save(new PushSubscription(authenticatedUserId(req), endpoint, keys.p256dh, keys.auth, language, currency))

      successResponseHttp<null>(res, { statusCode: successStatusCodes.CREATED, data: null, message: 'subscription successfully created' })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }

  /**
   * Forgets a browser of the signed in user.
   *
   * @param {Request} req - Carries its address in the body.
   * @param {Response} res - The HTTP response.
   */
  public async unsubscribe (req: Request, res: Response): Promise<void> {
    try {
      await this.pushRepository.remove(authenticatedUserId(req), req.body.endpoint)

      successResponseHttp<null>(res, { statusCode: successStatusCodes.OK, data: null, message: 'subscription successfully deleted' })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }

  /**
   * Sends a notice to the browsers of the caller.
   *
   * @param {Request} req - Request of a signed in user.
   * @param {Response} res - How many browsers it was sent to.
   * @returns {Promise<void>}
   */
  public async test (req: Request, res: Response): Promise<void> {
    try {
      const sent: number = await this.sendTestNotice.execute(authenticatedUserId(req))

      successResponseHttp<number>(res, { statusCode: successStatusCodes.OK, data: sent, message: 'test notice sent' })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }
}
