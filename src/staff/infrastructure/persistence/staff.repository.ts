import { isTopic } from '../../../../shared/topics.js'
import { Inject, Injectable } from '@nestjs/common'
import { JsonStore } from '../../../database/json-store.service.js'
import { seedStaff } from '../../../database/seeds/document/staff.seed.js'
import { valid as validDocument } from '../../../../shared/schema.js'
import type { Project, Report } from '../../../../shared/project.js'
import { reasons } from '../../../content-reports/dto/report.dto.js'

export interface StaffState {
  projects: Project[]
  reports: Report[]
}

function validState(value: unknown): value is StaffState {
  const state = value as StaffState | undefined
  return (
    Array.isArray(state?.projects) &&
    Array.isArray(state.reports) &&
    state.projects.every(
      (p) =>
        typeof p?.id === 'string' &&
        (p.topic === undefined || isTopic(p.topic)) &&
        validDocument(p.doc) &&
        p.title === p.doc.title &&
        ['draft', 'review', 'changes', 'approved', 'published'].includes(p.status) &&
        Number.isSafeInteger(p.revision) &&
        Array.isArray(p.history) &&
        p.sceneCount === p.doc.scenes.length &&
        p.revision === p.history.length,
    ) &&
    state.reports.every(
      (r) => typeof r?.id === 'string' && reasons.includes(r.reason) && typeof r.resolved === 'boolean',
    )
  )
}

@Injectable()
export class StaffRepository {
  private readonly started = Date.now()
  private pending: Promise<void> = Promise.resolve()

  constructor(@Inject(JsonStore) private readonly store: JsonStore) {}

  read() {
    return this.store.read('staff', () => seedStaff(this.started), validState)
  }

  // Serialize revision checks and atomic writes, including simultaneous autosaves.
  update<T>(change: (state: StaffState) => T) {
    const result = this.pending.then(async () => {
      const state = await this.read()
      const response = change(state)
      await this.store.save('staff', state)
      return response
    })
    this.pending = result.then(
      () => undefined,
      () => undefined,
    )
    return result
  }
}
