/**
 * Keeps the application running: starts the published version, starts it again
 * if it stops, and changes to the new one when something is published or the
 * variables change. Windows starts this file with the computer.
 */
import { spawn } from 'node:child_process'
import { appendFileSync, mkdirSync, readdirSync, rmSync, watchFile } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { compiledArguments, compiledEnvironment, ENV_FILE, LOCAL_HOST, pathsOf, readCurrent, readEnvironment } from './paths.mjs'

/** This file runs from `<home>/service`. */
const home = dirname(dirname(fileURLToPath(import.meta.url)))
const { current: currentFile, logs } = pathsOf(home)

const FIRST_WAIT = 2_000
const LONGEST_WAIT = 60_000
/** Running this long means it had started well, so the wait goes back to the first one. */
const STABLE_TIME = 60_000
const WATCH_INTERVAL = 2_000
const LOG_DAYS = 14

/** Colors of the console, which only get in the way in a file. */
const COLORS = /\u001b\[[\d;]*m/g

let child = null
let timer = null
let wait = FIRST_WAIT
let watchedEnvironment = null

/** Today in the time of the computer, as in 2026-12-27. */
const today = () => new Date().toLocaleDateString('sv-SE')

const log = (text) => {
  const file = `${today()}.log`

  try {
    mkdirSync(logs, { recursive: true })
    appendFileSync(join(logs, file), text.replace(COLORS, ''))
  } catch {
    // A full disk or a locked file must not stop the application
  }
}

const note = (text) => log(`[service ${new Date().toLocaleTimeString('sv-SE')}] ${text}\n`)

const removeOldLogs = () => {
  const old = readdirSync(logs).filter((file) => file.endsWith('.log')).sort().slice(0, -LOG_DAYS)

  for (const file of old) rmSync(join(logs, file), { force: true })
}

const scheduleStart = (delay) => {
  clearTimeout(timer)
  timer = setTimeout(start, delay)
}

const retry = () => {
  note(`Starting again in ${wait / 1000} s`)
  scheduleStart(wait)
  wait = Math.min(wait * 2, LONGEST_WAIT)
}

/** Stops what is running; when it ends, the new one starts. */
const restart = (reason) => {
  note(reason)
  wait = FIRST_WAIT

  if (child === null) scheduleStart(0)
  else {
    child.isReplaced = true
    child.kill()
  }
}

const watchEnvironment = (root) => {
  if (watchedEnvironment === root) return

  watchedEnvironment = root
  watchFile(join(root, ENV_FILE), { interval: WATCH_INTERVAL }, () => restart(`${ENV_FILE} changed`))
}

function start () {
  try {
    const current = readCurrent(home)
    if (current === null) throw new Error('Nothing has been published yet')

    watchEnvironment(current.root)
    const environment = { HOST: LOCAL_HOST, ...readEnvironment(current.root), WEB_ROOT: join(current.release, 'web') }
    const startedAt = Date.now()
    const server = spawn(process.execPath, compiledArguments(current.release, join('src', 'main', 'index.js')), {
      cwd: current.release,
      env: compiledEnvironment(environment, current.release),
      // The channel tells the server when this process is gone, so it never stays alone
      stdio: ['ignore', 'pipe', 'pipe', 'ipc'],
      windowsHide: true
    })

    child = server
    note(`Version ${current.id} started (process ${server.pid})`)
    removeOldLogs()
    server.stdout.setEncoding('utf8').on('data', log)
    server.stderr.setEncoding('utf8').on('data', log)
    server.on('error', (error) => note(error.message))
    server.on('close', (code) => {
      child = null
      if (server.isReplaced) return scheduleStart(0)

      note(`It stopped with code ${code}`)
      if (Date.now() - startedAt > STABLE_TIME) wait = FIRST_WAIT
      retry()
    })
  } catch (error) {
    note(error.message)
    retry()
  }
}

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    child?.kill()
    process.exit()
  })
}

watchFile(currentFile, { interval: WATCH_INTERVAL }, () => restart('There is a new version'))
start()
