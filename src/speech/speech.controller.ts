import { Body, Controller, Get, HttpCode, Inject, Post, Req, Res, StreamableFile } from '@nestjs/common'
import type { Request, Response } from 'express'
import { SpeechService } from './speech.service.js'

@Controller('speech')
export class SpeechController {
  constructor(@Inject(SpeechService) private readonly speech: SpeechService) {}

  @Get()
  availability(@Req() request: Request) {
    return { enabled: this.speech.enabled(request) }
  }

  @Post()
  @HttpCode(200)
  async speak(@Req() request: Request, @Body() input: unknown, @Res({ passthrough: true }) res: Response) {
    // Keep requests shorter than the Next.js proxy timeout, including cold starts.
    let timer: NodeJS.Timeout | undefined
    try {
      const audio = await Promise.race([
        this.speech.speak(request, input),
        new Promise<null>((resolve) => { timer = setTimeout(() => resolve(null), 8000) }),
      ])
      if (!audio) {
        res.status(202)
        return { pending: true }
      }
      // A speculative request only warms the cache. Playback still checks permissions.
      if (request.get('prefer') === 'return=minimal') {
        res.status(204)
        return
      }
      return new StreamableFile(audio, { type: 'audio/wav', length: audio.length })
    } finally {
      clearTimeout(timer)
    }
  }
}
