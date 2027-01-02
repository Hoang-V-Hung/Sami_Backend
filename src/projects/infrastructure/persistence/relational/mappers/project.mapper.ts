import type { Project } from '../../../../../../shared/project.js'
import { metadata, publicCard } from '../../../../domain/workflow.js'
import type { ProjectEntity } from '../entities/project.entity.js'

export class ProjectMapper {
  static toPersistence(project: Project) {
    return {
      id: project.id, revision: project.revision, status: project.status, updatedAt: new Date(project.updatedAt),
      metadata: { ...metadata(project), cover: project.doc.scenes[0]?.bg ?? 0 },
    }
  }

  static toPublic({ metadata }: Pick<ProjectEntity, 'metadata'>) {
    return publicCard(metadata)
  }
}
