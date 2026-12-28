import { Injectable, type OnModuleDestroy } from '@nestjs/common'
import { spawn, type ChildProcessByStdio } from 'node:child_process'
import { existsSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { createInterface } from 'node:readline'
import type { Readable, Writable } from 'node:stream'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../', import.meta.url))
const backend = basename(root) === 'dist' ? dirname(resolve(root)) : root
const python = join(backend, '.venv', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python')
const worker = join(backend, 'voice', 'worker.py')
type Process = ChildProcessByStdio<Writable, Readable, null>

@Injectable()
export class VieNeu implements OnModuleDestroy {
  private child?: Process
  private queue = Promise.resolve()
  private receive?: (line: string) => void
  private closed = false

  installed() {
    return existsSync(python) && existsSync(worker) && existsSync(join(backend, '.voice-models', 'ready'))
  }

  // Only one request at a time uses the model. Keep weights loaded between lines.
  speak(text: string, voice: string) {
    const job = this.queue.then(() => this.generate(text, voice))
    this.queue = job.then(() => {}, () => {})
    return job
  }

  private start() {
    const child = spawn(python, ['-X', 'utf8', '-u', worker], {
      cwd: backend, windowsHide: true, stdio: ['pipe', 'pipe', 'inherit'],
    })
    this.child = child
    const fail = () => {
      if (this.child !== child) return
      this.child = undefined
      this.receive?.('error')
      child.kill()
    }
    child.once('error', fail)
    child.once('close', fail)
    child.stdin.on('error', fail)
    child.stdout.on('error', fail)
    createInterface({ input: child.stdout }).on('line', (line) => {
      if (this.child === child) this.receive?.(line)
    })
    return child
  }

  private generate(text: string, voice: string) {
    if (this.closed) throw new Error('VieNeu stopped')
    const child = this.child ?? this.start()
    return new Promise<Buffer>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.child = undefined
        child.kill()
        this.receive?.('error')
      }, 90000)
      this.receive = (line) => {
        this.receive = undefined
        clearTimeout(timer)
        const audio = Buffer.from(line, 'base64')
        if (audio.length > 44 && audio.toString('ascii', 0, 4) === 'RIFF' && audio.toString('ascii', 8, 12) === 'WAVE') {
          resolve(audio)
        } else {
          reject(new Error('Invalid VieNeu response'))
        }
      }
      child.stdin.write(JSON.stringify({ text, voice }) + '\n')
    })
  }

  onModuleDestroy() {
    this.closed = true
    this.child?.kill()
    this.receive?.('error')
  }
}
