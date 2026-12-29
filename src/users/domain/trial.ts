import { ConflictException, NotFoundException } from '@nestjs/common'
import type { Parent } from './records.js'

export function updateTrial(parents: Parent[], id: string, action: 'confirm' | 'complete', date: unknown) {
  const family = parents.find(p => p.id === id)
  if (!family) throw new NotFoundException()
  const trial = family.trial
  if (!trial || trial.date !== date || trial.status !== (action === 'confirm' ? 'pending' : 'confirmed')) {
    throw new ConflictException('Phiên đã thay đổi. Hãy tải lại danh sách.')
  }
  trial.status = action === 'confirm' ? 'confirmed' : 'done'
}
