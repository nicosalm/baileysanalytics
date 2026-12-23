import type { ErrorInfo } from 'react'
import { captureException, init, type ErrorEvent } from '@sentry/browser'

const dsn = import.meta.env.VITE_GLITCHTIP_DSN

// errors without a script file are attributed to the page URL, which dataCollection does not filter
const stripFrameQueries = (event: ErrorEvent) => {
  for (const { stacktrace } of event.exception?.values ?? []) {
    for (const frame of stacktrace?.frames ?? []) {
      frame.filename = frame.filename?.replace(/[?#].*$/, '')
    }
  }
  return event
}

if (dsn) {
  init({
    dsn,
    release: __COMMIT_SHA__ || undefined,
    environment: import.meta.env.MODE,
    // GlitchTip does not support sessions
    integrations: (defaults) => defaults.filter(({ name }) => name !== 'BrowserSession'),
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpBodies: [],
      // auth callback URLs carry one-time codes and session tokens
      urlQueryParams: false,
    },
    beforeSend: stripFrameQueries,
  })
}

// react does not pass errors caught by a boundary to the global handlers
export const reportCaughtError = (error: Error, { componentStack }: ErrorInfo) => {
  captureException(error, { contexts: { react: { componentStack } } })
}
