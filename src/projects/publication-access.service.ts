import { ForbiddenException, Inject, Injectable } from '@nestjs/common'
import { InjectDataSource } from '@nestjs/typeorm'
import type { DataSource } from 'typeorm'
import type { Project } from '../../shared/project.js'
import { ReaderAccess } from '../users/reader-access.service.js'

@Injectable()
export class PublicationAccess {
  constructor(@InjectDataSource() private readonly db: DataSource, @Inject(ReaderAccess) private readonly readers: ReaderAccess) {}

  async check(project: Project, header?: string, tx = this.db.manager) {
    const { premium, unlockAfter, minimumAge } = project.education ?? {}
    if (!this.db.isInitialized || (!premium && !unlockAfter && (!minimumAge || minimumAge <= 10))) return
    if (!header || /^Bearer demo\./i.test(header)) {
      if (premium || unlockAfter) throw new ForbiddenException('Hãy đăng nhập bằng tài khoản gia đình để mở truyện này.')
      return
    }
    const {user, parent} = await this.readers.current(tx, header)
    if (user.role === 'child' && user.age < (minimumAge ?? 10)) throw new ForbiddenException('Truyện chưa phù hợp độ tuổi.')
    if (premium) {
      const [access] = await tx.query('SELECT 1 FROM subscriptions WHERE owner_id=$1 AND expires_at>now()', [parent])
      if (!access) throw new ForbiddenException('Câu chuyện thuộc gói gia đình. Hãy chọn một truyện miễn phí hoặc hỏi phụ huynh.')
    }
    if (unlockAfter && user.role === 'child') {
      const [row] = await tx.query(`SELECT count(DISTINCT project_id) AS n FROM learning_attempts
        WHERE owner_id=$1 AND completed AND project_id<>$2`, [user.id,project.id])
      if (Number(row.n) < unlockAfter) throw new ForbiddenException('Hoàn thành ' + unlockAfter + ' truyện khác để mở truyện này.')
    }
  }
}
