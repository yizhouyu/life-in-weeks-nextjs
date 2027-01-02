/**
 * Life in Weeks - Main Application Page (Server Component)
 * 
 * A visual representation of life where each week is displayed as a box in a grid.
 * This server component loads sensitive data from environment variables safely
 * and passes the processed data to the client component.
 * 
 * Key Features:
 * - Server-side loading of sensitive dates from environment variables
 * - Privacy protection - sensitive data never exposed to client bundle
 * - Responsive grid layout with pixel-perfect calculations
 * - Interactive tooltips and decade navigation
 * 
 * @author Ran Ding
 * @version 1.0.0
 * @since 2024
 */

import { SERVER_CONFIG } from './lib/server-config'
import { createLifeEvents, createWeeksConfig, SensitiveDates } from './data/life-events'
import { createDerivedConfig } from './config/app-config'
import { LifeWeeksClient } from './components/life-weeks-client'
import { weeksLived } from './utils/weeks-lived'
import './weeks.css'
import './nav.css'   // after weeks.css: the nav's own rules win, as on yizhouyu.dev

// Rendered for every visit, never once at build time: a prebuilt page showed the week count of the day it was built
// until the browser corrected it, so the number changed in front of the visitor.
export const dynamic = 'force-dynamic'

/**
 * Main HomePage Server Component
 * 
 * Loads sensitive data server-side and passes processed data to client
 * 
 * @returns The complete Life in Weeks application
 */
export default function HomePage() {
  // Load sensitive dates from server-side environment variables
  const sensitiveDates: SensitiveDates = {
    birthDate: SERVER_CONFIG.START_DATE
  }

  // Create derived configuration from birth date
  const derivedConfig = createDerivedConfig(sensitiveDates.birthDate)
  
  // The grid gets the first week of each year (lib/public-timeline.ts), the header two years, the hero the count.
  const lifeEvents = createLifeEvents(sensitiveDates, derivedConfig)
  const weeksConfig = createWeeksConfig(sensitiveDates.birthDate, derivedConfig)
  const years = { birthYear: derivedConfig.birthYear, endYear: derivedConfig.endYear }

  // The visitor's clock takes over after hydration for "this week"; the count is the server's, the same as /api/weeks
  const renderedAt = Date.now()

  return (
    <LifeWeeksClient
      lifeEvents={lifeEvents}
      weeksConfig={weeksConfig}
      years={years}
      weeksLived={weeksLived(sensitiveDates.birthDate, renderedAt)}
      renderedAt={renderedAt}
    />
  )
}