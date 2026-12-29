import type { Plan } from '../../../shared/services.js'
import { invalid } from '../../users/domain/credentials.js'
import { fields } from '../../utils/dto/fields.js'

export function plan(input: unknown): Plan {
  fields(input, ['id','price','days','name','benefits','coupon','discount','active'])
  const { id, name, benefits, days, price, active, coupon, discount } = input
  if (typeof id !== 'string' || !/^[a-z0-9-]{2,24}$/.test(id) ||
      typeof name !== 'string' || !name.trim() || name.length > 50 ||
      typeof benefits !== 'string' || !benefits.trim() || benefits.length > 200 ||
      typeof days !== 'number' || !Number.isInteger(days) || days < 1 || days > 3650 ||
      typeof price !== 'number' || !Number.isInteger(price) || price < 0 || price > 100000000 ||
      typeof active !== 'boolean' || typeof coupon !== 'string' || !/^[A-Z0-9-]{0,20}$/.test(coupon) ||
      typeof discount !== 'number' || !Number.isInteger(discount) || discount < 0 || discount > 100 ||
      !!coupon !== !!discount) return invalid('Kiểm tra lại giá, thời hạn và mã ưu đãi.')
  return { id, name, benefits, days, price, active, coupon, discount }
}
