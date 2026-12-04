import { jwtDecode } from 'jwt-decode'
import { RequestHandler } from 'express'
import { UUID } from 'crypto'
import logger from '../../logger'
import config from '../config'
import { convertToTitleCase } from '../utils/utils'
import UserService from '../services/userService'

export default function populateCurrentUser(userService: UserService): RequestHandler {
  return async (req, res, next) => {
    try {
      if (config.smoketest.msjSecret && req.session?.msjSmokeTestUser) {
        return next()
      }

      if (res.locals.user) {
        const user = res.locals.user && (await userService.getUser(res.locals.user.token))

        const {
          name,
          user_id: userId,
          user_uuid: userUuid,
          authorities: roles = [],
        } = jwtDecode(res.locals.user.token) as {
          name?: string
          user_id?: string
          user_uuid?: UUID
          authorities?: string[]
        }

        res.locals.user = {
          ...res.locals.user,
          userId,
          userUuid,
          name,
          displayName: convertToTitleCase(name || ''),
          activeCaseLoadId: user.activeCaseLoadId,
          userRoles: roles,
        }

        if (res.locals.user.authSource === 'nomis') {
          const parsedStaffId = userId !== undefined ? parseInt(userId, 10) : NaN
          res.locals.user.staffId = Number.isFinite(parsedStaffId) ? parsedStaffId : undefined
        }
      }
      return next()
    } catch (error) {
      logger.error(error, `Failed to populate user details for: ${res.locals.user && res.locals.user.username}`)
      return next(error)
    }
  }
}
