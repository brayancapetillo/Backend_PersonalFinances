/** Body of the requests that only name an account. */
export interface emailDTO {
  email: string
}

/** Body of the request that confirms an email. */
export interface verifyEmailDTO {
  token: string
}

/** Body of the request that sets a new password from a link. */
export interface resetPasswordDTO {
  token: string
  password: string
}
