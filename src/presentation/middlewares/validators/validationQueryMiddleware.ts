/**
 * @file validationQueryMiddleware.ts
 * @description Validates the query string of a request against a zod schema.
 * @module Middleware/Validators
 */

// -Utility's import
import { errorResponseHttp } from '@shared/utils/errorResponseHttp'

// -Express import
import { NextFunction, Request, RequestHandler, Response } from 'express'

// -Zod schema import
import { ZodSchema } from 'zod'

export const validateQuerySchema = (schema: ZodSchema): RequestHandler => {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      // Validate the request query using the provided schema
      schema.parse(req.query)
      next()
    } catch (error: any) {
      // Handle validation errors and send a response
      void errorResponseHttp(res, error)
    }
  }
}
