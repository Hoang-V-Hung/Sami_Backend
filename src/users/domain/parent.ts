import { ForbiddenException } from '@nestjs/common'
import { readerAges } from '../../../shared/lessons.js'
import { isTopic } from '../../../shared/topics.js'
import { obstacles, type Action } from '../../../shared/family.js'
import { fields } from '../../utils/dto/fields.js'
import { invalid, matches, newMember, passwordHash } from './credentials.js'
import { audit, revoke, type Parent, type Records } from './records.js'

const answer = (x: unknown) => x === 'yes' || x === 'no' || x === 'later'

export async function parenting(data: Records, parent: Parent, input: Action) {
  const now = new Date().toISOString()
  switch (input.action) {
    case 'child': {
      fields(input, ['action','name','age','password','identity','guardian'])
      if (!readerAges.includes(input.age) || input.guardian !== true) return invalid()
      if (await matches(input.password, parent.secret)) return invalid('Hãy đặt mật khẩu cho con khác mật khẩu phụ huynh.')
      const child = await newMember(data, input)
      parent.children.push({ ...child, role: 'child', age: input.age, consent: true, shared: false, journeys: [] })
      audit(data, parent.id, 'guardian-consent', child.id)
      break
    }
    case 'suggest':
    case 'consent':
    case 'access': {
      const child = parent.children.find(c => c.id === input.child)
      if (!child) throw new ForbiddenException()
      if (input.action === 'access') {
        if (await matches(input.password, parent.secret)) return invalid('Mật khẩu của con cần khác mật khẩu phụ huynh.')
        child.secret = await passwordHash(input.password)
        revoke(data, child.id)
      } else if (input.action === 'consent') {
        if (typeof input.allow !== 'boolean' || child.deletion) return invalid()
        child.consent = input.allow
        if (!input.allow) {
          child.shared = false
          delete child.invited
          revoke(data, child.id)
        }
      } else {
        if (!child.consent) return invalid()
        child.suggestion = input.story
      }
      audit(data, parent.id, input.action === 'consent' ? (input.allow ? 'allow' : 'withdraw') : input.action, child.id)
      break
    }
    case 'activity': {
      const a = input.data
      fields(a, ['story','discussed','useful','easy','again','obstacle'])
      if (typeof a.discussed !== 'boolean' || (a.obstacle !== undefined && (a.discussed || !obstacles.includes(a.obstacle))) ||
        [a.useful,a.easy,a.again].some(v => v !== undefined && !answer(v))) return invalid()
      parent.activities.unshift({ ...a, at: now })
      break
    }
    case 'guide': parent.guides.push(input.story); break
    case 'trial': {
      if (input.agree !== true || typeof input.repeat !== 'boolean' || typeof input.date !== 'string' ||
        !Number.isFinite(Date.parse(input.date)) || Date.parse(input.date) <= Date.now()) return invalid('Hãy chọn thời gian sắp tới và xác nhận tham gia.')
      parent.trial = { date: new Date(input.date).toISOString(), repeat: input.repeat, status: 'pending' }
      break
    }
    case 'cancel-trial':
      if (!parent.trial || parent.trial.status === 'done') return invalid()
      parent.trial.status = 'cancelled'
      break
    case 'intention':
      if (!answer(input.value)) return invalid()
      parent.intention = input.value
      break
    case 'interest':
      if (!isTopic(input.topic)) return invalid()
      parent.interest = input.topic
      break
    case 'reminder':
      if (typeof input.time !== 'string' || (input.time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(input.time))) return invalid()
      parent.reminder = input.time
      break
    default: throw new ForbiddenException()
  }
}
