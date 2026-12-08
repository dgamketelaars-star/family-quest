// Copy this file to config.js and fill in your own project values.
// config.js is ignored by Git, so live project details never end up in the repository.
// Uses `self` so the same file works in the page and in the Firebase service worker.
self.APP_CONFIG = {
  supabaseUrl: "https://YOUR-PROJECT-REF.supabase.co",
  supabaseKey: "YOUR_SUPABASE_PUBLISHABLE_KEY",

  firebase: {
    apiKey: "YOUR_FIREBASE_API_KEY",
    authDomain: "YOUR-FIREBASE-PROJECT.firebaseapp.com",
    projectId: "YOUR-FIREBASE-PROJECT",
    storageBucket: "YOUR-FIREBASE-PROJECT.firebasestorage.app",
    messagingSenderId: "YOUR_SENDER_ID",
    appId: "YOUR_FIREBASE_APP_ID"
  },

  // Web Push certificate key from Firebase Console > Project settings > Cloud Messaging
  vapidKey: "YOUR_FIREBASE_VAPID_KEY"
};
