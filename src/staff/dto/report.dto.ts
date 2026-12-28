import { UnprocessableEntityException } from '@nestjs/common'
import { fields } from '../../utils/dto/fields.js'

import { reportReasons as reasons } from '../../../shared/family.js'
export { reasons }

export function parseReport(input: unknown): { reason: string; story?: string } {
  fields(input, ['reason', 'story'])
  const { reason, story } = input
  if (typeof reason !== 'string' || !reasons.includes(reason)) {
    throw new UnprocessableEntityException('Hãy chọn một lý do báo cáo.')
  }
  if (story !== undefined && (typeof story !== 'string' || !/^[a-z0-9-]{1,60}$/.test(story))) {
    throw new UnprocessableEntityException('Mã truyện không hợp lệ.')
  }
  return { reason, story }
}
