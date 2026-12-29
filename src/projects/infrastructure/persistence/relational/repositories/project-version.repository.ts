import { NotFoundException } from '@nestjs/common'
import type { EntityManager } from 'typeorm'
import type { Project } from '../../../../../../shared/project.js'
import { ProjectVersionEntity } from '../entities/project-version.entity.js'

export class ProjectVersionRepository {
  static async current(tx: EntityManager, id: string, publishedOnly = false): Promise<Project> {
    const [row] = await tx.query(`SELECT v.snapshot || jsonb_build_object('topicTitle',t.title) AS snapshot FROM projects p JOIN topics t ON t.code=p.topic JOIN project_versions v
      ON v.project_id=p.id AND v.revision=p.revision WHERE p.archived_at IS NULL AND p.id=$1
      AND (NOT $2::boolean OR (p.status='published' AND t.visible))`, [id, publishedOnly])
    if (!row) throw new NotFoundException('Không tìm thấy kịch bản.')
    return row.snapshot
  }

  static async snapshot(tx: EntityManager, id: string, revision: number): Promise<Project> {
    const [row] = await tx.query(`SELECT v.snapshot FROM projects p JOIN project_versions v ON p.id=v.project_id
      WHERE p.id=$1 AND v.revision=$2 AND p.archived_at IS NULL`,[id,revision])
    if (!row) throw new NotFoundException('Không tìm thấy phiên bản.')
    return row.snapshot
  }

  static async append(tx: EntityManager, snapshot: Project) {
    await tx.insert(ProjectVersionEntity, { projectId: snapshot.id, revision: snapshot.revision, snapshot })
  }
}
