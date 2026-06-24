#!/usr/bin/env bash

# Exit immediately if a command exits with a non-zero status
set -e

echo "💪 Building production bundle for PumpIt..."
npm run build

echo "🚀 Deploying to Firebase (Hosting & Firestore Rules)..."
npx -y firebase-tools@latest deploy --only hosting,firestore:rules

echo "✅ Deployment complete! Your app is live."
