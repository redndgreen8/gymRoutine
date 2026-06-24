# Firebase Deployment Plan

The goal is to deploy the Gym Tracker Vite React app to Firebase Hosting so it can be accessed on your Pixel phone (and anywhere else) permanently.

## Proposed Changes

We will use the Firebase CLI to initialize, build, and deploy the application.

### Firebase Configuration
#### [NEW] [firebase.json](file:///Users/red/repos/gymRoutine/firebase.json)
- Configure Firebase Hosting to use the `dist` directory as the public root.
- Set up rewrites to serve `index.html` for all routes (Standard Single Page Application configuration).

#### [NEW] [.firebaserc](file:///Users/red/repos/gymRoutine/.firebaserc)
- This file will be generated automatically to link the local repository to your Firebase project.

### Execution Steps
1. **Login:** I will run `npx -y firebase-tools@latest login --no-localhost` to authenticate you.
2. **Project Setup:** I will create a new Firebase project or use an existing one based on your feedback.
3. **Initialization:** I will generate the configuration files, pointing it to the `dist` directory.
4. **Build the App:** I will run `npm run build` to compile the Vite React app into static files.
5. **Deploy:** I will run `npx -y firebase-tools@latest deploy --only hosting` to push the built app to the live Firebase URL.

## Open Questions

> [!IMPORTANT]
> To proceed, I need to know:
> 1. Do you already have an existing Firebase Project ID you want to use for this, or should I create a completely new one?
> 2. If creating a new one, what do you want to name the project? (e.g. `gym-tracker-red-2026`). Note that Project IDs must be globally unique.

## Verification Plan

1. Verify the `npm run build` succeeds locally without errors.
2. Verify the Firebase deployment outputs a live Hosting URL.
3. Have you open the live URL on your Pixel to confirm it functions perfectly as a PWA.
