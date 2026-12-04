import HmppsAuthClient from './hmppsAuthClient'
import { createRedisClient } from './redisClient'
import TokenStore from './tokenStore'
import ManageUsersApiClient from './manageUsersApiClient'
import applicationInfoSupplier from '../applicationInfo'

const applicationInfo = applicationInfoSupplier()

export type RestClientBuilder<T> = (token: string) => T
const redisClient = createRedisClient()

export const dataAccess = () => ({
  applicationInfo,
  redisClient,
  hmppsAuthClient: new HmppsAuthClient(new TokenStore(redisClient)),
  manageUsersApiClient: new ManageUsersApiClient(),
})

export type DataAccess = ReturnType<typeof dataAccess>

export { HmppsAuthClient }
