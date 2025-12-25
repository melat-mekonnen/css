import React from 'react'
import './TOTPSetup.css'

const TOTPSetup = ({ otpAuthUrl, username }) => {
  // Generate QR code using a free QR code API
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(otpAuthUrl)}`

  return (
    <div className="totp-setup">
      <h3>🔐 Set Up Two-Factor Authentication (TOTP)</h3>
      <p style={{ marginBottom: '1rem', color: '#666' }}>
        Scan this QR code with an authenticator app to set up TOTP for your account.
      </p>
      
      <div className="qr-container">
        <img src={qrCodeUrl} alt="TOTP QR Code" className="qr-code" />
      </div>

      <div className="totp-instructions">
        <h4>How to set up:</h4>
        <ol>
          <li>Install an authenticator app on your phone:
            <ul>
              <li><strong>Google Authenticator</strong> (iOS/Android)</li>
              <li><strong>Microsoft Authenticator</strong> (iOS/Android)</li>
              <li><strong>Authy</strong> (iOS/Android)</li>
            </ul>
          </li>
          <li>Open the app and tap "Add Account" or "+"</li>
          <li>Scan the QR code above</li>
          <li>The app will generate a 6-digit code</li>
          <li>Use that code when logging in (optional in development mode)</li>
        </ol>
      </div>

      <div className="totp-url" style={{ marginTop: '1rem', padding: '1rem', background: '#f8f9fa', borderRadius: '8px' }}>
        <strong>Manual Entry URL:</strong>
        <p style={{ wordBreak: 'break-all', fontSize: '0.875rem', marginTop: '0.5rem' }}>
          {otpAuthUrl}
        </p>
      </div>

      <p style={{ marginTop: '1rem', color: '#28a745', fontWeight: '600' }}>
        ✓ Note: TOTP is optional in development mode. You can login without it.
      </p>
    </div>
  )
}

export default TOTPSetup








