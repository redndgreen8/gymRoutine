# Firebase Auth & Cloud Firestore Implementation Plan

The goal is to migrate your app's data from isolated Local Storage (which is trapped on a single device) to **Firebase Authentication** and **Cloud Firestore**. This will allow you and your friends to have personal, isolated profiles that instantly sync across all of your devices.

## Proposed Changes

### 1. Install Dependencies
We will install the official Firebase SDK.
- Run `npm install firebase`

### 2. Firebase Configuration
#### [NEW] `src/firebase.js`
- Create a configuration file that initializes the Firebase app, Auth instance, and Firestore database instance using your new project `gym-tracker-red-842`.

### 3. App Architecture & State Management
#### [MODIFY] `src/App.jsx`
- **Authentication State**: We will wrap the app in an authentication listener. The welcome screen will have "Login with Google" and "Continue as Guest" options.
- **Guest Mode (Local Storage)**: If a user selects "Continue as Guest", the app will function exactly as it does now, using `localStorage` for all data. No data will be synced to the cloud.
- **Data Sync Layer**: We will update the `useStorage` hook to become smart:
  - If `currentUser` exists: read/write from Cloud Firestore.
  - If no user (Guest): read/write from `localStorage`.
- **Firestore Data Model**: 
  We will structure the database securely:
  - `users/{uid}/settings` -> Dark mode, session time, active workspace ID.
  - `users/{uid}/logs` -> Workout logs and PRs.
  - `users/{uid}/workspaces` -> Custom workspaces.

### 4. Security Rules
#### [NEW] `firestore.rules`
- Deploy Firestore security rules to ensure that a user can *only* read and write documents that match their own `uid`. This prevents your friends from accidentally overwriting your PRs!

## Open Questions

> [!IMPORTANT]
> Please review the updated plan with Guest Mode and confirm:
> 1. If someone starts as a Guest and later decides to "Login with Google", should we merge their local guest data into their new cloud profile? Or just keep them separate?
> 2. Are you ready for me to start executing this plan?

## Verification Plan

1. I will configure the project and test the build.
2. I will deploy the changes to your Firebase Hosting live URL.
3. You will visit the live URL, test the Google Login, log a set, and then verify that if you open the app in a completely different browser (like Incognito or Safari), your logged set is still there after you sign in!
