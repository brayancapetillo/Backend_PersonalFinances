/**
 * Where the service keeps its things, away from the code: publishing does not
 * touch what is being edited, and editing does not touch what is running.
 *
 * <home>/current.json      version in use
 * <home>/releases/<id>/    each published version, complete
 * <home>/service/          copy of these scripts, the ones Windows starts
 * <home>/logs/             one file per day
 */
import { existsSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { parseEnv } from 'node:util'

/** Name of the folder, and of the task in Windows. */
export const SERVICE_NAME = 'PersonalFinances'

/** Name of the file of variables, in the folder of the backend. */
export const ENV_FILE = '.env.production.local'

/** Address the service listens on: only this computer. Whoever adds HTTPS runs here too. */
export const LOCAL_HOST = '127.0.0.1'

/** File of each version with its identifier, which the service also answers. */
export const VERSION_FILE = 'version.json'

export const defaultHome = () => process.env.SERVICE_HOME ?? join(process.env.LOCALAPPDATA ?? join(homedir(), '.local', 'share'), SERVICE_NAME)

export const pathsOf = (home) => ({
  home,
  current: join(home, 'current.json'),
  releases: join(home, 'releases'),
  scripts: join(home, 'service'),
  logs: join(home, 'logs')
})

/** The version in use, or `null` while nothing has been published. */
export const readCurrent = (home) => {
  const { current } = pathsOf(home)

  return existsSync(current) ? JSON.parse(readFileSync(current, 'utf8')) : null
}

/** Variables of production. They win over any other, so the `.env` of development never slips in. */
export const readEnvironment = (root) => ({
  ...process.env,
  ...parseEnv(readFileSync(join(root, ENV_FILE), 'utf8')),
  NODE_ENV: 'production'
})

/** Arguments of Node to run a compiled file of a version, with the aliases of TypeScript. */
export const compiledArguments = (release, file) => ['-r', join(release, 'node_modules', 'tsconfig-paths', 'register.js'), join(release, file)]

/** What that file needs to find the aliases of its own version. */
export const compiledEnvironment = (environment, release) => ({ ...environment, TS_NODE_PROJECT: join(release, 'tsconfig.json') })
