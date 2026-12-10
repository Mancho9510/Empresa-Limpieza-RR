import { Ratelimit } from '@upstash/ratelimit'
import { redis } from './redis'

export const orderRateLimit = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(50, '1 h'),
      analytics: true,
    })
  : null
