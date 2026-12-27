/**
 * @file token.service.ts
 * @description Service class for handling JWT token generation and verification.
 * This class provides methods for creating access and refresh tokens, as well as
 * verifying their validity and renewing access tokens.
 *
 * @module Services/Authentication
 */

// -Library and tool imports
import jwt from 'jsonwebtoken'

// -DTO's imports
import { refreshTokenPayload, tokenSummary } from '@application/dtos/auth/refreshToken.dto'
import { signInSummary } from '@application/dtos/auth/signIn.dto'
import { twoFactorTokenPayload } from '@application/dtos/auth/twoFactor.dto'

// -Config's import
import { conenv } from '@shared/config/config'

// -Constant's import
import { MS_PER_MINUTE, SESSION_DAYS, TWO_FACTOR_MINUTES } from '@shared/constants/auth/security'

/** Marks the tokens that only prove the password was right, so none passes for another kind. */
const TWO_FACTOR_AUDIENCE: string = 'twoFactor'

/**
 * TokenService class for generating, verifying, and renewing JWT tokens.
 */
export class TokenService {
  // Secrets used for signing tokens, retrieved from conenv
  private readonly accessTokenSecret: string = conenv.ACCESS_TOKEN_SECRET
  private readonly refreshTokenSecret: string = conenv.REFRESH_TOKEN_SECRET

  // A secret of its own: neither the API nor the renewal accept what is signed with it
  private readonly twoFactorTokenSecret: string = `${TWO_FACTOR_AUDIENCE}:${conenv.REFRESH_TOKEN_SECRET}`

  /**
   * Opens or renews a session.
   *
   * @param {signInSummary} user - Whose session it is.
   * @param {boolean} isRemembered - Whether it outlives the browser.
   * @returns {tokenSummary}
   */
  public createSession ({ id, name }: signInSummary, isRemembered: boolean): tokenSummary {
    return {
      accessToken: this.generateAccessToken({ id, name }),
      refreshToken: this.generateRefreshToken({ id, name }, isRemembered),
      expiresAt: new Date(Date.now() + SESSION_DAYS * 24 * 60 * MS_PER_MINUTE),
      isRemembered
    }
  }

  /**
   * Generates a new access token.
   *
   * @param {signInSummary} payload - The payload to encode in the token.
   * @returns {string} The generated access token.
   */
  public generateAccessToken (payload: signInSummary): string {
    return jwt.sign(payload, this.accessTokenSecret, { expiresIn: '15m' })
  }

  /**
   * Generates a new refresh token.
   *
   * @param {signInSummary} payload - The payload to encode in the token.
   * @param {boolean} isRemembered - Whether the session outlives the browser. Renewing keeps it.
   * @returns {string} The generated refresh token.
   */
  public generateRefreshToken (payload: signInSummary, isRemembered: boolean = false): string {
    return jwt.sign({ ...payload, isRemembered }, this.refreshTokenSecret, { expiresIn: `${SESSION_DAYS}d` })
  }

  /**
   * Verifies an access token and returns the decoded payload.
   *
   * @param {string} token - The access token to verify.
   * @returns {signInSummary | null} The decoded payload if valid, or null if invalid.
   */
  public verifyAccessToken (token: string): signInSummary | null {
    try {
      const payload: jwt.JwtPayload | string = jwt.verify(token, this.accessTokenSecret)
      const { id, name } = payload as { id: number, name: string }
      const dataUser: signInSummary = { id, name }
      return dataUser
    } catch (error) {
      return null
    }
  }

  /**
   * Verifies a refresh token and returns the decoded payload.
   *
   * @param {string} token - The refresh token to verify.
   * @returns {refreshTokenPayload | null} The decoded payload if valid, or null if invalid.
   */
  public verifyRefreshToken (token: string): refreshTokenPayload | null {
    try {
      const payload: jwt.JwtPayload | string = jwt.verify(token, this.refreshTokenSecret)
      const { id, name, isRemembered, iat } = payload as refreshTokenPayload
      return { id, name, isRemembered, iat }
    } catch (error) {
      return null
    }
  }

  /**
   * Generates the token that proves the password was right, while the code of
   * the second step arrives.
   *
   * @param {number} id - Who is signing in.
   * @param {boolean} isRemembered - Whether the session will outlive the browser.
   * @returns {string} The generated token.
   */
  public generateTwoFactorToken (id: number, isRemembered: boolean): string {
    return jwt.sign({ id, isRemembered }, this.twoFactorTokenSecret, { expiresIn: `${TWO_FACTOR_MINUTES}m`, audience: TWO_FACTOR_AUDIENCE })
  }

  /**
   * Verifies the token of a second step.
   *
   * @param {string} token - The token to verify.
   * @returns {twoFactorTokenPayload | null} The decoded payload if valid, or null if invalid.
   */
  public verifyTwoFactorToken (token: string): twoFactorTokenPayload | null {
    try {
      const { id, isRemembered, iat } = jwt.verify(token, this.twoFactorTokenSecret, { audience: TWO_FACTOR_AUDIENCE }) as unknown as twoFactorTokenPayload
      return { id, isRemembered, iat }
    } catch (error) {
      return null
    }
  }

  /**
   * Renews an access token using a refresh token.
   *
   * @param {string} token - The refresh token to use for renewing the access token.
   * @returns {string | null} The new access token if successful, or null if failed.
   */
  public renewAccessToken (token: string): string | null {
    try {
      const userPayload: refreshTokenPayload | null = this.verifyRefreshToken(token)
      if (userPayload === null) throw new Error('token generation failed by renew')

      return this.generateAccessToken({ id: userPayload.id, name: userPayload.name })
    } catch (error) {
      return null
    }
  }
}
