/**
 * Provision Auth users + branch memberships for demo staff.
 *
 * PowerShell:
 *   $env:DEMO_USER_PASSWORD='your-password'; npm run provision:staff
 *
 * Requires .env.local: VITE_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
 */
import { readFileSync, existsSync } from 'fs'
import { dirname, join } from 'path'
import { fileURLToPath } from 'url'
import { spawnSync } from 'child_process'

import { createClient } from '@supabase/supabase-js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

function loadEnvLocal() {
  const path = join(root, '.env.local')
  if (!existsSync(path)) return {}
  const out = {}
  for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const t = line.trim()
    if (!t || t.startsWith('#')) continue
    const i = t.indexOf('=')
    if (i === -1) continue
    out[t.slice(0, i).trim()] = t.slice(i + 1).trim().replace(/^["']|["']$/g, '')
  }
  return out
}

const env = { ...loadEnvLocal(), ...process.env }
const url = env.VITE_SUPABASE_URL
const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY
const password = env.DEMO_USER_PASSWORD

const USERS = [
  { email: 'admin@graneperanza.com', display_name: 'Gran Esperanza Admin' },
  { email: 'salon@granesperanza.com', display_name: 'Salon Staff' },
  { email: 'hotel@granesperanza.com', display_name: 'Hotel Staff' },
  { email: 'events@granesperanza.com', display_name: 'Events Staff' },
]

if (!url || !serviceKey) {
  console.error('Missing VITE_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local')
  process.exit(1)
}
if (!password) {
  console.error('Set DEMO_USER_PASSWORD (do not commit it).')
  process.exit(1)
}

const admin = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
})

async function ensureUser(email, displayName) {
  const { data: listed } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 })
  const existing = listed?.users?.find((u) => u.email?.toLowerCase() === email.toLowerCase())

  if (existing) {
    const { error } = await admin.auth.admin.updateUserById(existing.id, {
      password,
      email_confirm: true,
      user_metadata: { display_name: displayName },
    })
    if (error) throw new Error(`update ${email}: ${error.message}`)
    return
  }

  const { error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { display_name: displayName },
  })
  if (error) throw new Error(`create ${email}: ${error.message}`)
}

for (const u of USERS) {
  await ensureUser(u.email, u.display_name)
  console.log(`Auth OK ${u.email}`)
}

const sqlFile = join(root, 'scripts/sql/provision-memberships-by-email.sql')
const result = spawnSync(
  'npx',
  ['supabase', 'db', 'query', '--linked', '--yes', '--file', sqlFile],
  { cwd: root, encoding: 'utf8' },
)

if (result.status !== 0) {
  console.error(result.stdout || result.stderr)
  process.exit(1)
}

const verify = spawnSync(
  'npx',
  [
    'supabase',
    'db',
    'query',
    '--linked',
    '--read-only',
    "select count(*)::int as memberships from public.memberships",
  ],
  { cwd: root, encoding: 'utf8' },
)
console.log(verify.stdout || '')

console.log('Memberships applied. Users must sign out/in to refresh workspace.')