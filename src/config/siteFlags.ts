/**
 * Central site operational flags.
 * Toggle MAINTENANCE_MODE to true during planned maintenance windows.
 */
export const SITE_FLAGS = {
  MAINTENANCE_MODE: false,
  MAINTENANCE_TITLE: 'Scheduled maintenance in progress',
  MAINTENANCE_MESSAGE:
    'DigiManagePro is temporarily unavailable while we complete routine updates. Your workspace data remains safe and unchanged.',
  MAINTENANCE_WINDOW_LABEL: 'Expected completion: placeholder window — update before publishing.',
  SUPPORT_EMAIL: 'kharivasan@gmail.com',
  RESPONSE_TIME: 'Typically within 1–2 business days',
  SUPPORT_EMAIL_PLACEHOLDER: 'kharivasan@gmail.com',
  RESPONSE_TIME_PLACEHOLDER: 'Typically within 1–2 business days',
} as const;
