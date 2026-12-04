import { jwtDecode } from 'jwt-decode'
import { RequestHandler } from 'express'
import { UUID } from 'crypto'
import logger from '../../logger'
import UserService from '../services/userService'
import config from '../config'

export default function populateCurrentUser(userService: UserService): RequestHandler {
  return async (req, res, next) => {
    try {
      if (config.smoketest.msjSecret && req.session?.msjSmokeTestUser) {
        return next()
      }

      if (res.locals.user) {
        const user = res.locals.user && (await userService.getUser(res.locals.user.token))
        if (user) {
          const {
            name,
            user_id: userId,
            user_uuid: userUuid,
          } = jwtDecode(res.locals.user.token) as {
            name?: string
            user_id?: string
            user_uuid?: UUID
          }

          res.locals.user = {
            ...res.locals.user,
            ...user,
            userId,
            userUuid,
            name,
          }
        } else {
          logger.info('No user available')
        }
      }
      return next()
    } catch (error) {
      logger.error(error, `Failed to retrieve user for: ${res.locals.user && res.locals.user.username}`)
      return next(error)
    }
  }
}
