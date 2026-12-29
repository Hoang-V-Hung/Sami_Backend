import { createHash } from 'node:crypto'
import { VoiceClipRepository } from './infrastructure/persistence/relational/repositories/voice-clip.repository.js'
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
import { bookQuestion, dialogueLines, narrationLines } from '../../shared/narration.js'
import { previewSample } from '../../shared/stories/index.js'
import { story } from '../../shared/story.js'
import { parseSpeech } from './dto/speech.dto.js'
import { SETTINGS, type Settings } from '../config/settings.js'
import { AuthService } from '../auth/auth.service.js'
import { ProjectsService } from '../projects/projects.service.js'
import { StudioService } from '../studio/studio.service.js'
import { cloudVoices, VieNeuCloud } from './cloud.js'
import { VieNeu } from './vieneu.js'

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
  private readonly cloud?: VieNeuCloud
  private readonly cache = new Map<string, Buffer>()
  private readonly pending = new Map<string, Promise<Buffer>>()
  private readonly recent: number[] = []

  constructor(
    @Inject(SETTINGS) private readonly settings: Settings,
    @Inject(VoiceClipRepository) private readonly clips: VoiceClipRepository,
    @Inject(VieNeu) private readonly engine: VieNeu,
    @Inject(StudioService) private readonly studio: StudioService,
    @Inject(ProjectsService) private readonly staff: ProjectsService,
    @Inject(AuthService) private readonly auth: AuthService,
  ) {
    if (settings.voiceMode === 'trial' || settings.voiceMode === 'cloud') {
      this.cloud = new VieNeuCloud(settings.voiceApiKey)
    }
  }

  get usesCloud() {
    return !!this.cloud
  }

  onApplicationBootstrap() {
    const { voiceMode, voiceEnabled, render } = this.settings
    if (voiceMode !== 'local' && voiceMode !== 'server') return
    if (!voiceEnabled || render || !this.engine.installed()) return
    // Keep startup work sequential so real requests can get ahead of it.
    void this.warmOpenings().catch(() => {
      Logger.warn('Không khởi động được VieNeu. Kiểm tra bằng npm run voice:setup.', 'SpeechService')
    })
  }

  private async warmOpenings() {
    const lines = this.settings.databaseUrl ? [] : story.chaptersByRole.minh[0].lines
    for (const { text, who } of lines) {
      const role = roles.find((item) => item.who === who)
      const cast = profiles.find((item) => item.id === role?.defaultId)
      if (cast && typeof text === 'string') await this.audio(cast.voice, text)
    }
    // Keep the model ready for custom casts and unscripted Studio previews too.
    const narrator = profiles.find((profile) => profile.id === 'narrator')
    if (narrator) await this.audio(narrator.voice, voicePreview)
  }

  enabled(req: Request) {
    const { voiceEnabled, voiceMode, frontendOrigin, adminOrigin, render } = this.settings
    if (!voiceEnabled) return false
    if (voiceMode === 'device') return true
    const configured = req.headers.origin === frontendOrigin || req.headers.origin === adminOrigin
    // Same-origin GET requests through Next.js often omit Origin.
    const allowed = localRequest(req) || configured || (req.method === 'GET' && !req.headers.origin)
    if (this.cloud) return allowed
    return (voiceMode === 'server' ? allowed : localRequest(req)) && Boolean(render || this.engine.installed())
  }

  availability(req: Request) {
    const enabled = this.enabled(req)
    if (enabled && this.cloud) {
      const voices = Object.fromEntries([...cloudVoices].map(([profile, voice]) => [profile, voice.name]))
      return { enabled, mode: this.settings.voiceMode, voices }
    }
    const mode = this.settings.voiceMode
    return enabled && mode === 'device' ? { enabled, mode } : { enabled }
  }

  private async document(project: string | undefined, authorization?: string) {
    const user = await this.auth.lookup(authorization)
    if (project === undefined) return this.studio.load(user)
    const sample = !this.settings.databaseUrl && previewSample(project)
    if (sample) return sample.doc
    if (user) return (await this.staff.project(user, project)).doc
    return this.staff.publishedDocument(project, authorization)
  }

  async speak(req: Request, input: unknown) {
    const { source, profile, text, project } = parseSpeech(input)
    if (this.settings.databaseUrl && (source === 'story' || source === 'dialogue')) {
      throw new UnprocessableEntityException('Hãy chọn lời thoại từ kịch bản đã lưu.')
    }
    const doc = source ? null : await this.document(project, req.headers.authorization)
    if (!this.enabled(req)) throw new ServiceUnavailableException('Máy chủ chưa bật VieNeu. Bạn vẫn có thể đọc trên màn hình.')
    const cast = profiles.find((item) => item.id === profile)
    if (!cast) throw new UnprocessableEntityException('Giọng đọc không hợp lệ.')
    const allowed = source === 'story' ? narration.has(text)
      : source === 'dialogue' ? dialogue.has(text)
      : source === 'preview' ? text === voicePreview
      : doc?.scenes.some((scene) => scene.lines.some((line) => line.text === text) ||
        (doc.chapters && scene.type === 'choice' && bookQuestion(scene) === text))
    if (!allowed) throw new UnprocessableEntityException('Câu đọc phải khớp nguyên văn kịch bản đã lưu.')
    // For a prefetched line, check current access without synthesizing and billing it again.
    if (req.get('prefer') === 'validate-only') return { validated: true }
    if (this.settings.voiceMode === 'device') return { device: true }
    if (this.cloud) {
      const voice = cloudVoices.get(profile)
      if (!voice) throw new UnprocessableEntityException('Chưa cấu hình giọng VieNeu cho vai này.')
      try {
        return await this.audio(voice.id, text)
      } catch (error) {
        if (this.settings.voiceMode === 'trial' && error instanceof HttpException && error.getStatus() === 429) {
          return { device: true }
        }
        throw error
      }
    }
    return this.audio(cast.voice, text)
  }

  private async audio(voice: string, text: string) {
    const key = createHash('sha256').update(JSON.stringify([this.settings.voiceMode, voice, text])).digest('hex')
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
      const persistent = this.settings.databaseUrl && !this.settings.render
      const saved = persistent && await this.clips.read(key).catch(() => undefined)
      if (saved) return this.remember(key, saved)
      const engine = this.cloud ?? this.engine
      const audio = await (this.settings.render?.({ text, voice }) ?? engine.speak(text, voice))
      if (persistent) await this.clips.save(key, voice, audio).catch(() => undefined)
      return this.remember(key, audio)
    } catch (error) {
      if (error instanceof HttpException) throw error
      throw new BadGatewayException('VieNeu chưa tạo được giọng đọc. Bấm Nghe lại để thử lại.')
    }
  }
}
