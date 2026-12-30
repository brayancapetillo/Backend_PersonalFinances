/**
 * @file client.ts
 * @description A browser for the integration tests: it keeps the cookie of the session
 * and signs its requests.
 *
 * @module Test/Support
 */

// -Library and tool imports
import bcrypt from 'bcrypt'
import chai from 'chai'
import chaiHttp from 'chai-http'

// -Application's import
import app from 'src/main/app'

// -Middleware's import
import { accountLimit, signInLimit } from '@presentation/middlewares/security/rateLimit'

// -Prisma client's imports
import prisma from '@infrastructure/database/prisma/prismaClient'
import { userPF } from '@prisma/client'

chai.use(chaiHttp)

/** Password of every user of the tests. */
export const PASSWORD: string = 'Password123#'

/** What a request got back. */
export interface answer {
  status: number
  message: string
  data: any
  /** The cookie that came with it, with its attributes. */
  cookie: string | undefined
  headers: Record<string, string>
}

let users: number = 0

/**
 * Registers a user, already verified, straight in the database.
 *
 * @param {Partial<userPF>} changes - What has to be different.
 * @returns {Promise<userPF>}
 */
export const createUser = async (changes: Partial<userPF> = {}): Promise<userPF> => await prisma.userPF.create({
  data: {
    email: `user${++users}@example.com`,
    name: `User ${users}`,
    idSex: (await prisma.sex.findFirstOrThrow()).id,
    idLenguage: (await prisma.lenguage.findFirstOrThrow()).id,
    password: await bcrypt.hash(PASSWORD, 4),
    verify: true,
    ...changes
  }
})

/** Forgets how many requests this computer has made. */
export const resetLimits = async (): Promise<void> => {
  for (const limit of [accountLimit, signInLimit]) {
    for (const address of ['127.0.0.1', '::ffff:127.0.0.1', '::1']) void limit.resetKey(address)
  }
}

/**
 * @class Client
 * @description One browser.
 */
export class Client {
  /** Cookie of the session, as the browser would send it back. */
  public cookie: string = ''

  /** Access token. */
  public token: string = ''

  /**
   * Makes a request.
   *
   * @param {'get' | 'post' | 'put' | 'delete'} method - HTTP method.
   * @param {string} path - Path after the version.
   * @param {object} body - What to send.
   * @returns {Promise<answer>}
   */
  public async send (method: 'get' | 'post' | 'put' | 'delete', path: string, body?: object, headers: Record<string, string> = {}): Promise<answer> {
    const request = chai.request(app)[method](`/_api/v${path}`).set('Origin', 'http://localhost:4210').set(headers)
    if (this.cookie !== '') void request.set('Cookie', this.cookie)
    if (this.token !== '') void request.set('Authorization', `Bearer ${this.token}`)

    const response = await request.send(body)
    const cookie: string | undefined = response.headers['set-cookie']?.[0]
    if (cookie !== undefined) this.cookie = cookie.split(';')[0]

    return { status: response.status, message: response.body?.message, data: response.body?.data, cookie, headers: response.headers }
  }

  /**
   * Signs in and keeps the session.
   *
   * @param {string} email - Whose session to open.
   * @param {boolean} remember - Whether it outlives the browser.
   * @returns {Promise<answer>}
   */
  public async signIn (email: string, remember: boolean = false): Promise<answer> {
    const result: answer = await this.send('post', '/auth/signIn', { email, password: PASSWORD, remember })
    this.token = result.data?.accessToken ?? ''

    return result
  }
}

/**
 * A new user with their session open.
 *
 * @returns {Promise<{ client: Client, user: userPF }>}
 */
export const signedIn = async (): Promise<{ client: Client, user: userPF }> => {
  const user: userPF = await createUser()
  const client: Client = new Client()
  await client.signIn(user.email)

  return { client, user }
}
