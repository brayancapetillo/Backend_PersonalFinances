/**
 * Publishes what is in both projects: compiles them in a new folder, brings the
 * database up to date and tells the service to use it. If something fails, the
 * version in use stays as it was.
 *
 * `FRONTEND_DIR` changes where the frontend is, and `SERVICE_HOME` where the
 * versions are kept.
 */
import { spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { compiledArguments, compiledEnvironment, defaultHome, ENV_FILE, LOCAL_HOST, pathsOf, readCurrent, readEnvironment, VERSION_FILE } from './paths.mjs'

const scripts = dirname(fileURLToPath(import.meta.url))
const root = resolve(scripts, '..', '..')
const frontend = resolve(root, process.env.FRONTEND_DIR ?? '../../frontendApps/frontend-PersonalFinances')
const paths = pathsOf(defaultHome())

const REQUIRED = ['PORT', 'DATABASE_URL', 'BCRYPT_SALT_ROUNDS', 'ACCESS_TOKEN_SECRET', 'REFRESH_TOKEN_SECRET', 'TWO_FACTOR_KEY', 'APP_URL']
/** The one in use and the previous one. */
const KEPT_RELEASES = 2
const START_SECONDS = 40

const step = (text) => console.log(`\n› ${text}`)

const fail = (text) => {
  console.error(`\n✖ ${text}`)
  process.exit(1)
}

/** Runs a file with this same Node, so it does not depend on the terminal. */
const run = (args, options, error) => {
  const { status } = spawnSync(process.execPath, args, { stdio: 'inherit', ...options })

  if (status !== 0) throw new Error(error)
}

/** Fills the catalogs of a new database. */
const seedIfEmpty = async (release, environment) => {
  // The one of the project: Windows would not let the new version be deleted after using its own
  const { PrismaClient } = createRequire(join(root, 'package.json'))('@prisma/client')
  const prisma = new PrismaClient({ datasources: { db: { url: environment.DATABASE_URL } }, log: [] })
  const languages = await prisma.lenguage.count().finally(async () => await prisma.$disconnect())

  if (languages > 0) return

  step('Llenando los catálogos: la base de datos es nueva')
  run(compiledArguments(release, join('prisma', 'seeds', 'seeds.js')), { cwd: release, env: compiledEnvironment(environment, release) }, 'No se pudieron llenar los catálogos.')
}

/** Whether the service already answers with this version. */
const isLive = async (port, id) => {
  try {
    const response = await fetch(`http://${LOCAL_HOST}:${port}/${VERSION_FILE}`)

    return response.ok && (await response.json()).id === id
  } catch {
    return false
  }
}

const waitUntilLive = async (port, id) => {
  for (let second = 0; second < START_SECONDS; second++) {
    if (await isLive(port, id)) return true
    await sleep(1_000)
  }

  return false
}

if (!existsSync(join(root, ENV_FILE))) fail(`Falta ${ENV_FILE} en el backend. Copia .env.example con ese nombre y llénalo.`)
if (!existsSync(join(frontend, 'angular.json'))) fail(`No encontré el frontend en ${frontend}. Indica dónde está con FRONTEND_DIR.`)

const environment = readEnvironment(root)
const missing = REQUIRED.filter((name) => (environment[name] ?? '').trim() === '')
if (missing.length > 0) fail(`Faltan valores en ${ENV_FILE}: ${missing.join(', ')}`)
if ((environment.SMTP_HOST ?? '') === '') console.warn(`\n! SMTP_HOST está vacío en ${ENV_FILE}: no se enviará ningún correo.`)

const id = new Date().toLocaleString('sv-SE').replace(/\D/g, '').replace(/^(\d{8})/, '$1-')
const release = join(paths.releases, id)

try {
  mkdirSync(release, { recursive: true })

  step('Compilando el backend')
  run([join(root, 'node_modules', 'typescript', 'bin', 'tsc'), '-p', 'tsconfig.build.json', '--outDir', release], { cwd: root }, 'El backend no compila.')

  step('Compilando el frontend')
  const build = join(release, 'build')
  run([join(frontend, 'node_modules', '@angular', 'cli', 'bin', 'ng.js'), 'build', '--output-path', build], { cwd: frontend }, 'El frontend no compila.')
  renameSync(join(build, 'browser'), join(release, 'web'))
  rmSync(build, { recursive: true, force: true })
  writeFileSync(join(release, 'web', VERSION_FILE), JSON.stringify({ id }))

  step('Copiando las dependencias')
  for (const name of ['package.json', 'tsconfig.json', 'node_modules']) cpSync(join(root, name), join(release, name), { recursive: true, verbatimSymlinks: true })

  step('Actualizando la base de datos')
  run([join(root, 'node_modules', 'prisma', 'build', 'index.js'), 'migrate', 'deploy'], { cwd: root, env: environment }, 'No se pudo actualizar la base de datos.')
  await seedIfEmpty(release, environment)
} catch (error) {
  rmSync(release, { recursive: true, force: true })
  fail(`${error.message} No se publicó nada.`)
}

cpSync(scripts, paths.scripts, { recursive: true })

const isInstalled = readCurrent(paths.home) !== null
const draft = `${paths.current}.tmp`
writeFileSync(draft, JSON.stringify({ id, release, root }, null, 2))
renameSync(draft, paths.current)

step('Esperando a que el servicio la use')
const isRunning = await waitUntilLive(environment.PORT, id)

if (isRunning) {
  for (const old of readdirSync(paths.releases).sort().slice(0, -KEPT_RELEASES)) rmSync(join(paths.releases, old), { recursive: true, force: true, maxRetries: 5 })
  console.log(`\n✔ Versión ${id} publicada: http://localhost:${environment.PORT}`)
} else if (isInstalled) {
  fail(`La versión ${id} no respondió. Revisa si el servicio está instalado y los registros en ${paths.logs}`)
} else {
  console.log(`\n✔ Versión ${id} lista. Falta instalar el servicio: npm run service:install`)
}
