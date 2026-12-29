import type { EntityManager } from 'typeorm'
import type { Project, ProjectRow, Published } from '../../../../shared/project.js'

export abstract class ProjectRepository {
  abstract list(reviewer: boolean): Promise<ProjectRow[]>
  abstract published(): Promise<Published[]>
  abstract find(id: string, publishedOnly: boolean, tx?: EntityManager): Promise<Project>
  abstract snapshot(id: string, revision: number): Promise<Project>
  abstract create(project: Project): Promise<Project>
  abstract update(id: string, change: (project: Project) => Project): Promise<Project>
  abstract archive(id: string, actor: string, check: (project: Project) => void): Promise<void>
}
