import { UnprocessableEntityException } from '@nestjs/common'
import { fields } from '../../utils/dto/fields.js'
import { validDocument, type StudioDoc } from '../../studio/domain/document.js'

export interface CreateProjectDto {
  title: string
  summary: string
}

export interface UpdateProjectDto extends Partial<CreateProjectDto> {
  revision: number
  doc?: StudioDoc
}

export interface ReviewDto {
  revision: number
  note: string
  checks?: boolean[]
}

function text(value: unknown, label: string, limit: number, required = true) {
  if (typeof value !== 'string' || value.length > limit || (required && !value.trim())) {
    throw new UnprocessableEntityException(label + ' không hợp lệ. Giới hạn ' + limit + ' ký tự.')
  }
  return value.trim()
}

function revision(value: unknown) {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 1) {
    throw new UnprocessableEntityException('Thiếu phiên bản kịch bản hợp lệ.')
  }
  return value
}

export function parseCreate(input: unknown): CreateProjectDto {
  fields(input, ['title', 'summary'])
  return {
    title: text(input.title, 'Tên kịch bản', 88),
    summary: text(input.summary, 'Tóm tắt', 1000),
  }
}

export function parseUpdate(input: unknown): UpdateProjectDto {
  fields(input, ['revision', 'title', 'summary', 'doc'])
  const update: UpdateProjectDto = { revision: revision(input.revision) }
  if (Object.keys(input).length === 1) throw new UnprocessableEntityException('Chưa có nội dung cập nhật.')
  if (input.doc !== undefined) {
    if (!validDocument(input.doc)) throw new UnprocessableEntityException('Cấu trúc kịch bản không hợp lệ.')
    update.doc = input.doc
  }
  const title = input.title === undefined ? update.doc?.title : input.title
  if (title !== undefined) update.title = text(title, 'Tên kịch bản', 88)
  if (input.summary !== undefined) update.summary = text(input.summary, 'Tóm tắt', 1000)
  return update
}

export function parseReview(input: unknown): ReviewDto {
  fields(input, ['revision', 'note', 'checks'])
  const { checks } = input
  if (
    checks !== undefined &&
    (!Array.isArray(checks) || checks.length !== 6 || checks.some((value) => typeof value !== 'boolean'))
  ) {
    throw new UnprocessableEntityException('Cần kiểm tra đủ sáu tiêu chí trước khi duyệt.')
  }
  return {
    revision: revision(input.revision),
    note: input.note === undefined ? '' : text(input.note, 'Ghi chú', 2000, false),
    checks,
  }
}
