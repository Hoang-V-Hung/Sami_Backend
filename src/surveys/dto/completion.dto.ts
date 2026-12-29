import { UnprocessableEntityException } from '@nestjs/common'
import { fields } from '../../utils/dto/fields.js'
import { commentLimit, highlights, ratings, type Contact } from '../../../shared/survey.js'

function parseContact(input: unknown): Contact {
  fields(input, ['channel', 'value', 'consent'])
  if (input.consent !== true) throw new UnprocessableEntityException('Cần sự đồng ý liên hệ của phụ huynh.')
  const value = typeof input.value === 'string' ? input.value.trim() : ''
  if (input.channel === 'email' && value.length <= 254 && /^[^@\s]+@[^@\s.]+(?:\.[^@\s.]+)+$/.test(value)) {
    return { channel: 'email', value }
  }
  throw new UnprocessableEntityException('Hãy nhập địa chỉ email hợp lệ hoặc chọn đánh giá ẩn danh.')
}

function parseSurvey(input: unknown) {
  fields(input, ['rating', 'highlight', 'contact', 'comment'])
  const { rating, highlight, contact } = input
  if (input.comment !== undefined && (typeof input.comment !== 'string' || input.comment.length > commentLimit)) {
    throw new UnprocessableEntityException(`Nhận xét chỉ được dài tối đa ${commentLimit} ký tự.`)
  }
  const comment = input.comment?.trim() || undefined
  if (!comment && rating === undefined) {
    throw new UnprocessableEntityException('Hãy chọn cảm nhận hoặc viết nhận xét.')
  }
  if (rating !== undefined && (typeof rating !== 'number' || !Number.isInteger(rating) || rating < 1 || rating > ratings.length)) {
    throw new UnprocessableEntityException('Hãy chọn cảm nhận về câu chuyện.')
  }
  if (highlight !== undefined && (typeof highlight !== 'string' || !Object.hasOwn(highlights, highlight))) {
    throw new UnprocessableEntityException('Mục yêu thích không hợp lệ.')
  }
  return { rating, comment, highlight, contact: contact === undefined ? undefined : parseContact(contact) }
}

export function parseCompletion(input: unknown) {
  fields(input, ['story', 'revision', 'survey'])
  const { story, revision, survey } = input
  if (typeof story !== 'string' || !story || story.length > 128 || story.includes('\0') ||
    typeof revision !== 'number' || !Number.isInteger(revision) || revision < 1 || revision > 2147483647) {
    throw new UnprocessableEntityException('Thiếu mã hoặc phiên bản truyện.')
  }
  return { story, revision, survey: survey === undefined ? undefined : parseSurvey(survey) }
}
