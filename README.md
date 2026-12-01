# AMANAH — Institution Management System

A native Android application for managing educational institutions, including student records, classes, examinations, results, attendance, teachers, and institutional accounts.

## Project

- Android: Kotlin + Jetpack Compose + Material 3
- Architecture: MVVM
- Local storage: Room
- Preferences: DataStore
- Cloud services: Firebase Authentication and Cloud Firestore
- PDF: Android PDF generation / printing
- Security: Android BiometricPrompt

## Open in Android Studio

1. Install the latest stable Android Studio.
2. Clone or download this repository.
3. Open the repository root folder in Android Studio.
4. Allow Gradle sync to complete.
5. Run the app on an emulator or Android device.

## Firebase setup

Firebase configuration is intentionally not committed to this repository.

1. Create or select your own Firebase project.
2. Register the Android app using the application ID shown in `app/build.gradle.kts`.
3. Download the Firebase Android configuration file named `google-services.json`.
4. Place it at `app/google-services.json` on your local machine. This file is ignored by Git.
5. Enable the Firebase products used by the app, including Authentication and Cloud Firestore.
6. Configure Google sign-in and add the SHA-1/SHA-256 fingerprints for your own debug and release signing certificates.
7. Review and deploy `firestore.rules` to your Firebase project.
8. Ensure the Firestore database ID in `app/src/main/res/values/firebase_applet_config.xml` matches the database you created. The repository uses `(default)` as a neutral starting value.

Do not commit service-account JSON files, private keys, signing keystores, passwords, or other credentials. Firebase Android API keys are client configuration values, not server secrets, but they should still be restricted appropriately in Google Cloud Console.

## Firebase security rules

`firestore.rules` contains owner-scoped access rules for the app's user data. Review the rules against the current data model before deploying. Run the included Firestore rules tests with the Firebase Emulator Suite and the dependencies listed in your local test setup.

Never use production student or teacher personal information in test data.

## Build notes

- `app/google-services.json` is required for a fully configured Firebase build and runtime.
- Without your own Firebase configuration, Google sign-in and cloud features will not be fully functional.
- Configure signing credentials locally through environment variables or Android Studio. Never upload signing keys or passwords.
- The app may need further configuration and testing against your Firebase project before production release.

## Developer

**Developer:** Abu Said  
**Brand:** Said Developer  
**GitHub:** https://github.com/saiddeveloper660

---

This repository is provided as source code. Review functionality, privacy, security rules, and legal requirements before deploying it for real institutions or storing real student records.
