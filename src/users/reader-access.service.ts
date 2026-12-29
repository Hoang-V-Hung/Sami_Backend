import { ForbiddenException, Injectable, UnauthorizedException, Inject } from '@nestjs/common'
import type { EntityManager } from 'typeorm'
import type { Child, Parent } from './domain/records.js'
import { sessionHash } from './domain/credentials.js'
import { PrivateFields } from './infrastructure/persistence/relational/mappers/private-fields.js'

@Injectable()
export class ReaderAccess {
  constructor(@Inject(PrivateFields) private readonly fields: PrivateFields) {}

  async current(tx: EntityManager, header?: string, parentOnly = false) {
    if (!header || !tx.connection.isInitialized) throw new UnauthorizedException()
    if (/^Bearer demo\./i.test(header)) throw new ForbiddenException('Cần tài khoản riêng để dùng chức năng này.')
    const [row] = await tx.query(`SELECT a.id,a.profile,p.id AS parent FROM reader_sessions s
      JOIN reader_accounts a ON s.owner_id=a.id
      JOIN reader_accounts p ON p.id=coalesce(a.parent_id,a.id)
      WHERE s.token_hash=$1 AND s.expires_at>now() AND NOT a.disabled AND NOT p.disabled
      AND a.deletion_requested_at IS NULL AND p.deletion_requested_at IS NULL`, [sessionHash(header)])
    if (!row) throw new UnauthorizedException()
    const user = this.fields.open<Parent | Child>(row.id, row.profile)
    if (user.role === 'child' && (!user.consent || parentOnly)) throw new ForbiddenException()
    return { user, parent: row.parent as string }
  }

  async lockParent(tx: EntityManager, header: string) {
    const { parent } = await this.current(tx, header, true)
    await tx.query('SELECT id FROM reader_accounts WHERE id=$1 FOR UPDATE', [parent])
    return (await this.current(tx, header, true)).parent
  }

  async linked(tx: EntityManager, parent: string, id: string) {
    const [row] = await tx.query(`SELECT profile FROM reader_accounts WHERE parent_id=$1 AND id=$2
      AND NOT disabled AND deletion_requested_at IS NULL`, [parent,id])
    if (!row) throw new ForbiddenException()
    const child = this.fields.open<Child>(id, row.profile)
    if (!child.consent) throw new ForbiddenException()
    return child
  }
}
