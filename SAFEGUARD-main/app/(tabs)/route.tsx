import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Platform,
  Alert,
  KeyboardAvoidingView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import Animated, { FadeIn } from "react-native-reanimated";
import * as Location from "expo-location";
import * as Haptics from "expo-haptics";
import { C } from "@/constants/colors";
import { useApp } from "@/context/AppContext";
import { RouteMap } from "@/components/NativeMapView";

export default function RouteScreen() {
  const insets = useSafeAreaInsets();
  const {
    route,
    currentLocation,
    isTracking,
    startJourney,
    stopJourney,
    startTracking,
  } = useApp();

  const [startInput, setStartInput] = useState("");
  const [endInput, setEndInput] = useState("");
  const [isGeocoding, setIsGeocoding] = useState(false);
  const mapRef = useRef<any>(null);

  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const bottomPadding = Platform.OS === "web" ? 84 + 34 : insets.bottom;

  useEffect(() => {
    if (route.isActive) {
      setStartInput(route.startAddress);
      setEndInput(route.endAddress);
    }
  }, []);

  async function geocodeAddress(address: string): Promise<{ latitude: number; longitude: number } | null> {
    try {
      const results = await Location.geocodeAsync(address);
      if (results.length > 0) {
        return { latitude: results[0].latitude, longitude: results[0].longitude };
      }
      return null;
    } catch {
      return null;
    }
  }

  async function handleStartJourney() {
    if (!startInput.trim() || !endInput.trim()) {
      Alert.alert("Required", "Please enter both start and destination addresses.");
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsGeocoding(true);

    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission Required", "Location access is needed for route tracking.");
      setIsGeocoding(false);
      return;
    }

    let startLoc: { latitude: number; longitude: number } | null = null;

    if (startInput.toLowerCase() === "current location" || startInput.toLowerCase() === "my location") {
      startLoc = currentLocation;
      if (!startLoc) {
        const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
        startLoc = { latitude: loc.coords.latitude, longitude: loc.coords.longitude };
      }
    } else {
      startLoc = await geocodeAddress(startInput);
    }

    const endLoc = await geocodeAddress(endInput);

    setIsGeocoding(false);

    if (!startLoc) {
      Alert.alert("Not Found", `Could not find location for: "${startInput}"`);
      return;
    }
    if (!endLoc) {
      Alert.alert("Not Found", `Could not find location for: "${endInput}"`);
      return;
    }

    if (!isTracking) await startTracking();
    startJourney(startInput, startLoc, endInput, endLoc);

    if (mapRef.current?.fitToCoordinates) {
      mapRef.current.fitToCoordinates([startLoc, endLoc], {
        edgePadding: { top: 60, right: 40, bottom: 60, left: 40 },
        animated: true,
      });
    }
  }

  function handleStopJourney() {
    Alert.alert("End Journey", "Are you sure you want to end this journey?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "End Journey",
        style: "destructive",
        onPress: () => {
          stopJourney();
          setStartInput("");
          setEndInput("");
        },
      },
    ]);
  }

  function useCurrentLocation() {
    setStartInput("Current Location");
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }

  const journeyDuration = route.isActive && route.startedAt
    ? Math.floor((Date.now() - route.startedAt) / 60000)
    : 0;

  const defaultRegion = currentLocation
    ? { ...currentLocation, latitudeDelta: 0.05, longitudeDelta: 0.05 }
    : { latitude: 37.7749, longitude: -122.4194, latitudeDelta: 0.05, longitudeDelta: 0.05 };

  return (
    <View style={styles.container}>
      <RouteMap
        mapRef={mapRef}
        initialRegion={defaultRegion}
        route={route}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.keyboardView}
        pointerEvents="box-none"
      >
        <View style={[styles.panel, { marginTop: topPadding + 12 }]}>
          <View style={styles.panelHeader}>
            <Ionicons name="navigate" size={20} color={C.primary} />
            <Text style={styles.panelTitle}>Plan Route</Text>
          </View>

          <View style={styles.routeInputs}>
            <View style={styles.inputRow}>
              <View style={[styles.dot, { backgroundColor: C.safe }]} />
              <TextInput
                style={styles.input}
                value={startInput}
                onChangeText={setStartInput}
                placeholder="Starting point"
                placeholderTextColor={C.textMuted}
                editable={!route.isActive}
              />
              {!route.isActive && (
                <TouchableOpacity onPress={useCurrentLocation} style={styles.locationBtn}>
                  <Ionicons name="locate" size={18} color={C.primary} />
                </TouchableOpacity>
              )}
            </View>
            <View style={styles.routeLine} />
            <View style={styles.inputRow}>
              <View style={[styles.dot, { backgroundColor: C.primary }]} />
              <TextInput
                style={styles.input}
                value={endInput}
                onChangeText={setEndInput}
                placeholder="Destination"
                placeholderTextColor={C.textMuted}
                editable={!route.isActive}
              />
            </View>
          </View>

          {route.isActive ? (
            <Animated.View entering={FadeIn} style={styles.journeyActive}>
              <View style={styles.journeyStats}>
                <View style={styles.statItem}>
                  <Ionicons name="time" size={16} color={C.safe} />
                  <Text style={styles.statLabel}>Duration</Text>
                  <Text style={styles.statValue}>{journeyDuration}m</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statItem}>
                  <Ionicons name="navigate" size={16} color={C.safe} />
                  <Text style={styles.statLabel}>Status</Text>
                  <Text style={[styles.statValue, { color: C.safe }]}>Active</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statItem}>
                  <Ionicons name="alert-circle" size={16} color={route.deviationWarned ? C.warning : C.textMuted} />
                  <Text style={styles.statLabel}>Deviation</Text>
                  <Text style={[styles.statValue, { color: route.deviationWarned ? C.warning : C.safe }]}>
                    {route.deviationWarned ? "Alert" : "Clear"}
                  </Text>
                </View>
              </View>
              <TouchableOpacity style={styles.stopButton} onPress={handleStopJourney} activeOpacity={0.85}>
                <Ionicons name="stop-circle" size={20} color="#fff" />
                <Text style={styles.stopButtonText}>End Journey</Text>
              </TouchableOpacity>
            </Animated.View>
          ) : (
            <TouchableOpacity
              style={[styles.startButton, isGeocoding && styles.startButtonLoading]}
              onPress={handleStartJourney}
              activeOpacity={0.85}
              disabled={isGeocoding}
            >
              <Ionicons name={isGeocoding ? "hourglass" : "play-circle"} size={20} color="#fff" />
              <Text style={styles.startButtonText}>
                {isGeocoding ? "Planning route..." : "Start Journey"}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {route.isActive && (
          <View style={[styles.deviationInfo, { marginBottom: bottomPadding + 16 }]}>
            <Ionicons name="information-circle" size={14} color={C.textMuted} />
            <Text style={styles.deviationText}>You'll be alerted if you deviate more than 100m from your route</Text>
          </View>
        )}
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.background },
  keyboardView: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "flex-start",
    pointerEvents: "box-none",
  },
  panel: {
    backgroundColor: C.mapOverlay,
    marginHorizontal: 16,
    borderRadius: 20,
    padding: 16,
    gap: 16,
    borderWidth: 1,
    borderColor: C.border,
  },
  panelHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  panelTitle: {
    color: C.text,
    fontFamily: "Inter_700Bold",
    fontSize: 18,
    letterSpacing: -0.3,
  },
  routeInputs: { gap: 0 },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 4,
  },
  dot: { width: 10, height: 10, borderRadius: 5 },
  input: {
    flex: 1,
    color: C.text,
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: C.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: C.border,
  },
  locationBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(224, 45, 45, 0.15)",
  },
  routeLine: {
    width: 2,
    height: 12,
    backgroundColor: C.border,
    marginLeft: 4,
    marginVertical: 2,
  },
  startButton: {
    backgroundColor: C.primary,
    borderRadius: 12,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  startButtonLoading: { backgroundColor: C.textMuted },
  startButtonText: {
    color: "#fff",
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
  },
  journeyActive: { gap: 12 },
  journeyStats: {
    flexDirection: "row",
    backgroundColor: C.surface,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: "center",
    justifyContent: "space-around",
  },
  statItem: { alignItems: "center", gap: 4 },
  statLabel: {
    color: C.textMuted,
    fontFamily: "Inter_400Regular",
    fontSize: 11,
  },
  statValue: {
    color: C.text,
    fontFamily: "Inter_700Bold",
    fontSize: 14,
  },
  statDivider: { width: 1, height: 32, backgroundColor: C.border },
  stopButton: {
    backgroundColor: C.surface,
    borderRadius: 12,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: C.primary,
  },
  stopButtonText: {
    color: C.primary,
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
  },
  deviationInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 20,
    marginTop: 8,
  },
  deviationText: {
    color: C.textMuted,
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    flex: 1,
  },
});
