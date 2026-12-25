const env = process.env;
const missing = ['RESEND_API_KEY', 'GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'GITHUB_CLIENT_ID', 'GITHUB_CLIENT_SECRET', 'MAIL_FROM']
  .filter(key => !env[key]?.trim());
if (missing.length) throw new Error('Missing API settings: ' + missing.join(', '));
if (env.NODE_ENV !== 'production' || env.MAIL_MODE !== 'resend' || env.APP_ORIGIN !== 'https://algoclash.dev') {
  throw new Error('Check NODE_ENV, MAIL_MODE and APP_ORIGIN for the private demo.');
}
