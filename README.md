# PW Fund

A secure React app for team fund collections with phone authentication, admin-only edits, and Firestore-backed cloud storage.

## Features

- **Firebase Phone Auth**: Secure login using SMS OTP
- **Admin-only Edit Access**: Only your configured admin phone can update members, settings, and payments
- **Firestore Persistence**: Cloud storage for members, payments, settings, and history
- **WhatsApp Reminders**: Send payment links directly to team members
- **UPI Payments**: Auto-filled UPI deep links for easy collection
- **Dashboard**: Track paid vs pending members with progress visualization
- **QR Code**: Generate a payment QR code for sharing

## Tech Stack

- React 18
- Vite
- Firebase Auth and Firestore

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Copy the example env file:
   ```bash
   cp .env.example .env
   ```

3. Fill in your Firebase configuration values in `.env`.

4. Set your admin phone number in `.env`:
   ```bash
   VITE_ADMIN_PHONE=+911234567890
   ```

5. Start the development server:
   ```bash
   npm run dev
   ```

6. Build for production:
   ```bash
   npm run build
   ```

## Firebase Environment Variables

The app expects the following variables:

- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`
- `VITE_ADMIN_PHONE`

## Deployment

Deploy with Vercel or any static hosting provider that supports Vite. Add the same `VITE_*` variables to your hosting environment.

## Usage

### Sign In
- Sign in using your phone number and the SMS OTP.
- Admin controls unlock only for the configured admin phone number.

### Team Management
- Add, edit, and remove members.
- Mark payments as paid or unpaid.
- Send WhatsApp reminders for pending collections.

### History and Settings
- View transaction history by month.
- Clear history and month-specific payments.
- Update UPI ID, payee name, and monthly collection amount.
