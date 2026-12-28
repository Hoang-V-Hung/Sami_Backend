export interface StaffUser {
  role: 'admin' | 'editor' | 'reviewer'
  name: string
  identity?: string
}

export const names = new Map<StaffUser['role'], string>([
  ['editor', 'Biên tập viên'],
  ['reviewer', 'Kiểm duyệt viên'],
  ['admin', 'Quản trị viên'],
])
