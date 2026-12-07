import { randomBytes } from 'node:crypto'
import { mkdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

let tmpCounter = 0
const RETRYABLE_RENAME_CODES = new Set(['EPERM', 'EACCES', 'EBUSY'])

function sleepSync(ms: number): void {
  const arr = new Int32Array(new SharedArrayBuffer(4))
  Atomics.wait(arr, 0, 0, ms)
}

/**
 * Atomically write UTF-8 text to disk using a globally unique temp path,
 * bounded Windows EPERM/EACCES/EBUSY retries on renameSync, and cleanup on failure.
 */
export function writeFileAtomic(path: string, content: string): void {
  mkdirSync(dirname(path), { recursive: true })
  tmpCounter += 1
  const suffix = `${process.pid}.${Date.now()}.${tmpCounter}.${randomBytes(4).toString('hex')}`
  const tmp = `${path}.${suffix}.tmp`
  writeFileSync(tmp, content, 'utf8')
  try {
    let lastError: unknown
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        renameSync(tmp, path)
        return
      } catch (err) {
        lastError = err
        const code = (err as { code?: string } | null)?.code
        if (code && RETRYABLE_RENAME_CODES.has(code) && attempt < 4) {
          sleepSync(10 * (attempt + 1))
          continue
        }
        throw err
      }
    }
    throw lastError
  } catch (err) {
    try {
      rmSync(tmp, { force: true })
    } catch {
      // ignore cleanup failure
    }
    throw err
  }
}

export function writeJsonAtomic(path: string, value: unknown): void {
  writeFileAtomic(path, JSON.stringify(value, null, 2))
}
