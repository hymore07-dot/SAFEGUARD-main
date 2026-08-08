# SafeRoute – Women Safety App

## Overview
A comprehensive women's safety mobile application built with Expo React Native. The app provides real-time GPS tracking, emergency SOS alerts, route monitoring, and safety zone management.

## Architecture

### Frontend (Expo/React Native)
- **Framework**: Expo SDK with Expo Router for file-based routing
- **State Management**: React Context (AppContext) + AsyncStorage for persistence
- **Navigation**: Tab-based with 5 main tabs + onboarding flow
- **Maps**: react-native-maps@1.18.0 (pinned for Expo Go compatibility)
- **Sensors**: expo-sensors (Accelerometer for shake detection)
- **Location**: expo-location (GPS tracking)
- **Audio**: expo-av (emergency audio recording)

### Backend (Express)
- Simple Express server on port 5000
- Serves landing page and static assets
- No database required — all data stored locally via AsyncStorage

## Key Features
1. **Onboarding** - Multi-step setup: name, home address, emergency contacts
2. **Home Screen** - Full-screen dark map with SOS button (pulse animation), live tracking toggle
3. **Route Planning** - Start/destination geocoding, route visualization, 100m deviation alerts
4. **Emergency Contacts** - Add/edit/delete contacts, one-tap call/SMS
5. **Safety Map** - Mark safe/unsafe zones with configurable radius, alerts when entering unsafe zones
6. **SOS System** - Large SOS button, shake detection (3 shakes), auto-alerts with GPS link
7. **Settings** - Profile edit, tracking toggle, data reset

## File Structure
```
app/
  _layout.tsx         - Root layout with AppProvider
  onboarding.tsx      - Multi-step onboarding flow
  (tabs)/
    _layout.tsx       - Tab bar (NativeTabs on iOS 26+, Classic on others)
    index.tsx         - Home screen (map + SOS)
    route.tsx         - Route planning screen
    contacts.tsx      - Emergency contacts management
    safety.tsx        - Safety zones map
    settings.tsx      - App settings and profile
context/
  AppContext.tsx      - Global state: location, SOS, route, contacts, zones
constants/
  colors.ts           - Dark navy + safety red theme
```

## Theme
- **Background**: #0A1628 (deep navy)
- **Primary/SOS**: #E02D2D (safety red)
- **Safe zones**: #2DCE89 (green)
- **Warning**: #F5A623 (amber)
- Font: Inter (all weights)

## Dev Notes
- react-native-maps is NOT in plugins array (would crash Expo Go)
- Shake detection disabled on web (Platform.OS check)
- Maps gracefully degrade to placeholder on web
- Both workflows must be running: Start Backend (port 5000) + Start Frontend (port 8081)
