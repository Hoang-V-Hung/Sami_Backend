export const SETTINGS = Symbol('settings')
export interface Settings {
  host: string
  port: number
  dataDir: string
  frontendOrigin: string
  adminOrigin: string
  voiceEnabled: boolean
  render?: (line: { voice: string; text: string }) => Promise<Buffer>
}
