export const SETTINGS = Symbol('settings')
export interface Settings {
  host: string
  port: number
  dataDir: string
  databaseUrl?: string | null
  frontendOrigin: string
  adminOrigin: string
  familyDemo: boolean
  voiceEnabled: boolean
  voiceMode: 'local' | 'server' | 'trial' | 'cloud' | 'device'
  voiceApiKey?: string
  render?: (line: { voice: string; text: string }) => Promise<Buffer>
}

export function voiceMode(value?: string, vercel?: string): Settings['voiceMode'] {
  const mode = value?.trim() || (vercel === '1' ? 'device' : 'local')
  if (mode !== 'local' && mode !== 'server' && mode !== 'trial' && mode !== 'cloud' && mode !== 'device') {
    throw new Error('VIENEU_MODE phải là local, server, trial, cloud hoặc device.')
  }
  return mode
}

export function familyDemoEnabled(value?: string, nodeEnv?: string, vercel?: string) {
  const setting = value?.trim()
  if (!setting) return nodeEnv !== 'production' && vercel !== '1'
  if (setting === 'true' || setting === 'false') return setting === 'true'
  throw new Error('FAMILY_DEMO_ENABLED phải là true hoặc false.')
}
