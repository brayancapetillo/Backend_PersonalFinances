/**
 * @file user.controller.ts
 * @description Controller for handling user-related operations such as retrieving the accounts of a user.
 * This controller interacts with the respective use cases to perform the necessary business logic and send responses to the client.
 *
 * @module Controller/User
 */

// -Library and tool imports
import { Request, Response } from 'express'

// -Entity's import
import { Account } from '@domain/entities/account.entity'
import { Sex } from '@domain/entities/sex.entity'

// -Use Case's import
import { ChangePasswordUseCase } from '@application/use-cases/user/changePasswordUseCase'
import { GetProfileUseCase } from '@application/use-cases/user/getProfileUseCase'
import { GetSexesUseCase } from '@application/use-cases/user/getSexesUseCase'
import { UpdatePhotoUseCase } from '@application/use-cases/user/updatePhotoUseCase'
import { UpdateProfileUseCase } from '@application/use-cases/user/updateProfileUseCase'
import { GetAccountsUserUseCase } from '@application/use-cases/user/getAccountsUserUseCase'

// -DTO's import
import { changePasswordDTO, profileDTO, updatePhotoDTO, updateProfileDTO } from '@application/dtos/userPF/profile.dto'
import { signInSummary } from '@application/dtos/auth/signIn.dto'

// -Utility imports for HTTP responses and error handling
import { clientErrorStatusCodes } from '@shared/constants/http/clientErroStatusCode'
import { successStatusCodes } from '@shared/constants/http/successStatusCode'
import { successResponseHttp } from '@shared/utils/successResponseHttp'
import { errorResponseHttp } from '@shared/utils/errorResponseHttp'
import { HttpError } from '@shared/utils/error/httpError'

/**
 * UserController class handles the user-related processes.
 * It contains methods for retrieving user account entities.
 */
export class UserController {
  /**
   * Creates an instance of UserController.
   * @param {GetAccountsUserUseCase} getAccountsUserUseCase - Use case for handling the retrieval of user accounts.
   * @param {GetProfileUseCase} getProfileUseCase - Use case for reading the profile.
   * @param {UpdateProfileUseCase} updateProfileUseCase - Use case for updating the profile.
   * @param {ChangePasswordUseCase} changePasswordUseCase - Use case for changing the password.
   * @param {UpdatePhotoUseCase} updatePhotoUseCase - Use case for changing the picture.
   * @param {GetSexesUseCase} getSexesUseCase - Use case for listing the options of the sex field.
   */
  constructor (
    private readonly getAccountsUserUseCase: GetAccountsUserUseCase,
    private readonly getProfileUseCase: GetProfileUseCase,
    private readonly updateProfileUseCase: UpdateProfileUseCase,
    private readonly changePasswordUseCase: ChangePasswordUseCase,
    private readonly updatePhotoUseCase: UpdatePhotoUseCase,
    private readonly getSexesUseCase: GetSexesUseCase
  ) {}

  /**
   * Handles requests to retrieve the accounts of a user.
   *
   * The identifier in the URL is checked against the one carried by the access
   * token: `verifyAuth` only proves the token is valid, not that it belongs to
   * the user being asked about. Without this check any signed in user could
   * read somebody else's accounts by changing the number in the path.
   *
   * @param {Request} req - The HTTP request object containing the user ID as a parameter.
   * @param {Response} res - The HTTP response object to send the result.
   */
  public async getAccountsUser (req: Request, res: Response): Promise<void> {
    try {
      const idUser: number = Number(req.params.idUser)
      const authenticatedUser: signInSummary = req.user as signInSummary

      if (Number.isNaN(idUser)) {
        throw new HttpError(clientErrorStatusCodes.BAD_REQUEST, 'invalid user id')
      }

      if (authenticatedUser?.id !== idUser) {
        throw new HttpError(clientErrorStatusCodes.FORBIDDEN, 'the accounts do not belong to the authenticated user')
      }

      const accounts: Account[] = await this.getAccountsUserUseCase.execute(idUser)

      successResponseHttp<Account[]>(res, { statusCode: successStatusCodes.OK, data: accounts, message: 'return all accounts of user' })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }

  /**
   * Returns the profile of the authenticated user.
   *
   * @param {Request} req - The HTTP request object.
   * @param {Response} res - The HTTP response object to send the result.
   */
  public async getProfile (req: Request, res: Response): Promise<void> {
    try {
      const profile: profileDTO = await this.getProfileUseCase.execute(this.authenticatedUserId(req))

      successResponseHttp<profileDTO>(res, { statusCode: successStatusCodes.OK, data: profile, message: 'profile successfully returned' })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }

  /**
   * Updates the profile of the authenticated user.
   *
   * @param {Request} req - The HTTP request object, with the new values in the body.
   * @param {Response} res - The HTTP response object to send the result.
   */
  public async updateProfile (req: Request, res: Response): Promise<void> {
    try {
      const { name, lastName, birthday, phone, idSex, street, neighborhood, city, state, zipCode } = req.body
      const trimmed = (value: string | null): string | null => value !== null ? value.trim() : null

      const updateProfile: updateProfileDTO = {
        name: String(name).trim(),
        lastName: trimmed(lastName),
        birthday: birthday !== null ? new Date(String(birthday)) : null,
        phone,
        idSex,
        street: trimmed(street),
        neighborhood: trimmed(neighborhood),
        city: trimmed(city),
        state: trimmed(state),
        zipCode
      }

      const profile: profileDTO = await this.updateProfileUseCase.execute(this.authenticatedUserId(req), updateProfile)

      successResponseHttp<profileDTO>(res, { statusCode: successStatusCodes.OK, data: profile, message: 'profile successfully updated' })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }

  /**
   * Changes or removes the picture of the authenticated user.
   *
   * @param {Request} req - The HTTP request object, with the picture in the body.
   * @param {Response} res - The HTTP response object to send the result.
   */
  public async updatePhoto (req: Request, res: Response): Promise<void> {
    try {
      const { photo }: updatePhotoDTO = req.body

      const profile: profileDTO = await this.updatePhotoUseCase.execute(this.authenticatedUserId(req), photo)

      successResponseHttp<profileDTO>(res, { statusCode: successStatusCodes.OK, data: profile, message: 'photo successfully updated' })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }

  /**
   * Lists the options of the sex field.
   *
   * @param {Request} _req - The HTTP request object.
   * @param {Response} res - The HTTP response object to send the result.
   */
  public async getSexes (_req: Request, res: Response): Promise<void> {
    try {
      const sexes: Sex[] = await this.getSexesUseCase.execute()

      successResponseHttp<Sex[]>(res, { statusCode: successStatusCodes.OK, data: sexes, message: 'sexes successfully returned' })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }

  /**
   * Changes the password of the authenticated user.
   *
   * @param {Request} req - The HTTP request object, with both passwords in the body.
   * @param {Response} res - The HTTP response object to send the result.
   */
  public async changePassword (req: Request, res: Response): Promise<void> {
    try {
      const { currentPassword, newPassword }: changePasswordDTO = req.body

      await this.changePasswordUseCase.execute(this.authenticatedUserId(req), { currentPassword, newPassword })

      successResponseHttp<null>(res, { statusCode: successStatusCodes.OK, data: null, message: 'password successfully changed' })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }

  /**
   * The caller, taken from the access token and never from the request.
   *
   * @private
   * @param {Request} req - The HTTP request object.
   * @returns {number} The authenticated user.
   * @throws {HttpError} When the token carried no user.
   */
  private authenticatedUserId (req: Request): number {
    const authenticatedUser: signInSummary | undefined = req.user as signInSummary | undefined
    if (authenticatedUser === undefined) throw new HttpError(clientErrorStatusCodes.FORBIDDEN, 'user not found in the access token')

    return authenticatedUser.id
  }
}
