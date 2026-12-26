// -Support's import
import { Client, createUser } from 'test/support/client'

/** A session for the endpoint tests. */
export interface tokenIT {
  token: string
  idUser: number
}

/**
 * Registers a user and opens their session.
 *
 * @returns {Promise<tokenIT>}
 */
export const generateTokenIT = async (): Promise<tokenIT> => {
  const user = await createUser()
  const client: Client = new Client()
  await client.signIn(user.email)

  return { token: client.token, idUser: user.id }
}
