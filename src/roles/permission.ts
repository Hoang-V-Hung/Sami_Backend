import { SetMetadata } from '@nestjs/common'
import type { permissions } from '../../shared/services.js'

type Action = keyof typeof permissions.editor | keyof typeof permissions.reviewer | 'transition'
export const capability = Symbol('role.permission')
export const Permission = (action: Action) => SetMetadata(capability, action)
