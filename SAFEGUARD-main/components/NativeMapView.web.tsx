import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { C } from "@/constants/colors";
import type { SafeZone } from "@/context/AppContext";

interface RouteState {
  startLocation: { latitude: number; longitude: number } | null;
  endLocation: { latitude: number; longitude: number } | null;
  isActive: boolean;
}

interface HomeMapProps {
  mapRef: React.RefObject<any>;
  initialRegion: any;
  isTracking: boolean;
  route: RouteState;
  safeZones: SafeZone[];
  onReady: () => void;
}

export function HomeMap({ isTracking }: HomeMapProps) {
  return (
    <View style={styles.fallback}>
      <Ionicons name="map" size={64} color={C.border} />
      <Text style={styles.text}>Map available on device</Text>
      <Text style={styles.subText}>Scan QR code with Expo Go to use map features</Text>
    </View>
  );
}

interface RouteMapProps {
  mapRef: React.RefObject<any>;
  initialRegion: any;
  route: RouteState;
}

export function RouteMap({ route }: RouteMapProps) {
  return (
    <View style={styles.fallback}>
      <Ionicons name="navigate" size={48} color={C.border} />
      <Text style={styles.text}>Route map available on device</Text>
      {route.isActive && (
        <View style={styles.activeIndicator}>
          <Ionicons name="navigate" size={14} color={C.safe} />
          <Text style={styles.activeText}>Journey active</Text>
        </View>
      )}
    </View>
  );
}

interface SafetyMapProps {
  mapRef: React.RefObject<any>;
  initialRegion: any;
  safeZones: SafeZone[];
  emergencyServices: any[];
  pendingLocation: { latitude: number; longitude: number } | null;
  onPress: (event: any) => void;
}

export function SafetyMap({ safeZones, onPress }: SafetyMapProps) {
  return (
    <View style={styles.fallback}>
      <Ionicons name="map" size={48} color={C.border} />
      <Text style={styles.text}>Safety map available on device</Text>
      <Text style={styles.subText}>{safeZones.length} zone{safeZones.length !== 1 ? "s" : ""} marked</Text>
      <TouchableOpacity
        style={styles.addBtn}
        onPress={() => onPress({ nativeEvent: { coordinate: { latitude: 37.7749, longitude: -122.4194 } } })}
        activeOpacity={0.85}
      >
        <Ionicons name="add" size={18} color="#fff" />
        <Text style={styles.addBtnText}>Add Zone</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  fallback: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: C.surface,
    gap: 10,
    padding: 24,
  },
  text: {
    color: C.textMuted,
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    textAlign: "center",
  },
  subText: {
    color: C.textMuted,
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    textAlign: "center",
  },
  activeIndicator: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(45, 206, 137, 0.15)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    marginTop: 4,
  },
  activeText: {
    color: C.safe,
    fontFamily: "Inter_500Medium",
    fontSize: 13,
  },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: C.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 8,
  },
  addBtnText: {
    color: "#fff",
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
  },
});
