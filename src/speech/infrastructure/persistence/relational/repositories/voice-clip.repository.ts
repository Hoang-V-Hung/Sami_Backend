import { Injectable } from '@nestjs/common'
import { InjectDataSource } from '@nestjs/typeorm'
import type { DataSource } from 'typeorm'
import { VoiceClipEntity } from '../entities/voice-clip.entity.js'

@Injectable()
export class VoiceClipRepository {
  constructor(@InjectDataSource() private readonly db: DataSource) {}

  async read(id: string) {
    const row = await this.db.manager.findOneBy(VoiceClipEntity, { id })
    return row?.audio
  }

  async save(id: string, voice: string, audio: Buffer) {
    if (audio.length > 3_000_000) return
    await this.db.query('INSERT INTO voice_clips(id,voice,audio) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING', [id,voice,audio])
    await this.db.query('DELETE FROM voice_clips WHERE id IN (SELECT id FROM voice_clips ORDER BY created_at DESC OFFSET 1500)')
  }
}
