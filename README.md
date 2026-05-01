# Secure File Encrypter & Uploader

A zero-knowledge, client-side encrypted file storage system with Google authentication.

## Features
- 🔐 **Client-side encryption** (AES-256-GCM with PBKDF2)
- 👤 **Google OAuth authentication** (real Gmail accounts)
- 💾 **Local storage** (IndexedDB - no cloud dependencies)
- 🚫 **Zero-knowledge** - Server never sees passwords or unencrypted files
- 📱 **Responsive, modern UI**
- 🔄 **Persistent storage** - Files survive browser restart

## Live Demo
Simply open `index.html` in any modern browser (Chrome/Firefox/Edge).

## Setup Instructions

### Option 1: Quick Start (Demo Mode)
1. Download all files
2. Open `index.html` in browser
3. Click "Use Demo Account"
4. Start encrypting/uploading files immediately

### Option 2: Google OAuth Setup (For Real Gmail)
1. Get Google OAuth Client ID:
   - Go to [Google Cloud Console](https://console.cloud.google.com/)
   - Create new project → Enable "Google OAuth 2.0 API"
   - Create OAuth credentials (Web application type)
   - Add `http://localhost` to Authorized JavaScript origins
   - Copy your Client ID

2. Configure the app:
   - Open `google-auth.js`
   - Replace `'YOUR_CLIENT_ID_HERE'` with your actual Client ID
   - Save the file

3. Run the app:
   - Open `index.html`
   - Click "Sign in with Google"
   - Use your real Gmail account

## How It Works

### Encryption Process:
1. User selects file + enters password
2. Browser generates random salt (16 bytes) + IV (12 bytes)
3. Password → PBKDF2 (200,000 iterations) → AES-256 key
4. File encrypted with AES-GCM
5. Output: [salt] + [IV] + [ciphertext] = Encrypted blob
6. Encrypted blob stored in browser's IndexedDB

### Decryption Process:
1. Retrieve encrypted blob from IndexedDB
2. Extract salt + IV
3. User enters password → PBKDF2 → AES-256 key
4. Decrypt ciphertext with AES-GCM
5. Download original file

## Security Features
- **Zero-Knowledge Architecture**: All encryption happens in browser
- **AES-256-GCM**: Military-grade authenticated encryption
- **PBKDF2**: 200,000 iterations for key derivation
- **Random Salt & IV**: Unique for each file
- **Password Never Stored**: Passwords never leave the browser
- **Google OAuth**: Secure authentication without storing credentials

## Testing Guide

### Test 1: Basic Functionality
1. Click "Use Demo Account"
2. Select a text file (test.txt)
3. Enter password: `test123`
4. Click "Encrypt & Upload"
5. Click "Refresh List"
6. Click "Download" on your file
7. Enter `test123` → File downloads decrypted

### Test 2: Wrong Password
1. Download same file
2. Enter wrong password (e.g., `wrong123`)
3. Verify error message appears

### Test 3: Persistence Test
1. Upload files
2. Close browser completely
3. Reopen browser → Open `index.html`
4. Verify files still available

### Test 4: Google OAuth Test
1. Configure Google Client ID
2. Click "Sign in with Google"
3. Use real Gmail account
4. Upload/download files
5. Verify files persist

## Project Structure
- `encrypt.js` / `decrypt.js` - Core cryptography using Web Crypto API
- `storage.js` - Local IndexedDB storage manager
- `auth-manager.js` - Authentication system
- `google-auth.js` - Google OAuth integration
- `main.js` - Application logic and UI

## Technical Specifications
- **Encryption**: AES-256-GCM
- **Key Derivation**: PBKDF2-SHA256, 200,000 iterations
- **Salt Size**: 16 bytes (random)
- **IV Size**: 12 bytes (random)
- **Authentication Tag**: 16 bytes (AES-GCM)
- **Storage**: Browser IndexedDB
- **Authentication**: Google OAuth 2.0

## Limitations
- Files only accessible on same browser/computer
- Maximum file size limited by browser memory (~100MB)
- Clearing browser data deletes all files
- If password is lost, file is unrecoverable

## Presentation Points
1. **Problem**: Need for secure, private file storage
2. **Solution**: Zero-knowledge client-side encryption
3. **Architecture**: Browser-based crypto + local storage
4. **Security**: AES-256 + PBKDF2 + Google OAuth
5. **Demo**: Live encryption/decryption demonstration
6. **Future Work**: File sharing, mobile app, cloud sync

## Troubleshooting
- **Login not working**: Check console for errors, use Demo account
- **Upload button disabled**: Select file AND enter password
- **Decryption fails**: Verify correct password, file not corrupted
- **Files not persisting**: Check browser storage settings
- **Google OAuth errors**: Verify Client ID and authorized origins

## Browser Compatibility
- Chrome 60+ ✅
- Firefox 60+ ✅
- Edge 79+ ✅
- Safari 14+ ✅
- Opera 47+ ✅

## License
Educational use - Semester Project