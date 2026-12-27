/**
 * @file webApp.ts
 * @description Serves the compiled frontend from the same address as the API,
 * so a single process is enough and the browser never leaves the site.
 *
 * @module Middleware/Web
 */

// -Library and tool imports
import express, { NextFunction, Request, Response, Router } from 'express'

// -Node.js imports
import { basename, extname } from 'path'

/** Where the endpoints are: an unknown one is an error, not a screen. */
const API_PREFIX: string = '/_api/'

/** Page that opens the application. */
const INDEX: string = 'index.html'

/** The names the build gives change with the content, as in `main-ABCD1234.js`. */
const HASHED_NAME: RegExp = /-[A-Z0-9]{8}\.\w+$/

const IMMUTABLE: string = 'public, max-age=31536000, immutable'
const REVALIDATE: string = 'no-cache'

/**
 * Creates the middleware that serves the frontend.
 *
 * Any address that is not a file opens the application, which decides what
 * screen it is. A missing file does answer 404: with a page in its place, an
 * open tab would try to run HTML after an update.
 *
 * @param {string} root - Folder of the compiled frontend.
 * @returns {Router}
 */
export const webApp = (root: string): Router => {
  const web: Router = Router()

  web.use((_req: Request, res: Response, next: NextFunction): void => {
    res.set({
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'same-origin'
    })
    next()
  })

  web.use(express.static(root, {
    index: INDEX,
    setHeaders: (res: Response, path: string): void => {
      res.set('Cache-Control', HASHED_NAME.test(basename(path)) ? IMMUTABLE : REVALIDATE)
    }
  }))

  web.get('*', (req: Request, res: Response, next: NextFunction): void => {
    if (req.path.startsWith(API_PREFIX) || extname(req.path) !== '') return next()

    res.set('Cache-Control', REVALIDATE).sendFile(INDEX, { root })
  })

  return web
}
