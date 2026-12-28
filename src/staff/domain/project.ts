import type { StudioDoc } from '../../studio/domain/document.js'

export type Stage = 'draft' | 'changes' | 'review' | 'approved' | 'published'

export interface Project {
  id: string
  title: string
  summary: string
  status: Stage
  revision: number
  note: string
  updatedAt: string
  sceneCount: number
  doc: StudioDoc
  history: Array<{ at: string; actor: string; action: string; note: string }>
}

export interface StaffState {
  projects: Project[]
  reports: Array<{ id: string; reason: string; createdAt: string; resolved: boolean }>
}
