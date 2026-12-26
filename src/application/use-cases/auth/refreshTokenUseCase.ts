/**
 * @file refreshTokenUseCase.ts
 * @description This use case handles the refresh token logic, allowing users to obtain new access
 * and refresh tokens using a valid refresh token.
 *
 * @module UseCases/Auth
 */

// -DTO imports
import { refreshTokenDTO, refreshTokenPayload, tokenSummary } from '@application/dtos/auth/refreshToken.dto'
import { signInSummary } from '@application/dtos/auth/signIn.dto'

// -Entity's import
import { UserPF } from '@domain/entities/userPF.entity'

// -Repository's import
import { UserPFPrismaRepository } from '@infrastructure/repositories/prisma/userPF/userPFPrismaRepository'

// -Services imports
import { TokenService } from '@infrastructure/services/jwt/token.service'

// -Utility imports for HTTP responses and error handling
import { clientErrorStatusCodes } from '@shared/constants/http/clientErroStatusCode'
import { HttpError } from '@shared/utils/error/httpError'

/**
 * RefreshTokenUseCase class
 *
 * This class manages the logic for refreshing access tokens using valid refresh tokens.
 */
export class RefreshTokenUseCase {
  /**
   * Constructs a RefreshTokenUseCase instance.
   *
   * @param tokenService - An instance of TokenService for handling token operations.
   * @param userRepository - Tells whether the user still exists and the session is still good.
   */
  constructor (
    private readonly tokenService: TokenService,
    private readonly userRepository: UserPFPrismaRepository
  ) {}

  /**
   * Executes the refresh token process.
   *
   * The signature only proves that the token was issued here. The user is read
   * again because the account may be gone, or its password may have been
   * recovered, which closes the sessions opened before.
   *
   * @param dataRefreshToken - The data transfer object containing the refresh token.
   * @returns A tokenSummary containing the new access and refresh tokens.
   * @throws HttpError if the refresh token is invalid.
   */
  public async execute (dataRefreshToken: refreshTokenDTO): Promise<tokenSummary> {
    const decodedRefreshToken: refreshTokenPayload | null = this.tokenService.verifyRefreshToken(dataRefreshToken.refreshToken)

    if (decodedRefreshToken === null) throw new HttpError(clientErrorStatusCodes.UNAUTHORIZED, 'invalid refresh token')

    const user: UserPF | null = await this.userRepository.findById(decodedRefreshToken.id)
    const isClosed: boolean = user?.sessionsValidFrom != null && decodedRefreshToken.iat * 1000 < user.sessionsValidFrom.getTime()
    if (user === null || isClosed) throw new HttpError(clientErrorStatusCodes.UNAUTHORIZED, 'invalid refresh token')

    const payload: signInSummary = { id: user.id, name: user.name }
    const newAccessToken = this.tokenService.generateAccessToken(payload)
    const newRefreshToken = this.tokenService.generateRefreshToken(payload)

    const newTokens: tokenSummary = { accessToken: newAccessToken, refreshToken: newRefreshToken }

    return newTokens
  }
}
