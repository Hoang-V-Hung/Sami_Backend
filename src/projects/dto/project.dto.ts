import { scopes, type Scope } from '../../../shared/review.js'
import { samples } from '../../../shared/stories/index.js'
import { validEducation, type Education } from '../../../shared/lessons.js'
import { defaultTopic, isTopic, type Topic } from '../../../shared/topics.js'
import { UnprocessableEntityException } from '@nestjs/common'
import { fields } from '../../utils/dto/fields.js'
import { valid as validDocument } from '../../../shared/schema.js'
import type { StudioDoc } from '../../../shared/model.js'

interface CreateProjectDto {
  title: string
  summary: string
  topic: Topic
}

export interface UpdateProjectDto extends Partial<CreateProjectDto> {
  revision: number
  education?: Education
  doc?: StudioDoc
}

export interface ReviewDto {
  revision: number
  note: string
  scope?: Scope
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

function topic(value: unknown): Topic {
  if (!isTopic(value)) throw new UnprocessableEntityException('Chủ đề không hợp lệ.')
  return value
}

export function parseCreate(input: unknown): CreateProjectDto & { template?: StudioDoc } {
  fields(input, ['title', 'summary', 'topic', 'template', 'doc'])
  const sample = samples.find(s => s.id === input.template)
  if (input.template !== undefined && !sample) throw new UnprocessableEntityException('Mẫu không hợp lệ.')
  if (input.doc !== undefined && (sample || !validDocument(input.doc))) {
    throw new UnprocessableEntityException('Cần chọn một mẫu hoặc cung cấp một kịch bản hợp lệ.')
  }
  return {
    template: input.doc ?? sample?.doc,
    topic: input.topic === undefined ? defaultTopic : topic(input.topic),
    title: text(input.title, 'Tên kịch bản', 88),
    summary: text(input.summary, 'Tóm tắt', 1000),
  }
}

export function parseUpdate(input: unknown): UpdateProjectDto {
  fields(input, ['revision', 'title', 'summary', 'topic', 'doc', 'education'])
  const update: UpdateProjectDto = { revision: revision(input.revision) }
  if (Object.keys(input).length === 1) throw new UnprocessableEntityException('Chưa có nội dung cập nhật.')
  if (input.education !== undefined) {
    if (!validEducation(input.education)) throw new UnprocessableEntityException('Vui lòng kiểm tra học liệu và đáp án trước khi lưu.')
    update.education = input.education
  }
  if (input.doc !== undefined) {
    if (!validDocument(input.doc)) throw new UnprocessableEntityException('Cấu trúc kịch bản không hợp lệ.')
    update.doc = input.doc
  }
  const title = input.title === undefined ? update.doc?.title : input.title
  if (title !== undefined) update.title = text(title, 'Tên kịch bản', 88)
  if (input.topic !== undefined) update.topic = topic(input.topic)
  if (input.summary !== undefined) update.summary = text(input.summary, 'Tóm tắt', 1000)
  return update
}

export function parseReview(input: unknown): ReviewDto {
  fields(input, ['revision', 'note', 'checks', 'scope'])
  const { checks } = input
  const scope = scopes.find(key => key === input.scope)
  if (input.scope !== undefined && !scope) {
    throw new UnprocessableEntityException('Phạm vi thẩm định không hợp lệ.')
  }
  if (checks !== undefined && (!Array.isArray(checks) || checks.some(value => typeof value !== 'boolean'))) {
    throw new UnprocessableEntityException('Danh sách tiêu chí không hợp lệ.')
  }
  return {
    revision: revision(input.revision),
    note: input.note === undefined ? '' : text(input.note, 'Ghi chú', 2000, false),
    scope,
    checks,
  }
}
