import { userSummaryDTO } from '@application/dtos/userPF/userSummary'
import { UserPF, userPFOptionalData, userPFSecurityData } from '@domain/entities/userPF.entity'

export type signUpDTO = Omit<UserPF, 'id' | 'verify' | 'createdAt' | 'updatedAt' | userPFOptionalData | userPFSecurityData>

/** What signing up answers. */
export interface signUpResultDTO extends userSummaryDTO {
  /** Whether the email with the link went out; the user can ask for another one. */
  emailSent: boolean
}
