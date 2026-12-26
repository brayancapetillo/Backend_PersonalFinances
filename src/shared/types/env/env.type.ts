export interface Iconenv {
  PORT: number
  BCRYPT_SALT_ROUNDS: number
  ACCESS_TOKEN_SECRET: string
  REFRESH_TOKEN_SECRET: string
  /** Address of the frontend, for the links of the emails. */
  APP_URL: string
  /** Empty while there is no mail server. */
  SMTP_HOST: string
  SMTP_PORT: number
  SMTP_USER: string
  SMTP_PASSWORD: string
  /** Who the emails come from. */
  MAIL_FROM: string
}
