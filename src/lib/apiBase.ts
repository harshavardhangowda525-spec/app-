import { Capacitor } from '@capacitor/core'

/** Where Kairo's server lives. The web app uses its own origin; the Android app calls the Cloudflare deployment. */
export const API_ORIGIN = 'https://kairo.infinitywebandapps.workers.dev'
export const apiUrl = (path: string) => (Capacitor.isNativePlatform() ? API_ORIGIN : '') + path
