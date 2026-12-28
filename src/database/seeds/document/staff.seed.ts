import { story, bookDocument } from '../../../../shared/story.js'
import { names } from '../../../auth/domain/staff-user.js'
import type { StaffState } from '../../../staff/infrastructure/persistence/staff.repository.js'
import { createProject } from '../../../staff/domain/workflow.js'
import { reasons } from '../../../staff/dto/report.dto.js'

export function seedStaff(now: number): StaffState {
  const ago = (hours: number) => new Date(now - hours * 3_600_000).toISOString()
  const draft = createProject(
    'chiec-ghe-xanh',
    bookDocument(),
    story.bookSummary,
    names.get('editor')!,
    { at: ago(2) },
  )
  return {
    projects: [draft],
    reports: [{ id: 'demo', reason: reasons[1], createdAt: ago(3), resolved: false }],
  }
}
