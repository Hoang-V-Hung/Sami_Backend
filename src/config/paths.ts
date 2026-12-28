import { basename, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../', import.meta.url))
export const backend = basename(root) === 'dist' ? dirname(resolve(root)) : root
