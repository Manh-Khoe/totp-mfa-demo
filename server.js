const express = require('express');
const path = require('path');
const { authenticator } = require('otplib');
const QRCode = require('qrcode');

const app = express();
const PORT = process.env.PORT || 3000;

// Configure RFC 6238 TOTP: 30-second window, 6-digit code, strict current window
authenticator.options = {
  step: 30,
  digits: 6,
  window: 0
};

// Single pre-configured demo user stored in memory
const demoUser = {
  username: 'student_vku',
  password: 'SecurePass2026!',
  secret: authenticator.generateSecret(),
  mfaEnabled: false
};

const ISSUER = 'VKU-InfoSec-MFA';

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

/**
 * GET /api/setup
 * Returns non-sensitive user config, MFA state, Base32 secret, and QR code data URL.
 */
app.get('/api/setup', async (req, res) => {
  try {
    const otpauthUri = authenticator.keyuri(demoUser.username, ISSUER, demoUser.secret);
    const qrCodeDataUrl = await QRCode.toDataURL(otpauthUri, {
      width: 220,
      margin: 2,
      color: {
        dark: '#0f172a',
        light: '#ffffff'
      }
    });

    res.json({
      username: demoUser.username,
      mfaEnabled: demoUser.mfaEnabled,
      secret: demoUser.secret,
      qrCodeDataUrl,
      stepSeconds: 30,
      serverTime: Date.now()
    });
  } catch (err) {
    console.error('Error generating QR code:', err);
    res.status(500).json({ error: 'Failed to generate TOTP setup data' });
  }
});

/**
 * POST /api/mfa/toggle
 * Toggles or sets mfaEnabled on the in-memory demo user.
 */
app.post('/api/mfa/toggle', (req, res) => {
  if (typeof req.body?.enabled === 'boolean') {
    demoUser.mfaEnabled = req.body.enabled;
  } else {
    demoUser.mfaEnabled = !demoUser.mfaEnabled;
  }

  res.json({
    mfaEnabled: demoUser.mfaEnabled
  });
});

/**
 * POST /api/login
 * Authenticates username/password and (when MFA is enabled) verifies the 6-digit TOTP code.
 * Returns exact outcome string and step-by-step server verification logs.
 */
app.post('/api/login', (req, res) => {
  const { username = '', password = '', otp = '' } = req.body || {};
  const logs = [];

  // Step 1: Verify username and password
  if (username !== demoUser.username || password !== demoUser.password) {
    logs.push(`[1] Verifying password for "${username || '(empty)'}"... FAILED (Invalid username or password)`);
    return res.status(401).json({
      granted: false,
      requiresOtp: false,
      outcome: 'ACCESS DENIED: Invalid Username or Password',
      logs
    });
  }

  logs.push('[1] Verifying password... OK');

  // Step 2: Check MFA policy
  logs.push(`[2] Checking MFA policy... ${demoUser.mfaEnabled ? 'ENABLED' : 'DISABLED'}`);

  if (!demoUser.mfaEnabled) {
    return res.json({
      granted: true,
      requiresOtp: false,
      outcome: 'ACCESS GRANTED (Password Only - MFA Disabled)',
      logs
    });
  }

  // Step 3: Check for 2nd factor (TOTP)
  const cleanOtp = String(otp).replace(/\s+/g, '');
  if (!cleanOtp) {
    logs.push('[3] Checking 2nd factor (TOTP)... MISSING');
    return res.status(401).json({
      granted: false,
      requiresOtp: true,
      outcome: 'ACCESS DENIED: Missing 2nd Factor (OTP Required)',
      logs
    });
  }

  // Step 4: Compute expected TOTP from Shared Secret + Current Unix Timestamp & compare
  const nowSec = Math.floor(Date.now() / 1000);
  const timeStep = Math.floor(nowSec / 30);
  logs.push(`[3] Computing expected TOTP from Shared Secret + Current Unix Timestamp (${nowSec}s, T=${timeStep})...`);

  const isValid = authenticator.check(cleanOtp, demoUser.secret);
  logs.push(`[4] Comparing user input (${cleanOtp}) vs expected code -> ${isValid ? 'MATCH' : 'MISMATCH'}`);

  if (isValid) {
    return res.json({
      granted: true,
      requiresOtp: true,
      outcome: 'ACCESS GRANTED: Password + TOTP Verified',
      logs
    });
  }

  return res.status(401).json({
    granted: false,
    requiresOtp: true,
    outcome: 'ACCESS DENIED: Invalid or Expired TOTP Code',
    logs
  });
});

app.listen(PORT, () => {
  console.log(`TOTP MFA Demo server running at http://localhost:${PORT}`);
  console.log(`Demo User: ${demoUser.username} | Secret: ${demoUser.secret}`);
});
