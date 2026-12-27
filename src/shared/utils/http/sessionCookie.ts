/**
 * @file sessionCookie.ts
 * @description The cookie that keeps a session open. The scripts of a page cannot
 * read it, so malicious code that slipped into one could not take it away.
 *
 * @module Utils/Http
 */

// -DTO's import
import { tokenSummary } from '@application/dtos/auth/refreshToken.dto'

// -Config's import
import { conenv } from '@shared/config/config'

// -Express imports
import { CookieOptions, Request, Response } from 'express'

const COOKIE_NAME: string = 'session'

/**
 * `strict` keeps other sites from sending it, and the path keeps it out of
 * every request that has no use for it. With HTTPS it never travels without it.
 */
const OPTIONS: CookieOptions = {
  httpOnly: true,
  sameSite: 'strict',
  secure: conenv.APP_URL.startsWith('https:'),
  path: '/_api/v/auth'
}

/**
 * Leaves the session in the browser. Without an expiry date the browser drops
 * it when it closes.
 *
 * @param {Response} res - The response.
 * @param {tokenSummary} session - Session that was opened or renewed.
 * @returns {void}
 */
export const setSessionCookie = (res: Response, { refreshToken, expiresAt, isRemembered }: tokenSummary): void => {
  res.cookie(COOKIE_NAME, refreshToken, { ...OPTIONS, expires: isRemembered ? expiresAt : undefined })
}

/**
 * Takes the session out of the browser.
 *
 * @param {Response} res - The response.
 * @returns {void}
 */
export const clearSessionCookie = (res: Response): void => {
  res.clearCookie(COOKIE_NAME, OPTIONS)
}

/**
 * The refresh token that came with a request.
 *
 * @param {Request} req - The request.
 * @returns {string} Empty when there is none.
 */
export const readSessionCookie = (req: Request): string => {
  const token: unknown = req.cookies?.[COOKIE_NAME]

  return typeof token === 'string' ? token : ''
}
