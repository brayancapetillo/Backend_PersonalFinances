import { UserPF, userPFOptionalData } from '@domain/entities/userPF.entity'

export type userSummaryDTO = Omit<UserPF, 'password' | userPFOptionalData>
