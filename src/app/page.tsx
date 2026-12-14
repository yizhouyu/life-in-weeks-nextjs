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
import { publicEvents } from './lib/public-timeline'
import { weeksLived } from './utils/weeks-lived'
import './weeks.css'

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
    birthDate: SERVER_CONFIG.BIRTH_DATE
  }

  // Create derived configuration from birth date
  const derivedConfig = createDerivedConfig(sensitiveDates.birthDate)
  
  // Only week-level data goes to the browser (lib/public-timeline.ts): the events on the birth date's day and month move to
  // the Sunday of their week, the grid gets the week of each birthday, the header gets two years, the hero the count.
  const lifeEvents = publicEvents(createLifeEvents(sensitiveDates, derivedConfig), sensitiveDates.birthDate)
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