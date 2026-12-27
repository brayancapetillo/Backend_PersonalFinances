export interface Iconenv {
  PORT: number
  /** Address of this computer it listens on. Empty for all of them. */
  HOST: string
  /** Folder of the compiled frontend. Empty when somebody else serves it. */
  WEB_ROOT: string
  BCRYPT_SALT_ROUNDS: number
  ACCESS_TOKEN_SECRET: string
  REFRESH_TOKEN_SECRET: string
  /** Encrypts what the two-step verification stores. */
  TWO_FACTOR_KEY: string
  /** Address of the frontend: the only one that can call the API from a browser, and the one of the links of the emails. */
  APP_URL: string
  /** Empty while there is no mail server. */
  SMTP_HOST: string
  SMTP_PORT: number
  SMTP_USER: string
  SMTP_PASSWORD: string
  /** Who the emails come from. */
  MAIL_FROM: string
  /** Empty while the notices are not set up */
  VAPID_PUBLIC_KEY: string
  VAPID_PRIVATE_KEY: string
}
