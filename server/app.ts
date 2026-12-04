import express from 'express'
import { telemetryMiddleware } from '@ministryofjustice/hmpps-azure-telemetry'

import createError from 'http-errors'

import nunjucksSetup from './utils/nunjucksSetup'
import errorHandler from './errorHandler'
import authorisationMiddleware from './middleware/authorisationMiddleware'
import getDpsFrontendComponents from './middleware/dpsFrontendComponents'
import { metricsMiddleware } from './monitoring/metricsApp'

import setUpAuthentication from './middleware/setUpAuthentication'
import setUpCsrf from './middleware/setUpCsrf'
import setUpCurrentUser from './middleware/setUpCurrentUser'
import setUpHealthChecks from './middleware/setUpHealthChecks'
import setUpStaticResources from './middleware/setUpStaticResources'
import setUpWebRequestParsing from './middleware/setupRequestParsing'
import setUpWebSecurity from './middleware/setUpWebSecurity'
import setUpWebSession from './middleware/setUpWebSession'
import maintenancePageRoute from './routes/maintenancePageRoute'

import routes from './routes'
import type { Services } from './services'
import setupScanBarcode from './middleware/scan/setupScanBarcode'
import setupSupportedPrisons from './middleware/prisons/setupSupportedPrisons'
import setupSmokeTest from './middleware/smoketest/SmokeTestMiddleware'
import breadcrumbs from './middleware/breadcrumbs'

export default function createApp(services: Services): express.Application {
  const app = express()

  app.set('json spaces', 2)
  app.set('trust proxy', true)
  app.set('port', process.env.PORT || 3000)

  app.use(metricsMiddleware)
  app.use(setUpHealthChecks(services.applicationInfo))
  app.use(setUpWebSecurity())
  app.use(setUpWebSession())
  app.use(setUpWebRequestParsing())
  app.use(setUpStaticResources())
  nunjucksSetup(app, services.applicationInfo)
  app.use(maintenancePageRoute())
  app.use(setupSmokeTest(services.smokeTestStore))
  app.use(setUpAuthentication())
  app.use(setUpCsrf())
  app.use(setUpCurrentUser(services))
  app.use(authorisationMiddleware(['ROLE_SLM_SCAN_BARCODE', 'ROLE_SLM_ADMIN']))
  app.use(breadcrumbs())
  app.use(getDpsFrontendComponents())
  app.use(setupScanBarcode(services.scanBarcodeService, services.prisonService, services.telemetryService))
  app.use(setupSupportedPrisons(services.prisonService))
  app.use(
    telemetryMiddleware.addUserMetadataToTelemetry({
      getAttributes: (_req, res: express.Response) => ({
        username: res.locals.user?.username,
        activeCaseLoadId: res.locals.user?.activeCaseLoadId,
      }),
    }),
  )
  app.use(routes(services))

  app.use((req, res, next) => next(createError(404, 'Not found')))
  app.use(errorHandler(process.env.NODE_ENV === 'production'))

  return app
}
