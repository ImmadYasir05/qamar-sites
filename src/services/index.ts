// Service layer barrel. UI code imports from here, never from the store directly for writes.
import './automations' // registers the automation engine on the domain event bus
export * as core from './core'
export * as automations from './automations'
export * as contacts from './contacts'
export * as applications from './applications'
export * as experiences from './experiences'
export * as programmes from './programmes'
export * as finance from './finance'
export * as workspace from './workspace'
export * as analytics from './analytics'
