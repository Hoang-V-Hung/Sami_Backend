import { isDeepStrictEqual } from 'node:util'
import { In, type EntityManager } from 'typeorm'
import type { Ticket } from '../../../../domain/ticket.js'
import type { PrivateFields } from '../../../../../users/infrastructure/persistence/relational/mappers/private-fields.js'
import { FamilyTicketEntity } from '../entities/family-ticket.entity.js'

export class FamilyTicketRepository {
  static async owner(tx: EntityManager, id: string) {
    const row = await tx.findOne(FamilyTicketEntity, { select: { owner: true }, where: { id } })
    return row?.owner
  }

  static async list(tx: EntityManager, fields: PrivateFields, owners?: string[]) {
    const rows = await tx.find(FamilyTicketEntity, {
      where: owners ? { owner: In(owners) } : {}, order: { createdAt: 'DESC' },
    })
    return rows.map(row => fields.open<Ticket>('ticket:' + row.id, row.body))
  }

  static async save(tx: EntityManager, fields: PrivateFields, prev: Ticket[], next: Ticket[]) {
    const tickets = new Map(prev.map(t => [t.id, t]))
    for (const ticket of next) {
      if (isDeepStrictEqual(tickets.get(ticket.id), ticket)) continue
      await tx.upsert(FamilyTicketEntity, {
        id: ticket.id, owner: ticket.owner, body: fields.seal('ticket:' + ticket.id, ticket),
        createdAt: new Date(ticket.at),
      }, ['id'])
    }
  }
}
