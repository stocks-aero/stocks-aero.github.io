/**
 * Stocks Aero — client-side credential configuration
 *
 * Passwords are stored as SHA-256 hex digests (never store plaintext here).
 *
 * Add users: append an object to `users` with `usernameSha256` and `passwordSha256`.
 * Hash the username and password separately (see below). Each array entry is one
 * allowed sign-in; order does not matter.
 *
 * The top-level `usernameSha256` / `passwordSha256` fields mirror the first user
 * for backward compatibility with older single-user configs and scripts.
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
  passwordSha256: "8db6794ba68e0e9f701bf45474444ac3b0434f3d7967e02ed70dccc2700d3014",
  users: [
    {
      usernameSha256: "8c6976e5b5410415bde908bd4dee15dfb167a9c873fc4bb8a81f6f2ab448a918",
      passwordSha256: "8db6794ba68e0e9f701bf45474444ac3b0434f3d7967e02ed70dccc2700d3014",
    },
    {
      usernameSha256: "a68ba8ac83a54b213faf09cc51ec509a76eaf569289ab244d52aab9f91127281",
      passwordSha256: "2883d0f617f7bf5a7a54e52f0ff2ad204ef02a8f2980ad2a4a9e6bef7fe2582b",
    },
  ],
};