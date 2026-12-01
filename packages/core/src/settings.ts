/**
 * Where the booking code gets its IDs and credentials.
 *
 * The library never reads `process.env`. The app that uses it calls
 * `configureAppointments` once with a function that returns the current
 * settings; the eve extension passes its mount config this way. The function
 * is called on each read, so settings that are only known after start-up
 * (a mount config, a secret manager) still reach the code that needs them.
 */

export interface GoogleCredentials {
  /** `client_email` from the service account's JSON key. */
  clientEmail?: string;
  /** `private_key` from the same key. Literal `\n` and surrounding quotes are accepted. */
  privateKey?: string;
  /** The whole JSON key on one line, used when `clientEmail` and `privateKey` are both empty. */
  serviceAccountKey?: string;
}

export interface AppointmentSettings {
  /** Service account that reads the shop's Google Sheet and writes to its calendars. */
  google?: GoogleCredentials;
  /**
   * The shop's Google Calendar. Bookings go here when the shop has no staff
   * list; with a staff list it receives a copy of every booking.
   */
  calendarId?: string;
  /** Google Sheet with the shop's data. Empty or `demo` uses the made-up demo clinic. */
  configSheetId?: string;
}

let source: () => AppointmentSettings = () => ({});

/** Sets where the booking code reads its settings from. */
export function configureAppointments(settings: AppointmentSettings | (() => AppointmentSettings)): void {
  source = typeof settings === "function" ? settings : () => settings;
}

/** The current settings. */
export function appointmentSettings(): AppointmentSettings {
  return source();
}
