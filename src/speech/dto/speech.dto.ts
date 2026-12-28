import { UnprocessableEntityException } from '@nestjs/common'
import { fields } from '../../utils/dto/fields.js'

export interface SpeechDto {
  source?: 'story' | 'dialogue' | 'preview'
  project?: string
  profile: string
  text: string
}

export function parseSpeech(input: unknown): SpeechDto {
  fields(input, ['source', 'project', 'profile', 'text'])
  const { source, project, profile, text } = input
  if (source !== undefined && (
    (source !== 'story' && source !== 'dialogue' && source !== 'preview') || project !== undefined
  )) {
    throw new UnprocessableEntityException('Nguồn lời kể không hợp lệ.')
  }
  if (project !== undefined && (typeof project !== 'string' || !project)) {
    throw new UnprocessableEntityException('Mã kịch bản không hợp lệ.')
  }
  if (typeof profile !== 'string' || typeof text !== 'string' || !text.trim() || text.length > 320) {
    throw new UnprocessableEntityException('Hãy chọn giọng và nhập lời thoại tối đa 320 ký tự.')
  }
  return { source, project, profile, text }
}
