/** Valide toutes les aventures : `npm run validate`. Code de sortie 1 en cas d'erreur. */
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { validate } from '../src/validator/validate.ts'

const dir = join(import.meta.dirname, '..', 'src', 'content', 'adventures')
let failed = false
for (const f of readdirSync(dir).filter((x) => x.endsWith('.json'))) {
  const r = validate(JSON.parse(readFileSync(join(dir, f), 'utf8')))
  console.log(`${r.ok ? '✔' : '✘'} ${f}`)
  for (const i of r.issues) console.log(`   ${i.severity === 'error' ? 'ERREUR ' : 'alerte '} [${i.code}]${i.scene ? ` (${i.scene})` : ''} ${i.message}`)
  if (!r.ok) failed = true
}
process.exit(failed ? 1 : 0)
