/**
 * @file app.ts
 * @description Main Express application setup. This file configures middleware,
 * settings, and routes for the application.
 * @module App
 */
// -Library and tool imports
import express, { Express } from 'express'
import passport from 'passport'
import morgan from 'morgan'
import cors from 'cors'
import cookieParser from 'cookie-parser'

import { conenv } from '@shared/config/config'
import { router } from '@presentation/routes'
import { jwtStrategy } from '@shared/config/passport'

const app: Express = express()

// ?=== Settings ===?//
app.set('PORT', conenv.PORT)

// +=== Middlewares ===+//
app.use(morgan('dev'))
// Only the pages of the application can read the answers and send the cookie of the session
app.use(cors({ origin: new URL(conenv.APP_URL).origin, credentials: true }))
app.use(express.urlencoded({ extended: false }))
// A receipt or a bank statement take more than the 100 kB of the rest
app.use('/_api/v/transaction', express.json({ limit: '1mb' }))
app.use(express.json())
app.use(cookieParser())
app.use(passport.initialize())

// +=== Passport ===+//
passport.use(jwtStrategy)

app.use(router)

// Export the configured Express application
export default app
