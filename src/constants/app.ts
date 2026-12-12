/** Per-app identity. Every storage key and the database name derive from this. */
export const APP_CONFIG = {
  name: 'Covered',
  storagePrefix: 'warranty-tracker',
  databaseName: 'warranty-tracker.db',
  accent: {
    light: '#4F46E5',
    lightSoft: '#E0E7FF',
    dark: '#A5B4FC',
    darkSoft: '#23264A',
  },
} as const;
