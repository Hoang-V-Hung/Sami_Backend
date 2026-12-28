import {
  BadGatewayException, HttpException, HttpStatus, ServiceUnavailableException,
} from '@nestjs/common'

// VieNeu v4 uses different voice IDs from the offline Python engine.
export const cloudVoices = new Map([
  ['narrator', { id: 'bich-ngoc', name: 'Bích Ngọc' }],
  ['bacnu', { id: 'ha-my', name: 'Hà My' }],
  ['bacnam', { id: 'hai-dang', name: 'Hải Đăng' }],
  ['namnam', { id: 'adam-2', name: 'Adam' }],
  ['trungnu', { id: 'thanh-sen', name: 'Thành Sen' }],
  ['namnu', { id: 'my-duyen', name: 'Mỹ Duyên' }],
  ['teacher', { id: 'huyen-trang', name: 'Huyền Trang' }],
  ['trungnam', { id: 'trung-dung', name: 'Trung Dũng' }],
  ['kebac', { id: 'thien-minh', name: 'Thiện Minh' }],
  ['kenam', { id: 'quoc-tai', name: 'Quốc Tài' }],
])

const api = 'https://api.vieneu.io/api/v1'
const quota = () => new HttpException(
  'VieNeu đã hết lượt hoặc đang giới hạn yêu cầu. Bạn vẫn có thể đọc trên màn hình.',
  HttpStatus.TOO_MANY_REQUESTS,
)

export class VieNeuCloud {
  private blockedUntil = 0
  constructor(private readonly key?: string, private readonly send: typeof fetch = fetch) {}

  async speak(text: string, voice: string) {
    if (Date.now() < this.blockedUntil) throw quota()
    const response = await this.send(api + (this.key ? '/audio/speech' : '/free/audio/speech'), {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(15000),
      headers: {
        'Content-Type': 'application/json',
        ...(this.key ? { Authorization: 'Bearer ' + this.key } : {}),
      },
      // Never forward staff tokens, document IDs or the rest of the script.
      body: JSON.stringify({ input: text, voice, response_format: 'mp3' }),
    })
    if (response.status === 429 || (!this.key && response.status === 403)) {
      const details = await response.json().catch(() => null)
      const reset = Date.parse(details?.reset_at)
      const now = Date.now()
      const nextMidnight = (Math.floor((now + 7 * 3600000) / 86400000) + 1) * 86400000 - 7 * 3600000
      this.blockedUntil = reset > now ? reset : this.key ? now + 60000 : nextMidnight
      throw quota()
    }
    if (!response.ok || !/^audio\/(mpeg|mp3)\b/i.test(response.headers.get('content-type') ?? '')) {
      await response.body?.cancel()
      if ([401, 402, 403].includes(response.status)) {
        throw new ServiceUnavailableException('Cần kiểm tra khóa và hạn mức VieNeu trên máy chủ.')
      }
      throw new BadGatewayException('VieNeu chưa trả về âm thanh.')
    }
    const audio = Buffer.from(await response.arrayBuffer())
    const mp3 = audio.toString('ascii', 0, 3) === 'ID3' || (audio[0] === 255 && (audio[1] & 224) === 224)
    if (!mp3 || audio.length < 128 || audio.length > 4_000_000) {
      throw new BadGatewayException('Âm thanh VieNeu không hợp lệ.')
    }
    return audio
  }
}
