import { ApiBody } from '@nestjs/swagger'

export const JsonExample = (example: Record<string, unknown>) =>
  ApiBody({ required: true, schema: { type: 'object', example } })
