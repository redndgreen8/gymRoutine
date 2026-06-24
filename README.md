# PumpIt — Gym Tracker

PumpIt (formerly LIFTS) is a highly customizable periodized gym tracking Progressive Web App (PWA). Designed with a premium, sleek user interface, it provides everything you need to optimize your workouts—from tracking PRs and managing rest timers, to prehab routines and cross-device cloud syncing.

## Features

- **Flexible Periodization**: Fully customizable workspace structure allowing you to select your current phase (Hypertrophy, Strength, Power, HIT, Rest, Peak) and pick between a 3-day or 5-day cycle per week.
- **Smart Workout Logging**: 
  - Log your sets with weight and reps, featuring progressive overload nudges.
  - Automatically tracks Personal Records (PRs) and provides historical context for each lift.
  - Interactive set completion checklist to guide you through your routine.
- **Comprehensive Session Flow**:
  - Integrated Rest Timer with quick presets.
  - Dedicated Stopwatch and Interval Timer for cardio and filler days.
  - A post-workout Session Summary screen summarizing volume, PRs hit, and phase-specific cues.
- **Prehab & Nutrition**: 
  - Built-in dynamic warm-up and post-session stretching protocols with visual GIF guides.
  - Specific joint prehab routines and targeted nutrition timing guidance depending on your training phase.
- **Cloud Sync & Cross-Device Persistence (Firebase)**: 
  - Log in with Google to securely store your data in Cloud Firestore.
  - Seamlessly sync your workout logs, custom routines, and PRs across multiple devices in real-time.
- **Guest Mode (Offline Support)**: 
  - Prefer not to log in? Use the app entirely offline with local storage. 
  - You can log in at any time to automatically merge your local data into the cloud.
- **Responsive & Premium Design**: Mobile-first PWA with dynamic interactions, dark/light mode toggle, morning/evening session toggles, and a polished UI.

## Tech Stack

- **Frontend**: React (Vite)
- **State Management**: React Hooks with custom `useStorage` implementation for dual Local/Cloud syncing.
- **Backend/Database**: Firebase Cloud Firestore
- **Authentication**: Firebase Authentication (Google Provider)
- **Hosting**: Firebase Hosting

## Getting Started

### Prerequisites
Make sure you have [Node.js](https://nodejs.org/) installed on your machine. 

### Installation
1. Clone the repository:
   ```bash
   git clone https://github.com/yourusername/gymRoutine.git
   cd gymRoutine
   ```
2. Install dependencies:
   ```bash
   npm install
   ```

### Local Development
To run the development server:
```bash
npm run dev
```
Open your browser and navigate to `http://localhost:5173`.

### Firebase Configuration
If you're deploying your own instance:
1. Create a project in the [Firebase Console](https://console.firebase.google.com/).
2. Enable **Firestore Database** and set up your security rules based on `firestore.rules`.
3. Enable **Authentication** and add the **Google** sign-in provider.
4. Update `src/firebase.js` with your specific project configuration.

### Building & Deploying
To create an optimized production build and deploy to Firebase Hosting:
```bash
npm run build
npx firebase deploy
```

## Contributing
Feel free to open issues or submit pull requests if you have suggestions for improvements!

## License
MIT License
