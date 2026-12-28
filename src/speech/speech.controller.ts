import { Body, Controller, Get, HttpCode, Inject, Post, Req, Res, StreamableFile } from '@nestjs/common'
import type { Request, Response } from 'express'
import { SpeechService } from './speech.service.js'

@Controller('speech')
export class SpeechController {
  constructor(@Inject(SpeechService) private readonly speech: SpeechService) {}

  @Get()
  availability(@Req() request: Request) {
    return this.speech.availability(request)
  }

  @Post()
  @HttpCode(200)
  async speak(@Req() request: Request, @Body() input: unknown, @Res({ passthrough: true }) res: Response) {
    // Keep requests shorter than the Next.js proxy timeout, including cold starts.
    let timer: NodeJS.Timeout | undefined
    try {
      const pending = this.speech.speak(request, input)
      // A 202 retry on another Vercel instance could pay for the same sentence twice.
      const audio = this.speech.usesCloud ? await pending : await Promise.race([
        pending,
        new Promise<null>((resolve) => { timer = setTimeout(() => resolve(null), 8000) }),
      ])
      if (!audio) {
        res.status(202)
        return { pending: true }
      }
      if (request.get('prefer') === 'return=minimal' || request.get('prefer') === 'validate-only') {
        res.status(204)
        return
      }
      if (!Buffer.isBuffer(audio)) return audio
      const type = this.speech.usesCloud ? 'audio/mpeg' : 'audio/wav'
      return new StreamableFile(audio, { type, length: audio.length })
    } finally {
      clearTimeout(timer)
    }
  }
}
