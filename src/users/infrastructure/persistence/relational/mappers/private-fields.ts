import { createCipheriv, createDecipheriv, createHmac, randomBytes } from 'node:crypto'

export class PrivateFields {
  constructor(private readonly key: Buffer) {}

  loginKey(identity: string) {
    return createHmac('sha256', this.key).update('reader-login:' + identity).digest('hex')
  }

  seal(id: string, value: unknown) {
    const iv = randomBytes(12)
    const cipher = createCipheriv('aes-256-gcm', this.key, iv)
    cipher.setAAD(Buffer.from(id))
    const body = Buffer.concat([cipher.update(JSON.stringify(value)), cipher.final()])
    return Buffer.concat([iv, cipher.getAuthTag(), body])
  }

  open<T>(id: string, value: Buffer): T {
    const decipher = createDecipheriv('aes-256-gcm', this.key, value.subarray(0, 12))
    decipher.setAAD(Buffer.from(id))
    decipher.setAuthTag(value.subarray(12, 28))
    return JSON.parse(Buffer.concat([decipher.update(value.subarray(28)), decipher.final()]).toString())
  }
}
