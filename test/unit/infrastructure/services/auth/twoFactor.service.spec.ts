// -Library and tool imports
import { expect } from 'chai'
import Sinon from 'sinon'
import { Secret, TOTP } from 'otpauth'

// -Services imports
import { TokenService } from '@infrastructure/services/jwt/token.service'
import { TwoFactorService } from '@infrastructure/services/auth/twoFactor.service'

// -Config's import
import { conenv } from '@shared/config/config'

describe('two-step verification', (): void => {
  const service: TwoFactorService = new TwoFactorService()
  const codeAt = (secret: string, timestamp: number): string => new TOTP({ secret: Secret.fromBase32(secret) }).generate({ timestamp })

  beforeEach((): void => {
    for (const key of ['TWO_FACTOR_KEY', 'ACCESS_TOKEN_SECRET', 'REFRESH_TOKEN_SECRET'] as const) Sinon.stub(conenv, key).value(`${key} of the tests`)
  })
  afterEach((): void => Sinon.restore())

  it('should accept the code of the app, and the ones next to it for clocks that are off', (): void => {
    const secret: string = service.createSecret()
    const now: number = Date.now()
    const step: number = service.findStep(secret, codeAt(secret, now)) as number

    expect(step).to.be.closeTo(now / 30000, 1.1)
    expect(service.findStep(secret, codeAt(secret, now - 30000))).to.equal(step - 1)
    expect(service.findStep(secret, codeAt(secret, now - 120000))).to.equal(null)
  })

  it('should read its own secrets, and refuse the ones that were touched', (): void => {
    const secret: string = service.createSecret()
    const encrypted: string = service.encrypt(secret)
    const touched: Buffer = Buffer.from(encrypted, 'base64')
    touched[touched.length - 1] ^= 1

    expect(encrypted).to.not.include(secret)
    expect(service.decrypt(encrypted)).to.equal(secret)
    expect(() => service.decrypt(touched.toString('base64'))).to.throw()
  })

  it('should recognise a recovery code however it is typed', (): void => {
    const [code]: string[] = service.createRecoveryCodes()

    expect(service.hashRecoveryCode(` ${code.toUpperCase().replace('-', ' ')} `)).to.equal(service.hashRecoveryCode(code))
  })

  it('should not take the token of the first step for a session', (): void => {
    const tokens: TokenService = new TokenService()
    const proof: string = tokens.generateTwoFactorToken(1, true)

    expect(tokens.verifyTwoFactorToken(proof)).to.include({ id: 1, isRemembered: true })
    expect(tokens.verifyAccessToken(proof)).to.equal(null)
    expect(tokens.verifyRefreshToken(proof)).to.equal(null)
    expect(tokens.verifyTwoFactorToken(tokens.generateRefreshToken({ id: 1, name: 'x' }))).to.equal(null)
  })
})
