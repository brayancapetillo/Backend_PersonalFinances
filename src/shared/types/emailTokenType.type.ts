import { EMAIL_TOKEN_MINUTES } from '@shared/constants/auth/security'

/** What a link sent by email is for. */
export type emailTokenType = keyof typeof EMAIL_TOKEN_MINUTES
