/**
 * Stocks Aero — client-side credential configuration
 *
 * Passwords are stored as SHA-256 hex digests (never store plaintext here).
 *
 * Default demo login:
 *   Username: admin
 *   Password: StocksAero2026!
 *
 * Generate a new SHA-256 hash (Node.js):
 *   node -e "const c=require('crypto');console.log(c.createHash('sha256').update('YOUR_PASSWORD').digest('hex'))"
 *
 * Generate in browser console:
 *   crypto.subtle.digest('SHA-256', new TextEncoder().encode('YOUR_PASSWORD'))
 *     .then(b => console.log([...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')))
 *
 * Security note: Static GitHub Pages auth is a casual front-door lock only.
 * Anyone can inspect this file or bypass checks in devtools — use real auth for sensitive data.
 */
window.STOCKS_AERO_AUTH = {
  usernameSha256: "8c6976e5b5410415bde908bd4dee15dfb167a9c873fc4bb8a81f6f2ab448a918",
  passwordSha256: "0e0cd6235fd118a29560b6d69310450b200a5466d8505537f7cde5791adb6ced",
};