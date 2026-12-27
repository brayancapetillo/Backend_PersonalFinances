/**
 * @file twoFactor.service.ts
 * @description The cryptography of the two-step verification: the secret shared
 * with the authenticator app, its codes and the recovery codes.
 *
 * @module Services/Authentication
 */

// -Library and tool imports
import { Secret, TOTP } from 'otpauth'
import { toDataURL } from 'qrcode'

// -Node.js imports
import { createCipheriv, createDecipheriv, createHmac, hkdfSync, randomBytes } from 'crypto'

// -Config's import
import { conenv } from '@shared/config/config'

// -Constant's import
import { RECOVERY_CODES } from '@shared/constants/auth/security'

/** Name the authenticator app shows next to the account. */
const ISSUER: string = 'Personal Finances'

/** Seconds each code lasts. */
const PERIOD: number = 30

/** Codes accepted before and after the current one, for clocks that are a little off. */
const WINDOW: number = 1

const ALGORITHM = 'aes-256-gcm'
const IV_BYTES: number = 12
const TAG_BYTES: number = 16

/** Random bytes of a recovery code: ten characters. */
const RECOVERY_BYTES: number = 5

/**
 * @class TwoFactorService
 * @description Creates and checks everything the second step needs.
 */
export class TwoFactorService {
  /**
   * A new secret to share with the authenticator app.
   *
   * @returns {string} The secret in base 32, as the apps take it by hand.
   */
  public createSecret (): string {
    return new Secret({ size: 20 }).base32
  }

  /**
   * The QR code an authenticator app reads.
   *
   * @param {string} email - Account it belongs to.
   * @param {string} secret - The secret in base 32.
   * @returns {Promise<string>} The picture as a data URL.
   */
  public async createQrCode (email: string, secret: string): Promise<string> {
    return await toDataURL(this.totp(secret, email).toString(), { margin: 2, width: 240 })
  }

  /**
   * Checks a code of the app.
   *
   * @param {string} secret - The secret in base 32.
   * @param {string} code - The six digits.
   * @returns {number | null} The period the code belongs to, or null when it is wrong.
   */
  public findStep (secret: string, code: string): number | null {
    const timestamp: number = Date.now()
    const delta: number | null = this.totp(secret).validate({ token: code, timestamp, window: WINDOW })

    return delta !== null ? Math.floor(timestamp / 1000 / PERIOD) + delta : null
  }

  /**
   * New recovery codes.
   *
   * @returns {string[]} The codes, to be shown only once.
   */
  public createRecoveryCodes (): string[] {
    return Array.from({ length: RECOVERY_CODES }, () => randomBytes(RECOVERY_BYTES).toString('hex').replace(/^(.{5})/, '$1-'))
  }

  /**
   * What is stored of a recovery code. It is keyed, because the codes are short
   * enough to be guessed from a plain hash.
   *
   * @param {string} code - The code, however it was typed.
   * @returns {string} The hash.
   */
  public hashRecoveryCode (code: string): string {
    return createHmac('sha256', this.key('recovery-codes')).update(code.toLowerCase().replace(/[^a-f\d]/g, '')).digest('hex')
  }

  /**
   * Encrypts a secret. It cannot be hashed like a password: the codes are
   * calculated from it.
   *
   * @param {string} secret - The secret in base 32.
   * @returns {string}
   */
  public encrypt (secret: string): string {
    const iv: Buffer = randomBytes(IV_BYTES)
    const cipher = createCipheriv(ALGORITHM, this.key('secrets'), iv)
    const encrypted: Buffer = Buffer.concat([cipher.update(secret, 'utf8'), cipher.final()])

    return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString('base64')
  }

  /**
   * Reads a secret that was encrypted here.
   *
   * @param {string} encrypted - What is stored.
   * @returns {string} The secret in base 32.
   * @throws {Error} When the key changed, or somebody touched what was stored.
   */
  public decrypt (encrypted: string): string {
    const data: Buffer = Buffer.from(encrypted, 'base64')
    const decipher = createDecipheriv(ALGORITHM, this.key('secrets'), data.subarray(0, IV_BYTES))
    decipher.setAuthTag(data.subarray(IV_BYTES, IV_BYTES + TAG_BYTES))

    return Buffer.concat([decipher.update(data.subarray(IV_BYTES + TAG_BYTES)), decipher.final()]).toString('utf8')
  }

  private totp (secret: string, label: string = ''): TOTP {
    return new TOTP({ issuer: ISSUER, label, secret: Secret.fromBase32(secret), period: PERIOD })
  }

  /**
   * A key for one purpose only.
   *
   * @private
   * @param {string} purpose - What it is for.
   * @returns {Buffer}
   * @throws {Error} When there is nothing to derive it from.
   */
  private key (purpose: string): Buffer {
    if (conenv.TWO_FACTOR_KEY === '') throw new Error('TWO_FACTOR_KEY is not configured')

    return Buffer.from(hkdfSync('sha256', conenv.TWO_FACTOR_KEY, '', purpose, 32))
  }
}
