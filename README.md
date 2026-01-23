# Classy

Classy is a modern mobile application that transforms your travel experiences into a vintage, interactive 3D journey. It visualizes your geotagged photos in a retro way and location history.

## 🌟 Features

- **In-App Camera**: Capture your moments with vintage filter directly within the app and have them automatically pinned to your global map.
- **Interactive 3D Globe**: A high-fidelity Earth model featuring:
    - Dynamic Day/Night maps.
    - Volumetric clouds and atmospheric glow.
    - Interactive starfield background.
    - Smooth OrbitControls for exploration.
- **Geographic Markers**: Your journey is represented by glowing pins on the globe, with color-coded markers and density-based scaling.
- **Background Location Tracking**: Automatically track your path with persistent background location updates.
- **Secure Authentication**: Integrated Firebase Authentication with Google Sign-In support.
- **Cross-Platform**: Seamless experience across iOS, Android, and Web.

## 🚀 Tech Stack

- **Framework**: [Expo](https://expo.dev/) (SDK 54) with [React Native](https://reactnative.dev/)
- **Navigation**: [Expo Router](https://docs.expo.dev/router/introduction/) (File-based routing)
- **3D Engine**: [Three.js](https://threejs.org/) via [@react-three/fiber](https://docs.pmnd.rs/react-three-fiber/getting-started/introduction) and [expo-three](https://github.com/expo/expo-three)
- **Backend**: [Firebase](https://firebase.google.com/) (Authentication & Cloud Storage)
- **Location Services**: [expo-location](https://docs.expo.dev/versions/latest/sdk/location/) & [expo-task-manager](https://docs.expo.dev/versions/latest/sdk/task-manager/)
- **Graphics & UI**: 
    - [React Native Reanimated](https://docs.swmansion.com/react-native-reanimated/) for animations.
    - [expo-gl](https://docs.expo.dev/versions/latest/sdk/gl-view/) for high-performance WebGL rendering.
    - [React Native Vision Camera](https://mrousavy.com/react-native-vision-camera/docs/guides) for advanced camera controls.

## 🛠️ Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v18 or newer)
- [npm](https://www.npmjs.com/) or [yarn](https://yarnpkg.com/)
- [Expo Go](https://expo.dev/client) app on your mobile device (for development)

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/yourusername/classy.git
   cd classy
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up environment variables:
   Create a `google-services.json` (Android) and `GoogleService-Info.plist` (iOS) in the root directory with your Firebase configuration.

### Running the App

- **Start Development Server**:
  ```bash
  npm start
  ```
- **Run on Android**:
  ```bash
  npm run android
  ```
- **Run on iOS**:
  ```bash
  npm run ios
  ```
- **Run on Web**:
  ```bash
  npm run web
  ```

## 📂 Project Structure

- `app/`: Expo Router application entry points and screens.
- `assets/`: Images, fonts, and 3D textures for the globe.
- `components/`: Reusable UI components including the `Globe3D` engine.
- `context/`: React Context providers for Auth and File Uploads.
- `services/`: Core logic for Firebase storage and background location tracking.
- `constants/`: Theme colors and global configuration.

## 🛡️ License

This project is private and for internal use only.
