/**
 * @file twoFactor.controller.ts
 * @description Controller for turning the two-step verification on and off.
 * @module Controller/TwoFactor
 */

// -Library and tool imports
import { Request, Response } from 'express'

// -DTO's import
import { recoveryCodesDTO, twoFactorSetupDTO } from '@application/dtos/auth/twoFactor.dto'

// -Use Case's import
import { DisableTwoFactorUseCase } from '@application/use-cases/twoFactor/disableTwoFactorUseCase'
import { EnableTwoFactorUseCase } from '@application/use-cases/twoFactor/enableTwoFactorUseCase'
import { SetupTwoFactorUseCase } from '@application/use-cases/twoFactor/setupTwoFactorUseCase'

// -Utility imports for HTTP responses and error handling
import { successStatusCodes } from '@shared/constants/http/successStatusCode'
import { errorResponseHttp } from '@shared/utils/errorResponseHttp'
import { authenticatedUserId } from '@shared/utils/request/authenticatedUserId'
import { successResponseHttp } from '@shared/utils/successResponseHttp'

/**
 * TwoFactorController class handles the two-step verification of the
 * authenticated user.
 */
export class TwoFactorController {
  /**
   * Creates an instance of TwoFactorController.
   * @param {SetupTwoFactorUseCase} setupTwoFactorUseCase - Use case for sharing a secret with the app.
   * @param {EnableTwoFactorUseCase} enableTwoFactorUseCase - Use case for turning it on.
   * @param {DisableTwoFactorUseCase} disableTwoFactorUseCase - Use case for turning it off.
   */
  constructor (
    private readonly setupTwoFactorUseCase: SetupTwoFactorUseCase,
    private readonly enableTwoFactorUseCase: EnableTwoFactorUseCase,
    private readonly disableTwoFactorUseCase: DisableTwoFactorUseCase
  ) {}

  /**
   * Answers the secret for the authenticator app.
   *
   * @param {Request} req - The HTTP request object, with the password in the body.
   * @param {Response} res - The HTTP response object to send the result.
   */
  public async setup (req: Request, res: Response): Promise<void> {
    try {
      const setup: twoFactorSetupDTO = await this.setupTwoFactorUseCase.execute(authenticatedUserId(req), req.body)

      successResponseHttp<twoFactorSetupDTO>(res, { statusCode: successStatusCodes.OK, data: setup, message: 'secret successfully created' })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }

  /**
   * Turns the verification on.
   *
   * @param {Request} req - The HTTP request object, with the first code in the body.
   * @param {Response} res - The HTTP response object to send the result.
   */
  public async enable (req: Request, res: Response): Promise<void> {
    try {
      const codes: recoveryCodesDTO = await this.enableTwoFactorUseCase.execute(authenticatedUserId(req), req.body)

      successResponseHttp<recoveryCodesDTO>(res, { statusCode: successStatusCodes.OK, data: codes, message: 'two-step verification successfully enabled' })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }

  /**
   * Turns the verification off.
   *
   * @param {Request} req - The HTTP request object, with the password and a code in the body.
   * @param {Response} res - The HTTP response object to send the result.
   */
  public async disable (req: Request, res: Response): Promise<void> {
    try {
      await this.disableTwoFactorUseCase.execute(authenticatedUserId(req), req.body)

      successResponseHttp<null>(res, { statusCode: successStatusCodes.OK, data: null, message: 'two-step verification successfully disabled' })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }
}
