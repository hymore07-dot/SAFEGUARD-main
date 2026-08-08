import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  FadeIn,
  FadeOut,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { C } from "@/constants/colors";
import { useApp } from "@/context/AppContext";
import { HomeMap } from "@/components/NativeMapView";

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const {
    currentLocation,
    isTracking,
    isSOSActive,
    route,
    contacts,
    safeZones,
    shakeCount,
    startTracking,
    stopTracking,
    triggerSOS,
    cancelSOS,
    shareLocation,
  } = useApp();

  const mapRef = useRef<any>(null);
  const [mapReady, setMapReady] = useState(false);

  const pulseScale = useSharedValue(1);
  const sosScale = useSharedValue(1);
  const overlayOpacity = useSharedValue(0);

  useEffect(() => {
    pulseScale.value = withRepeat(
      withSequence(
        withTiming(1.15, { duration: 1000 }),
        withTiming(1, { duration: 1000 })
      ),
      -1
    );
  }, []);

  useEffect(() => {
    if (isSOSActive) {
      overlayOpacity.value = withTiming(1, { duration: 300 });
      sosScale.value = withRepeat(
        withSequence(withTiming(1.08, { duration: 400 }), withTiming(1, { duration: 400 })),
        -1
      );
    } else {
      overlayOpacity.value = withTiming(0, { duration: 300 });
      sosScale.value = 1;
    }
  }, [isSOSActive]);

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
    opacity: 1 / pulseScale.value,
  }));

  const sosButtonStyle = useAnimatedStyle(() => ({
    transform: [{ scale: sosScale.value }],
  }));

  const overlayStyle = useAnimatedStyle(() => ({
    opacity: overlayOpacity.value,
  }));

  async function handleTrackingToggle() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (isTracking) {
      stopTracking();
    } else {
      await startTracking();
    }
  }

  const defaultRegion = {
    latitude: 37.7749,
    longitude: -122.4194,
    latitudeDelta: 0.05,
    longitudeDelta: 0.05,
  };

  const mapRegion = currentLocation
    ? { ...currentLocation, latitudeDelta: 0.01, longitudeDelta: 0.01 }
    : defaultRegion;

  const topPadding = Platform.OS === "web" ? 67 : insets.top + 12;
  const bottomPadding = Platform.OS === "web" ? 84 + 34 : insets.bottom + 16;

  return (
    <View style={styles.container}>
      <HomeMap
        mapRef={mapRef}
        initialRegion={mapRegion}
        isTracking={isTracking}
        route={route}
        safeZones={safeZones}
        onReady={() => setMapReady(true)}
      />

      <View style={[styles.overlay, { paddingTop: topPadding }]}>
        <View style={styles.topBar}>
          <View style={styles.appBadge}>
            <Ionicons name="shield-checkmark" size={18} color={C.primary} />
            <Text style={styles.appBadgeText}>Safeguard</Text>
          </View>
          <View style={styles.topActions}>
            <TouchableOpacity
              style={[styles.iconButton, isTracking && styles.iconButtonActive]}
              onPress={handleTrackingToggle}
              activeOpacity={0.8}
            >
              <Ionicons
                name={isTracking ? "location" : "location-outline"}
                size={20}
                color={isTracking ? C.safe : C.textSecondary}
              />
            </TouchableOpacity>
            <TouchableOpacity style={styles.iconButton} onPress={shareLocation} activeOpacity={0.8}>
              <Ionicons name="share" size={20} color={C.textSecondary} />
            </TouchableOpacity>
          </View>
        </View>

        {shakeCount > 0 && (
          <Animated.View entering={FadeIn} exiting={FadeOut} style={styles.shakeBanner}>
            <Ionicons name="warning" size={16} color={C.warning} />
            <Text style={styles.shakeText}>{shakeCount}/3 shakes — keep shaking for SOS</Text>
          </Animated.View>
        )}

        {route.isActive && (
          <Animated.View entering={FadeIn} style={styles.routeBanner}>
            <Ionicons name="navigate" size={16} color={C.safe} />
            <Text style={styles.routeBannerText}>Journey active — monitoring route</Text>
          </Animated.View>
        )}
      </View>

      <View style={[styles.bottomOverlay, { paddingBottom: bottomPadding }]}>
        {isTracking && currentLocation && (
          <View style={styles.locationCard}>
            <View style={styles.locationDot} />
            <Text style={styles.locationText}>
              {currentLocation.latitude.toFixed(5)}, {currentLocation.longitude.toFixed(5)}
            </Text>
          </View>
        )}

        {!isTracking && (
          <View style={styles.trackingPrompt}>
            <Ionicons name="information-circle" size={16} color={C.textMuted} />
            <Text style={styles.trackingPromptText}>Enable tracking to monitor your location</Text>
          </View>
        )}

        <Animated.View style={[styles.sosWrapper, sosButtonStyle]}>
          <Animated.View style={[styles.sosPulseOuter, pulseStyle]} />
          <TouchableOpacity
            style={[styles.sosButton, isSOSActive && styles.sosButtonActive]}
            onPress={() => {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
              triggerSOS();
            }}
            onLongPress={cancelSOS}
            activeOpacity={0.85}
          >
            <Ionicons name="alert-circle" size={36} color="#fff" />
            <Text style={styles.sosText}>SOS</Text>
          </TouchableOpacity>
        </Animated.View>
        <Text style={styles.sosHint}>Hold to cancel</Text>
      </View>

      {isSOSActive && (
        <Animated.View style={[styles.sosOverlay, overlayStyle]} pointerEvents={isSOSActive ? "auto" : "none"}>
          <View style={styles.sosOverlayContent}>
            <Animated.View style={sosButtonStyle}>
              <View style={styles.sosActiveIcon}>
                <Ionicons name="alert-circle" size={64} color="#fff" />
              </View>
            </Animated.View>
            <Text style={styles.sosActiveTitle}>SOS ACTIVATED</Text>
            <Text style={styles.sosActiveSubtitle}>Emergency contacts are being notified with your location</Text>
            {contacts.length > 0 && (
              <View style={styles.sosContactsList}>
                {contacts.map((c) => (
                  <View key={c.id} style={styles.sosContactChip}>
                    <Ionicons name="checkmark-circle" size={16} color={C.safe} />
                    <Text style={styles.sosContactName}>{c.name}</Text>
                  </View>
                ))}
              </View>
            )}
            <TouchableOpacity
              style={styles.cancelSOSButton}
              onPress={cancelSOS}
              activeOpacity={0.85}
            >
              <Text style={styles.cancelSOSText}>Cancel SOS</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.background },
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    gap: 8,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  appBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: C.mapOverlay,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: C.border,
  },
  appBadgeText: {
    color: C.text,
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    letterSpacing: 0.5,
  },
  topActions: {
    flexDirection: "row",
    gap: 8,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: C.mapOverlay,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: C.border,
  },
  iconButtonActive: {
    borderColor: C.safe,
    backgroundColor: "rgba(45, 206, 137, 0.15)",
  },
  shakeBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(245, 166, 35, 0.15)",
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: "rgba(245, 166, 35, 0.4)",
  },
  shakeText: {
    color: C.warning,
    fontFamily: "Inter_500Medium",
    fontSize: 13,
  },
  routeBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(45, 206, 137, 0.15)",
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: "rgba(45, 206, 137, 0.3)",
  },
  routeBannerText: {
    color: C.safe,
    fontFamily: "Inter_500Medium",
    fontSize: 13,
  },
  bottomOverlay: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: "center",
    paddingHorizontal: 24,
    gap: 12,
  },
  locationCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: C.mapOverlay,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: C.border,
  },
  locationDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: C.safe,
  },
  locationText: {
    color: C.textSecondary,
    fontFamily: "Inter_400Regular",
    fontSize: 12,
  },
  trackingPrompt: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  trackingPromptText: {
    color: C.textMuted,
    fontFamily: "Inter_400Regular",
    fontSize: 12,
  },
  sosWrapper: {
    alignItems: "center",
    justifyContent: "center",
    width: 120,
    height: 120,
  },
  sosPulseOuter: {
    position: "absolute",
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: C.sosPulse,
  },
  sosButton: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: C.primary,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: C.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 20,
    elevation: 12,
    gap: 2,
  },
  sosButtonActive: {
    backgroundColor: "#B01F1F",
  },
  sosText: {
    color: "#fff",
    fontFamily: "Inter_700Bold",
    fontSize: 16,
    letterSpacing: 2,
  },
  sosHint: {
    color: C.textMuted,
    fontFamily: "Inter_400Regular",
    fontSize: 11,
    marginTop: -4,
  },
  sosOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(30, 0, 0, 0.96)",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 100,
  },
  sosOverlayContent: {
    alignItems: "center",
    paddingHorizontal: 32,
    gap: 20,
  },
  sosActiveIcon: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: C.primary,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: C.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 30,
    elevation: 20,
  },
  sosActiveTitle: {
    color: C.primary,
    fontFamily: "Inter_700Bold",
    fontSize: 32,
    letterSpacing: 4,
    textAlign: "center",
  },
  sosActiveSubtitle: {
    color: C.textSecondary,
    fontFamily: "Inter_400Regular",
    fontSize: 15,
    textAlign: "center",
    lineHeight: 22,
  },
  sosContactsList: {
    gap: 8,
    width: "100%",
  },
  sosContactChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(45, 206, 137, 0.1)",
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(45, 206, 137, 0.25)",
  },
  sosContactName: {
    color: C.text,
    fontFamily: "Inter_500Medium",
    fontSize: 14,
  },
  cancelSOSButton: {
    backgroundColor: C.surface,
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
    marginTop: 8,
  },
  cancelSOSText: {
    color: C.text,
    fontFamily: "Inter_600SemiBold",
    fontSize: 16,
  },
});
