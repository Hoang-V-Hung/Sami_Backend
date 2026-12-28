import { UnprocessableEntityException } from '@nestjs/common'
import { fields } from '../../utils/dto/fields.js'

export const reasons = ['Nội dung chưa phù hợp', 'Lỗi khi chơi', 'Cần hỗ trợ khác']

export function parseReport(input: unknown): { reason: string } {
  fields(input, ['reason'])
  const { reason } = input
  if (typeof reason !== 'string' || !reasons.includes(reason)) {
    throw new UnprocessableEntityException('Hãy chọn một lý do báo cáo.')
  }
  return { reason }
}
