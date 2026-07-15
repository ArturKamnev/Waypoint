import { execFileSync } from "node:child_process"

const pnpmCli = process.env.npm_execpath

if (!pnpmCli) {
  throw new Error("Run this script through `pnpm test:auth`.")
}

function runPnpm(args, options) {
  return execFileSync(process.execPath, [pnpmCli, ...args], options)
}

const statusOutput = runPnpm(["exec", "supabase", "status", "-o", "env"], {
  encoding: "utf8",
  stdio: ["ignore", "pipe", "inherit"],
})

const localEnvironment = Object.fromEntries(
  statusOutput
    .split(/\r?\n/)
    .map((line) => line.match(/^([A-Z0-9_]+)=(.*)$/))
    .filter((match) => match !== null)
    .map((match) => {
      const value = match[2].trim()
      return [match[1], value.startsWith('"') ? JSON.parse(value) : value]
    }),
)

const apiUrl = localEnvironment.API_URL
const anonKey = localEnvironment.ANON_KEY
const serviceRoleKey = localEnvironment.SERVICE_ROLE_KEY

if (!apiUrl || !anonKey || !serviceRoleKey) {
  throw new Error("Local Supabase is not running. Run `pnpm supabase:start` first.")
}

const environment = {
  ...process.env,
  NEXT_PUBLIC_SUPABASE_URL: apiUrl,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: anonKey,
  SUPABASE_SERVICE_ROLE_KEY: serviceRoleKey,
  APP_URL: "http://127.0.0.1:3000",
  AUTH_E2E: "1",
}

runPnpm(["build"], { env: environment, stdio: "inherit" })
runPnpm(["--filter", "@learn2future/web", "test:e2e", "--grep", "critical password auth"], {
  env: environment,
  stdio: "inherit",
})
