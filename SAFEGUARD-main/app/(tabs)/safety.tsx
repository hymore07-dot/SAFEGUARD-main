import React, { useState, useRef, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Modal,
  Alert,
  Platform,
  Linking,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import Animated, { FadeInDown } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { C } from "@/constants/colors";
import { useApp, SafeZone } from "@/context/AppContext";
import { SafetyMap } from "@/components/NativeMapView";
import {
  fetchNearbyServices,
  formatDistance,
  getServiceColor,
  getServiceIcon,
  getServiceLabel,
  type EmergencyService,
  type ServiceType,
} from "@/lib/nearbyServices";

type BottomTab = "zones" | "nearby";
type ServiceFilter = "all" | ServiceType;

export default function SafetyScreen() {
  const insets = useSafeAreaInsets();
  const { safeZones, addSafeZone, deleteSafeZone, currentLocation } = useApp();
  const [showModal, setShowModal] = useState(false);
  const [zoneName, setZoneName] = useState("");
  const [zoneType, setZoneType] = useState<"safe" | "unsafe">("safe");
  const [zoneRadius, setZoneRadius] = useState("200");
  const [pendingLocation, setPendingLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const mapRef = useRef<any>(null);

  const [bottomTab, setBottomTab] = useState<BottomTab>("zones");
  const [services, setServices] = useState<EmergencyService[]>([]);
  const [loadingServices, setLoadingServices] = useState(false);
  const [serviceFilter, setServiceFilter] = useState<ServiceFilter>("all");
  const [servicesFetched, setServicesFetched] = useState(false);

  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const bottomPadding = Platform.OS === "web" ? 84 + 34 : insets.bottom;

  function handleMapPress(event: any) {
    const coord = event.nativeEvent?.coordinate || event.coordinate || { latitude: 37.7749, longitude: -122.4194 };
    setPendingLocation(coord);
    setZoneName("");
    setZoneType("safe");
    setZoneRadius("200");
    setShowModal(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }

  function handleSaveZone() {
    if (!zoneName.trim()) {
      Alert.alert("Required", "Please enter a name for this zone.");
      return;
    }
    if (!pendingLocation) {
      Alert.alert("Error", "No location selected.");
      return;
    }
    const radius = parseInt(zoneRadius) || 200;
    addSafeZone({
      name: zoneName.trim(),
      latitude: pendingLocation.latitude,
      longitude: pendingLocation.longitude,
      radius: Math.max(50, Math.min(1000, radius)),
      type: zoneType,
    });
    setShowModal(false);
    setPendingLocation(null);
  }

  function handleDeleteZone(zone: SafeZone) {
    Alert.alert("Remove Zone", `Remove "${zone.name}" from safety zones?`, [
      { text: "Cancel", style: "cancel" },
      { text: "Remove", style: "destructive", onPress: () => deleteSafeZone(zone.id) },
    ]);
  }

  const loadNearbyServices = useCallback(async () => {
    if (!currentLocation) {
      Alert.alert("Location Required", "Enable location tracking to find nearby services.");
      return;
    }
    setLoadingServices(true);
    try {
      const results = await fetchNearbyServices(currentLocation.latitude, currentLocation.longitude, 5000);
      setServices(results);
      setServicesFetched(true);
    } catch (e) {
      Alert.alert("Error", "Could not load nearby services. Please check your connection and try again.");
    } finally {
      setLoadingServices(false);
    }
  }, [currentLocation]);

  function handleTabPress(tab: BottomTab) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setBottomTab(tab);
    if (tab === "nearby" && !servicesFetched && !loadingServices) {
      loadNearbyServices();
    }
  }

  function handleCallService(svc: EmergencyService) {
    if (!svc.phone) {
      Alert.alert("No Phone Number", `No phone number listed for ${svc.name}.`);
      return;
    }
    const url = `tel:${svc.phone.replace(/\s/g, "")}`;
    Linking.openURL(url);
  }

  const filteredServices = serviceFilter === "all"
    ? services
    : services.filter((s) => s.type === serviceFilter);

  const defaultRegion = currentLocation
    ? { ...currentLocation, latitudeDelta: 0.05, longitudeDelta: 0.05 }
    : { latitude: 37.7749, longitude: -122.4194, latitudeDelta: 0.05, longitudeDelta: 0.05 };

  const visibleServices = bottomTab === "nearby" ? services : [];

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: topPadding + 16 }]}>
        <View>
          <Text style={styles.title}>Safety Map</Text>
          <Text style={styles.subtitle}>Tap on map to mark zones</Text>
        </View>
        <View style={styles.legend}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: C.safe }]} />
            <Text style={styles.legendText}>Safe</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: C.primary }]} />
            <Text style={styles.legendText}>Unsafe</Text>
          </View>
        </View>
      </View>

      <View style={styles.mapContainer}>
        <SafetyMap
          mapRef={mapRef}
          initialRegion={defaultRegion}
          safeZones={safeZones}
          emergencyServices={visibleServices}
          pendingLocation={pendingLocation}
          onPress={handleMapPress}
        />
      </View>

      <View style={[styles.bottomPanel, { paddingBottom: bottomPadding + 8 }]}>
        <View style={styles.tabBar}>
          <TouchableOpacity
            style={[styles.tabBtn, bottomTab === "zones" && styles.tabBtnActive]}
            onPress={() => handleTabPress("zones")}
            activeOpacity={0.8}
          >
            <Ionicons
              name="shield-checkmark"
              size={14}
              color={bottomTab === "zones" ? C.text : C.textMuted}
            />
            <Text style={[styles.tabBtnText, bottomTab === "zones" && styles.tabBtnTextActive]}>
              My Zones
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tabBtn, bottomTab === "nearby" && styles.tabBtnActive]}
            onPress={() => handleTabPress("nearby")}
            activeOpacity={0.8}
          >
            <Ionicons
              name="business"
              size={14}
              color={bottomTab === "nearby" ? C.text : C.textMuted}
            />
            <Text style={[styles.tabBtnText, bottomTab === "nearby" && styles.tabBtnTextActive]}>
              Nearby Help
            </Text>
          </TouchableOpacity>
        </View>

        {bottomTab === "zones" && (
          <>
            <Text style={styles.panelLabel}>
              {safeZones.length} zone{safeZones.length !== 1 ? "s" : ""} marked
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.zonesScroll}>
              {safeZones.length === 0 ? (
                <View style={styles.emptyRow}>
                  <Ionicons name="map-outline" size={20} color={C.textMuted} />
                  <Text style={styles.emptyText}>No zones yet — tap on map to add</Text>
                </View>
              ) : (
                safeZones.map((zone, i) => (
                  <Animated.View key={zone.id} entering={FadeInDown.duration(250).delay(i * 50)}>
                    <ZoneChip zone={zone} onDelete={() => handleDeleteZone(zone)} />
                  </Animated.View>
                ))
              )}
            </ScrollView>
          </>
        )}

        {bottomTab === "nearby" && (
          <>
            <View style={styles.nearbyHeader}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
                {(["all", "police", "hospital", "fire_station"] as ServiceFilter[]).map((f) => (
                  <TouchableOpacity
                    key={f}
                    style={[styles.filterChip, serviceFilter === f && styles.filterChipActive]}
                    onPress={() => { setServiceFilter(f); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
                    activeOpacity={0.8}
                  >
                    {f !== "all" && (
                      <View style={[styles.filterDot, { backgroundColor: getServiceColor(f) }]} />
                    )}
                    <Text style={[styles.filterChipText, serviceFilter === f && styles.filterChipTextActive]}>
                      {f === "all" ? "All" : getServiceLabel(f)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              <TouchableOpacity
                style={styles.refreshBtn}
                onPress={loadNearbyServices}
                disabled={loadingServices}
                activeOpacity={0.8}
              >
                <Ionicons name="refresh" size={16} color={loadingServices ? C.textMuted : C.textSecondary} />
              </TouchableOpacity>
            </View>

            {loadingServices ? (
              <View style={styles.loadingRow}>
                <ActivityIndicator size="small" color={C.primary} />
                <Text style={styles.loadingText}>Searching nearby...</Text>
              </View>
            ) : !servicesFetched ? (
              <View style={styles.emptyRow}>
                <Ionicons name="location-outline" size={20} color={C.textMuted} />
                <Text style={styles.emptyText}>Tap refresh to find nearby emergency services</Text>
              </View>
            ) : filteredServices.length === 0 ? (
              <View style={styles.emptyRow}>
                <Ionicons name="search-outline" size={20} color={C.textMuted} />
                <Text style={styles.emptyText}>No services found nearby</Text>
              </View>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.zonesScroll}>
                {filteredServices.map((svc, i) => (
                  <Animated.View key={svc.id} entering={FadeInDown.duration(250).delay(i * 40)}>
                    <ServiceCard svc={svc} onCall={() => handleCallService(svc)} />
                  </Animated.View>
                ))}
              </ScrollView>
            )}
          </>
        )}
      </View>

      <Modal
        visible={showModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { paddingBottom: insets.bottom + 24 }]}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Mark Zone</Text>

            <View style={styles.typeSelector}>
              <TouchableOpacity
                style={[styles.typeBtn, zoneType === "safe" && styles.typeBtnSafeActive]}
                onPress={() => { setZoneType("safe"); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
                activeOpacity={0.8}
              >
                <Ionicons name="shield-checkmark" size={18} color={zoneType === "safe" ? C.safe : C.textMuted} />
                <Text style={[styles.typeBtnText, zoneType === "safe" && { color: C.safe }]}>Safe Zone</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.typeBtn, zoneType === "unsafe" && styles.typeBtnUnsafeActive]}
                onPress={() => { setZoneType("unsafe"); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
                activeOpacity={0.8}
              >
                <Ionicons name="warning" size={18} color={zoneType === "unsafe" ? C.primary : C.textMuted} />
                <Text style={[styles.typeBtnText, zoneType === "unsafe" && { color: C.primary }]}>Unsafe Zone</Text>
              </TouchableOpacity>
            </View>

            <TextInput
              style={styles.input}
              value={zoneName}
              onChangeText={setZoneName}
              placeholder="Zone name (e.g. Home, Park)"
              placeholderTextColor={C.textMuted}
              autoCapitalize="words"
              autoFocus
            />

            <View style={styles.radiusRow}>
              <Text style={styles.radiusLabel}>Alert radius:</Text>
              <TextInput
                style={styles.radiusInput}
                value={zoneRadius}
                onChangeText={setZoneRadius}
                keyboardType="numeric"
                placeholder="200"
                placeholderTextColor={C.textMuted}
              />
              <Text style={styles.radiusUnit}>meters</Text>
            </View>

            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowModal(false)} activeOpacity={0.8}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleSaveZone} activeOpacity={0.85}>
                <Text style={styles.saveBtnText}>Save Zone</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function ZoneChip({ zone, onDelete }: { zone: SafeZone; onDelete: () => void }) {
  const isSafe = zone.type === "safe";
  return (
    <View style={[styles.zoneChip, { borderColor: isSafe ? "rgba(45,206,137,0.3)" : "rgba(224,45,45,0.3)" }]}>
      <Ionicons name={isSafe ? "shield-checkmark" : "warning"} size={14} color={isSafe ? C.safe : C.primary} />
      <View style={{ flex: 1 }}>
        <Text style={styles.zoneChipName}>{zone.name}</Text>
        <Text style={styles.zoneChipRadius}>{zone.radius}m radius</Text>
      </View>
      <TouchableOpacity onPress={onDelete} activeOpacity={0.8}>
        <Ionicons name="close-circle" size={18} color={C.textMuted} />
      </TouchableOpacity>
    </View>
  );
}

function ServiceCard({ svc, onCall }: { svc: EmergencyService; onCall: () => void }) {
  const color = getServiceColor(svc.type);
  const icon = getServiceIcon(svc.type);
  const label = getServiceLabel(svc.type);
  return (
    <View style={[styles.serviceCard, { borderColor: `${color}40` }]}>
      <View style={[styles.serviceIconBadge, { backgroundColor: `${color}22` }]}>
        <Ionicons name={icon as any} size={18} color={color} />
      </View>
      <View style={styles.serviceInfo}>
        <Text style={styles.serviceName} numberOfLines={1}>{svc.name}</Text>
        <Text style={styles.serviceMeta}>{label} · {formatDistance(svc.distance)}</Text>
        {svc.phone && (
          <Text style={styles.servicePhone} numberOfLines={1}>{svc.phone}</Text>
        )}
      </View>
      <TouchableOpacity
        style={[styles.callBtn, { backgroundColor: `${color}22`, borderColor: `${color}60` }]}
        onPress={onCall}
        activeOpacity={0.8}
      >
        <Ionicons name="call" size={16} color={color} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.background },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 12,
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    backgroundColor: "rgba(10, 22, 40, 0.9)",
  },
  title: {
    color: C.text,
    fontFamily: "Inter_700Bold",
    fontSize: 22,
    letterSpacing: -0.5,
  },
  subtitle: {
    color: C.textMuted,
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    marginTop: 2,
  },
  legend: { flexDirection: "row", gap: 12 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: {
    color: C.textSecondary,
    fontFamily: "Inter_400Regular",
    fontSize: 12,
  },
  mapContainer: { flex: 1 },
  bottomPanel: {
    paddingTop: 10,
    paddingHorizontal: 16,
    backgroundColor: C.background,
    borderTopWidth: 1,
    borderTopColor: C.border,
  },
  tabBar: {
    flexDirection: "row",
    marginBottom: 10,
    gap: 8,
  },
  tabBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
  },
  tabBtnActive: {
    backgroundColor: "rgba(224, 45, 45, 0.12)",
    borderColor: C.primary,
  },
  tabBtnText: {
    color: C.textMuted,
    fontFamily: "Inter_500Medium",
    fontSize: 13,
  },
  tabBtnTextActive: {
    color: C.text,
  },
  panelLabel: {
    color: C.textSecondary,
    fontFamily: "Inter_500Medium",
    fontSize: 12,
    marginBottom: 10,
    letterSpacing: 0.3,
  },
  zonesScroll: { flexDirection: "row" },
  emptyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
  },
  emptyText: {
    color: C.textMuted,
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    flex: 1,
  },
  loadingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
  },
  loadingText: {
    color: C.textSecondary,
    fontFamily: "Inter_400Regular",
    fontSize: 13,
  },
  nearbyHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
    gap: 8,
  },
  filterScroll: { flex: 1 },
  filterChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    marginRight: 6,
  },
  filterChipActive: {
    backgroundColor: "rgba(224, 45, 45, 0.12)",
    borderColor: C.primary,
  },
  filterDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  filterChipText: {
    color: C.textMuted,
    fontFamily: "Inter_500Medium",
    fontSize: 12,
  },
  filterChipTextActive: {
    color: C.text,
  },
  refreshBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: "center",
    justifyContent: "center",
  },
  serviceCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    marginRight: 10,
    width: 220,
  },
  serviceIconBadge: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  serviceInfo: {
    flex: 1,
  },
  serviceName: {
    color: C.text,
    fontFamily: "Inter_600SemiBold",
    fontSize: 13,
  },
  serviceMeta: {
    color: C.textSecondary,
    fontFamily: "Inter_400Regular",
    fontSize: 11,
    marginTop: 2,
  },
  servicePhone: {
    color: C.textMuted,
    fontFamily: "Inter_400Regular",
    fontSize: 11,
    marginTop: 1,
  },
  callBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  zoneChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: C.surface,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    marginRight: 10,
    borderWidth: 1,
    minWidth: 140,
  },
  zoneChipName: {
    color: C.text,
    fontFamily: "Inter_500Medium",
    fontSize: 13,
  },
  zoneChipRadius: {
    color: C.textMuted,
    fontFamily: "Inter_400Regular",
    fontSize: 11,
    marginTop: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.7)",
    justifyContent: "flex-end",
  },
  modalSheet: {
    backgroundColor: C.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingTop: 12,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: C.border,
    gap: 16,
  },
  modalHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: C.border,
    alignSelf: "center",
    marginBottom: 8,
  },
  modalTitle: {
    color: C.text,
    fontFamily: "Inter_700Bold",
    fontSize: 20,
  },
  typeSelector: { flexDirection: "row", gap: 10 },
  typeBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    padding: 12,
    borderRadius: 12,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
  },
  typeBtnSafeActive: {
    backgroundColor: "rgba(45, 206, 137, 0.12)",
    borderColor: C.safe,
  },
  typeBtnUnsafeActive: {
    backgroundColor: "rgba(224, 45, 45, 0.12)",
    borderColor: C.primary,
  },
  typeBtnText: {
    color: C.textSecondary,
    fontFamily: "Inter_500Medium",
    fontSize: 14,
  },
  input: {
    backgroundColor: C.surface,
    borderRadius: 12,
    padding: 14,
    color: C.text,
    fontFamily: "Inter_400Regular",
    fontSize: 15,
    borderWidth: 1,
    borderColor: C.border,
  },
  radiusRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  radiusLabel: {
    color: C.textSecondary,
    fontFamily: "Inter_500Medium",
    fontSize: 14,
    flex: 1,
  },
  radiusInput: {
    backgroundColor: C.surface,
    borderRadius: 10,
    padding: 10,
    color: C.text,
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    borderWidth: 1,
    borderColor: C.border,
    width: 80,
    textAlign: "center",
  },
  radiusUnit: {
    color: C.textMuted,
    fontFamily: "Inter_400Regular",
    fontSize: 14,
  },
  modalButtons: { flexDirection: "row", gap: 12 },
  cancelBtn: {
    flex: 1,
    padding: 14,
    borderRadius: 12,
    backgroundColor: C.surface,
    alignItems: "center",
    borderWidth: 1,
    borderColor: C.border,
  },
  cancelBtnText: {
    color: C.textSecondary,
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
  },
  saveBtn: {
    flex: 1,
    padding: 14,
    borderRadius: 12,
    backgroundColor: C.primary,
    alignItems: "center",
  },
  saveBtnText: {
    color: "#fff",
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
  },
});
