// This script provides instructions on how to generate
// locally-trusted development certificates for SSL

console.log(`
============================================================
  SSL Certificate Generation for Meta Quest Compatibility
============================================================

To generate locally-trusted SSL certificates, follow these steps:

1. Install mkcert:
   - macOS: brew install mkcert
   - Windows: choco install mkcert
   - Linux: Install from https://github.com/FiloSottile/mkcert

2. Set up mkcert:
   mkcert -install

3. Generate certificates for your local dev server:
   mkdir -p certs
   mkcert -key-file ./certs/key.pem -cert-file ./certs/cert.pem localhost 127.0.0.1 192.168.1.4

4. Update vite.config.js to use these certificates:
   
   import fs from 'fs'
   import path from 'path'

   // Inside the config
   server: {
     https: {
       key: fs.readFileSync(path.resolve(__dirname, 'certs/key.pem')),
       cert: fs.readFileSync(path.resolve(__dirname, 'certs/cert.pem')),
     },
     host: true,
   }

5. Restart your development server

Note: Replace 192.168.1.4 with your actual local IP address.
This will create certificates that are valid for both localhost and your IP.
`); 