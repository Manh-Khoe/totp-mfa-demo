# TOTP Multi-Factor Authentication (MFA) Security Demo (RFC 6238)

A minimalist interactive demonstration of Time-based One-Time Password (TOTP) Multi-Factor Authentication following **RFC 6238** (30-second time step, 6-digit codes, strict current window). Built with Node.js, Express, `otplib`, and `qrcode`.

## Demo Credentials

- **Username:** `student_vku`
- **Password:** `SecurePass2026!`

## Quick Start

```bash
npm install
node server.js
```

Once running, open `http://localhost:3000` in your browser.

## 4 MFA Test Scenarios

1. **MFA Disabled (Password Only):**
   - Leave MFA disabled and log in with `student_vku` / `SecurePass2026!`.
   - Outcome: `ACCESS GRANTED (Password Only - MFA Disabled)`
2. **MFA Enabled — Missing 2nd Factor:**
   - Enable MFA, enter valid credentials, and leave the OTP field empty.
   - Outcome: `ACCESS DENIED: Missing 2nd Factor (OTP Required)`
3. **MFA Enabled — Invalid or Expired OTP:**
   - Enable MFA, enter valid credentials, and submit an incorrect or expired 6-digit code.
   - Outcome: `ACCESS DENIED: Invalid or Expired TOTP Code`
4. **MFA Enabled — Valid Password + TOTP:**
   - Scan the QR code (or enter the Base32 secret) in an authenticator app, enable MFA, and submit valid credentials with the current 6-digit TOTP code.
   - Outcome: `ACCESS GRANTED: Password + TOTP Verified`
