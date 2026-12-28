import {
  BadGatewayException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common'
import type { Request } from 'express'
import { profiles, roles, voicePreview } from '../../shared/catalog.js'
import { dialogueLines, narrationLines } from '../../shared/narration.js'
import { story } from '../../shared/story.js'
import { parseSpeech } from './dto/speech.dto.js'
import { SETTINGS, type Settings } from '../config/settings.js'
import { AuthService } from '../auth/auth.service.js'
import { StaffService } from '../staff/staff.service.js'
import { StudioService } from '../studio/studio.service.js'
import { VieNeu } from './vieneu.js'
import { preparedClip } from './prepared.js'

const narration = narrationLines(story)
const dialogue = dialogueLines(story)

const loopbacks = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1'])

function localRequest(req: Request) {
  // Next connects over loopback even when its own caller is remote.
  if (!loopbacks.has(req.socket.remoteAddress ?? '') || req.headers.forwarded) return false
  for (const name of ['x-forwarded-for', 'x-real-ip']) {
    const chain = req.get(name)
    if (chain && !chain.split(',').every((ip) => loopbacks.has(ip.trim()))) return false
  }
  for (const name of ['host', 'x-forwarded-host']) {
    const host = req.get(name)
    if (host && !/^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i.test(host)) return false
  }
  return true
}

@Injectable()
export class SpeechService implements OnApplicationBootstrap {
  private readonly cache = new Map<string, Buffer>()
  private readonly pending = new Map<string, Promise<Buffer>>()
  private readonly recent: number[] = []

  constructor(
    @Inject(SETTINGS) private readonly settings: Settings,
    @Inject(VieNeu) private readonly engine: VieNeu,
    @Inject(StudioService) private readonly studio: StudioService,
    @Inject(StaffService) private readonly staff: StaffService,
    @Inject(AuthService) private readonly auth: AuthService,
  ) {}

  onApplicationBootstrap() {
    if (!this.settings.voiceEnabled || this.settings.render || !this.engine.installed()) return
    // Keep startup work sequential so real requests can get ahead of it.
    void this.warmOpenings().catch(() => {
      Logger.warn('Không khởi động được VieNeu. Kiểm tra bằng npm run voice:setup.', 'SpeechService')
    })
  }

  private async warmOpenings() {
    const lines = story.chaptersByRole.minh[0].lines
    for (const { text, who } of lines) {
      const role = roles.find((item) => item.who === who)
      const cast = profiles.find((item) => item.id === role?.defaultId)
      if (cast && typeof text === 'string') await this.audio(cast.voice, text, true)
    }
    // Keep the model ready for custom casts and unscripted Studio previews too.
    const narrator = profiles.find((profile) => profile.id === 'narrator')
    if (narrator) await this.audio(narrator.voice, voicePreview)
  }

  enabled(req: Request) {
    return this.settings.voiceEnabled && localRequest(req) && Boolean(this.settings.render || this.engine.installed())
  }

  private async document(project: string | undefined, authorization?: string) {
    const user = this.auth.lookup(authorization)
    if (project === undefined) return this.studio.load(user)
    if (user) return (await this.staff.project(user, project)).doc
    return this.staff.publishedDocument(project)
  }

  async speak(req: Request, input: unknown) {
    const { source, profile, text, project } = parseSpeech(input)
    const doc = source ? null : await this.document(project, req.headers.authorization)
    if (!this.enabled(req)) throw new ServiceUnavailableException('Máy chủ chưa bật VieNeu. Bạn vẫn có thể đọc trên màn hình.')
    const cast = profiles.find((item) => item.id === profile)
    if (!cast) throw new UnprocessableEntityException('Giọng đọc không hợp lệ.')
    const allowed = source === 'story' ? narration.has(text)
      : source === 'dialogue' ? dialogue.has(text)
      : source === 'preview' ? text === voicePreview
      : doc?.scenes.some((scene) => scene.lines.some((line) => line.text === text))
    if (!allowed) throw new UnprocessableEntityException('Câu đọc phải khớp nguyên văn kịch bản đã lưu.')
    return this.audio(cast.voice, text, source === 'story' || source === 'dialogue')
  }

  private async audio(voice: string, text: string, builtIn = false) {
    const key = JSON.stringify([voice, text])
    if (builtIn && !this.settings.render && !this.cache.has(key) && !this.pending.has(key)) {
      const clip = await preparedClip(voice, text)
      if (clip) return this.remember(key, clip)
    }
    const cached = this.cache.get(key)
    if (cached) return cached
    const active = this.pending.get(key)
    if (active) return active
    const now = Date.now()
    while (this.recent.length && this.recent[0] < now - 60000) this.recent.shift()
    if (this.pending.size >= 4 || this.recent.length >= 60) {
      throw new HttpException('Máy chủ đang đọc nhiều câu. Vui lòng thử lại sau.', HttpStatus.TOO_MANY_REQUESTS)
    }
    this.recent.push(now)
    const job = this.createAudio(key, voice, text).finally(() => this.pending.delete(key))
    this.pending.set(key, job)
    return job
  }

  private remember(key: string, audio: Buffer) {
    if (this.cache.size >= 32) this.cache.delete(this.cache.keys().next().value!)
    this.cache.set(key, audio)
    return audio
  }

  private async createAudio(key: string, voice: string, text: string) {
    try {
      const audio = await (this.settings.render?.({ text, voice }) ?? this.engine.speak(text, voice))
      return this.remember(key, audio)
    } catch (error) {
      if (error instanceof HttpException) throw error
      throw new BadGatewayException('VieNeu chưa tạo được giọng đọc. Bấm Nghe lại để thử lại.')
    }
  }
}
