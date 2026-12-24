// Fail when the generated backend reference shows a path from the machine that
// built it: the repository's absolute path, or the home folder of whoever runs
// this. Compodoc writes a source file's path relative to the folder it is
// started in, and the absolute one for a file outside that folder. An empty
// reference folder fails too: Compodoc wrote nothing.
//
//   node scripts/check-reference-paths.mjs [folder]
//
// The folder defaults to static/reference/backend under the folder this is run
// in. `npm run ref:backend` ends with it.
import { existsSync, readFileSync, readdirSync, realpathSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const NAMED = 5
const script = fileURLToPath(import.meta.url)

const PATH_GOES_BEFORE = /[\p{L}\p{N}._~/-]$/u
// A full stop with none of these after it ends a sentence, not a name.
const NAME_GOES_ON = /^(?:[\p{L}\p{N}_~-]|\.[\p{L}\p{N}._~/-])/u
// The search index is JSON: a line break before a path is written as `\n` there,
// and that `n` is no part of the path.
const ESCAPED_BREAK = /\\[nrt]$/
// file:///srv/site: the first two slashes are the address's, the third is the path's.
const SCHEME = /:\/\/$/

/**
 * Whether `text` shows `path`, or something under it, as an absolute path. For
 * a checkout at /app, `src/app.module.ts` and `src/app/x.ts` don't count.
 */
export function showsPath(text, path) {
  for (let at = text.indexOf(path); at !== -1; at = text.indexOf(path, at + 1)) {
    const before = text.slice(Math.max(0, at - 3), at)
    const after = text.slice(at + path.length, at + path.length + 3)
    const starts = !PATH_GOES_BEFORE.test(before) || ESCAPED_BREAK.test(before) || SCHEME.test(before)
    if (starts && !NAME_GOES_ON.test(after)) return true
  }
  return false
}

/** The nearest ancestor of the site that holds a corpus/, as in sync-corpus.mjs. */
function findRepoRoot(from) {
  for (let dir = from; ; dir = dirname(dir)) {
    if (existsSync(resolve(dir, 'corpus'))) return dir
    if (dirname(dir) === dir) return undefined
  }
}

function main(target = 'static/reference/backend') {
  const folder = resolve(target)
  if (!existsSync(folder)) {
    console.log(`check-reference-paths: no ${target}, nothing to check`)
    return 0
  }
  const files = readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name))
    .sort()
  if (files.length === 0) {
    console.error(`check-reference-paths: ${target} holds no file. Did Compodoc run?`)
    return 1
  }
  const repoRoot = findRepoRoot(dirname(script))
  if (!repoRoot) {
    console.error('check-reference-paths: no corpus/ above this script, so the repository root is unknown')
    return 1
  }
  const paths = []
  for (const [name, path] of [['repository root', repoRoot], ['home folder', homedir()]]) {
    const trimmed = path.replace(/\/+$/, '')
    if (trimmed) paths.push(trimmed)
    else console.log(`check-reference-paths: the ${name} is "${path}", not looked for`)
  }

  const shown = files.filter((file) => {
    const text = readFileSync(file, 'utf8')
    return paths.some((path) => showsPath(text, path))
  })
  if (shown.length === 0) {
    console.log(`check-reference-paths: ${files.length} file(s), no path from this machine`)
    return 0
  }

  console.error(`check-reference-paths: ${shown.length} file(s) in ${target} show a path from this machine`)
  for (const file of shown.slice(0, NAMED)) console.error(`  ${relative(folder, file)}`)
  if (shown.length > NAMED) console.error(`  and ${shown.length - NAMED} more`)
  console.error("Start Compodoc in the backend's folder (cd ../backend && compodoc -p tsconfig.json …).")
  return 1
}

if (process.argv[1] && realpathSync(process.argv[1]) === script) process.exit(main(process.argv[2]))
