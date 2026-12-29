import { ConflictException, NotFoundException } from '@nestjs/common'
import { builtins } from '../../auth/auth.service.js'
import { invalid, passwordHash } from '../../users/domain/credentials.js'

export interface Employee {
  identity: string
  secret: string
  role: 'admin' | 'reviewer' | 'editor'
  disabled: boolean
}

export type EmployeeAction = 'create' | 'edit' | 'remove' | 'upsert'

export async function manageEmployee(staff: Employee[], actor: string | undefined, mode: EmployeeAction,
  id: string, body: Record<string, unknown>) {
  if (!/^[a-z0-9][a-z0-9._-]{3,31}$/.test(id) || builtins.has(id) || actor === id) return invalid()
  const current = staff.find(e => e.identity === id)
  if (!current && (mode === 'remove' || mode === 'edit')) throw new NotFoundException()
  if (current && mode === 'create') throw new ConflictException('Tài khoản nhân sự đã tồn tại.')
  if (mode === 'remove') {
    staff.splice(staff.findIndex(e => e.identity === id), 1)
    return
  }
  if (!Object.keys(body).length) return invalid()
  const role = body.role === undefined && mode === 'edit' ? current?.role : body.role
  if (role !== 'admin' && role !== 'editor' && role !== 'reviewer') return invalid()
  const disabled = body.disabled === undefined ? current?.disabled ?? false : body.disabled
  if (typeof disabled !== 'boolean') return invalid()
  const keep = body.password === undefined || (mode === 'upsert' && !body.password)
  const secret = current && keep ? current.secret : await passwordHash(body.password)
  const member: Employee = { identity: id, role, secret, disabled }
  if (current) Object.assign(current, member)
  else staff.push(member)
  return { identity: id, role, disabled }
}
