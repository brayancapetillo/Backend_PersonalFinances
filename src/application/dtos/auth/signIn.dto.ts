import { userPF } from '@prisma/client'

export type signInDTO = Pick<userPF, 'email' | 'password'> & {
  /** Whether the session outlives the browser */
  remember?: boolean
}

export type signInSummary = Pick<userPF, 'id' | 'name'>
