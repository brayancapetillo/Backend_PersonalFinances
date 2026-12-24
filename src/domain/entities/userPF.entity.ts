/**
 * @file userPF.entity.ts
 * @description This class represents a UserPF entity in the system.
 * It encapsulates the properties and behaviors of a user.
 * @module Entities
 */

/** Data the user adds later from the settings screen; sign up neither asks for it nor returns it. */
export type userPFOptionalData = 'street' | 'neighborhood' | 'city' | 'state' | 'zipCode' | 'photo'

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
    public photo: string | null = null
  ) {}
}
