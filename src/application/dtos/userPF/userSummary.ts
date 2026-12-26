import { UserPF, userPFOptionalData, userPFSecurityData } from '@domain/entities/userPF.entity'

export type userSummaryDTO = Omit<UserPF, 'password' | userPFOptionalData | userPFSecurityData>
