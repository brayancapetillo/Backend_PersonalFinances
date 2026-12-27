/**
 * @file userPF.entity.ts
 * @description This class represents a UserPF entity in the system.
 * It encapsulates the properties and behaviors of a user.
 * @module Entities
 */

/** Data the user adds later from the settings screen; sign up neither asks for it nor returns it. */
export type userPFOptionalData = 'street' | 'neighborhood' | 'city' | 'state' | 'zipCode' | 'photo'

/** What protects the sign in. It never leaves the server. */
export type userPFSecurityData = 'failedAttempts' | 'lockedUntil' | 'sessionsValidFrom' | 'twoFactorSecret' | 'twoFactorEnabled' | 'twoFactorLastStep'

/**
 * UserPF class
 *
 * This class defines the structure of a UserPF entity, including all the
 * necessary properties that represent a user in the application.
 */
export class UserPF {
  constructor (
    public readonly id: number,
    public email: string,
    public name: string,
    public lastName: string | null,
    public birthday: Date | null,
    public phone: string | null,
    public idSex: number,
    public idLenguage: number,
    public password: string,
    public verify: boolean,
    public createdAt: Date,
    public updatedAt: Date,
    public street: string | null = null,
    public neighborhood: string | null = null,
    public city: string | null = null,
    public state: string | null = null,
    public zipCode: string | null = null,
    /** Small picture as a data URL, so it needs no file storage of its own. */
    public photo: string | null = null,
    /** Wrong passwords in a row since the last time the user got in. */
    public failedAttempts: number = 0,
    /** Nobody gets in before this moment. */
    public lockedUntil: Date | null = null,
    /** Sessions opened before this moment are no longer renewed. */
    public sessionsValidFrom: Date | null = null,
    /** Secret shared with the authenticator app, encrypted. */
    public twoFactorSecret: string | null = null,
    /** Whether signing in also asks for a code. */
    public twoFactorEnabled: boolean = false,
    /** Last period whose code was used, so none works twice. */
    public twoFactorLastStep: number | null = null
  ) {}
}
