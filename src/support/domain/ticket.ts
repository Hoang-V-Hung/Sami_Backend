import { NotFoundException } from '@nestjs/common'

export interface Ticket {
  id: string
  owner: string
  reason: string
  at: string
  resolved: boolean
}

export function resolveTicket(tickets: Ticket[], id: string) {
  const ticket = tickets.find(t => t.id === id)
  if (!ticket) throw new NotFoundException()
  ticket.resolved = true
}
