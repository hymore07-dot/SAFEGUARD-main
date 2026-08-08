import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  Platform,
  Switch,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import Animated, { FadeInDown } from "react-native-reanimated";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { C } from "@/constants/colors";
import { useApp } from "@/context/AppContext";

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { userName, homeAddress, contacts, safeZones, setUserName, setHomeAddress, isTracking, startTracking, stopTracking } = useApp();
  const [editName, setEditName] = useState(false);
  const [editHome, setEditHome] = useState(false);
  const [nameInput, setNameInput] = useState(userName);
  const [homeInput, setHomeInput] = useState(homeAddress);

  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const bottomPadding = Platform.OS === "web" ? 84 + 34 : insets.bottom;

  function handleSaveName() {
    if (!nameInput.trim()) {
      Alert.alert("Required", "Name cannot be empty.");
      return;
    }
    setUserName(nameInput.trim());
    setEditName(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }

  function handleSaveHome() {
    if (!homeInput.trim()) {
      Alert.alert("Required", "Address cannot be empty.");
      return;
    }
    setHomeAddress(homeInput.trim());
    setEditHome(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }

  function handleResetData() {
    Alert.alert(
      "Reset All Data",
      "This will delete all your contacts, zones, and profile data. This cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Reset",
          style: "destructive",
          onPress: async () => {
            await AsyncStorage.clear();
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            Alert.alert("Reset Complete", "All data has been cleared. Restart the app to complete reset.");
          },
        },
      ]
    );
  }

  async function handleTrackingToggle(value: boolean) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (value) {
      await startTracking();
    } else {
      stopTracking();
    }
  }

  const initials = userName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2) || "?";

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingTop: topPadding + 16, paddingBottom: bottomPadding + 16 }}
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.pageTitle, { paddingHorizontal: 20, marginBottom: 24 }]}>Settings</Text>

      <Animated.View entering={FadeInDown.duration(300)} style={styles.profileCard}>
        <View style={styles.avatarLarge}>
          <Text style={styles.avatarLargeText}>{initials}</Text>
        </View>
        <View style={styles.profileInfo}>
          {editName ? (
            <View style={styles.editRow}>
              <TextInput
                style={styles.editInput}
                value={nameInput}
                onChangeText={setNameInput}
                autoFocus
                returnKeyType="done"
                onSubmitEditing={handleSaveName}
              />
              <TouchableOpacity onPress={handleSaveName} style={styles.editSaveBtn}>
                <Ionicons name="checkmark" size={18} color={C.safe} />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => { setEditName(false); setNameInput(userName); }} style={styles.editCancelBtn}>
                <Ionicons name="close" size={18} color={C.textMuted} />
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.editRow}>
              <Text style={styles.profileName}>{userName || "Set your name"}</Text>
              <TouchableOpacity onPress={() => { setEditName(true); setNameInput(userName); }} activeOpacity={0.7}>
                <Ionicons name="create-outline" size={18} color={C.textSecondary} />
              </TouchableOpacity>
            </View>
          )}
          {editHome ? (
            <View style={styles.editRow}>
              <TextInput
                style={[styles.editInput, { flex: 1 }]}
                value={homeInput}
                onChangeText={setHomeInput}
                autoFocus
                returnKeyType="done"
                onSubmitEditing={handleSaveHome}
                multiline
              />
              <TouchableOpacity onPress={handleSaveHome} style={styles.editSaveBtn}>
                <Ionicons name="checkmark" size={18} color={C.safe} />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => { setEditHome(false); setHomeInput(homeAddress); }} style={styles.editCancelBtn}>
                <Ionicons name="close" size={18} color={C.textMuted} />
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity style={styles.editRow} onPress={() => { setEditHome(true); setHomeInput(homeAddress); }} activeOpacity={0.7}>
              <Ionicons name="home" size={13} color={C.textMuted} />
              <Text style={styles.profileAddress} numberOfLines={1}>
                {homeAddress || "Set home address"}
              </Text>
              <Ionicons name="create-outline" size={14} color={C.textSecondary} />
            </TouchableOpacity>
          )}
        </View>
      </Animated.View>

      <SectionHeader title="Safety" />
      <Animated.View entering={FadeInDown.duration(300).delay(60)} style={styles.section}>
        <View style={styles.settingRow}>
          <View style={styles.settingRowLeft}>
            <View style={[styles.settingIcon, { backgroundColor: "rgba(45, 206, 137, 0.15)" }]}>
              <Ionicons name="location" size={18} color={C.safe} />
            </View>
            <View>
              <Text style={styles.settingLabel}>Live Tracking</Text>
              <Text style={styles.settingDesc}>Monitor your location in real-time</Text>
            </View>
          </View>
          <Switch
            value={isTracking}
            onValueChange={handleTrackingToggle}
            trackColor={{ false: C.border, true: "rgba(45, 206, 137, 0.5)" }}
            thumbColor={isTracking ? C.safe : C.textMuted}
          />
        </View>
        <View style={styles.divider} />
        <View style={styles.settingRow}>
          <View style={styles.settingRowLeft}>
            <View style={[styles.settingIcon, { backgroundColor: "rgba(224, 45, 45, 0.15)" }]}>
              <Ionicons name="notifications" size={18} color={C.primary} />
            </View>
            <View>
              <Text style={styles.settingLabel}>Shake Detection</Text>
              <Text style={styles.settingDesc}>3 shakes triggers emergency SOS</Text>
            </View>
          </View>
          <View style={styles.activeIndicator}>
            <Text style={styles.activeText}>On</Text>
          </View>
        </View>
        <View style={styles.divider} />
        <View style={styles.settingRow}>
          <View style={styles.settingRowLeft}>
            <View style={[styles.settingIcon, { backgroundColor: "rgba(224, 45, 45, 0.15)" }]}>
              <Ionicons name="navigate" size={18} color={C.primary} />
            </View>
            <View>
              <Text style={styles.settingLabel}>Route Deviation</Text>
              <Text style={styles.settingDesc}>Alert if 100m off planned route</Text>
            </View>
          </View>
          <View style={styles.activeIndicator}>
            <Text style={styles.activeText}>On</Text>
          </View>
        </View>
      </Animated.View>

      <SectionHeader title="Data Summary" />
      <Animated.View entering={FadeInDown.duration(300).delay(120)} style={styles.section}>
        <StatRow icon="people" label="Emergency Contacts" value={contacts.length.toString()} color={C.primary} />
        <View style={styles.divider} />
        <StatRow icon="map" label="Safety Zones" value={safeZones.length.toString()} color={C.secondary} />
      </Animated.View>

      <SectionHeader title="About" />
      <Animated.View entering={FadeInDown.duration(300).delay(180)} style={styles.section}>
        <InfoRow icon="shield-checkmark" label="SafeRoute" value="v1.0.0" />
        <View style={styles.divider} />
        <InfoRow icon="phone-portrait" label="Platform" value={Platform.OS === "web" ? "Web" : Platform.OS === "ios" ? "iOS" : "Android"} />
      </Animated.View>

      <Animated.View entering={FadeInDown.duration(300).delay(240)} style={styles.dangerSection}>
        <SectionHeader title="Danger Zone" />
        <TouchableOpacity style={styles.dangerBtn} onPress={handleResetData} activeOpacity={0.85}>
          <Ionicons name="trash" size={18} color={C.primary} />
          <View style={{ flex: 1 }}>
            <Text style={styles.dangerBtnLabel}>Reset All Data</Text>
            <Text style={styles.dangerBtnDesc}>Delete profile, contacts and zones</Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color={C.textMuted} />
        </TouchableOpacity>
      </Animated.View>
    </ScrollView>
  );
}

function SectionHeader({ title }: { title: string }) {
  return (
    <Text style={styles.sectionHeader}>{title.toUpperCase()}</Text>
  );
}

function StatRow({ icon, label, value, color }: { icon: string; label: string; value: string; color: string }) {
  return (
    <View style={styles.settingRow}>
      <View style={styles.settingRowLeft}>
        <View style={[styles.settingIcon, { backgroundColor: `${color}22` }]}>
          <Ionicons name={icon as any} size={18} color={color} />
        </View>
        <Text style={styles.settingLabel}>{label}</Text>
      </View>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );
}

function InfoRow({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <View style={styles.settingRow}>
      <View style={styles.settingRowLeft}>
        <View style={[styles.settingIcon, { backgroundColor: C.surfaceElevated }]}>
          <Ionicons name={icon as any} size={18} color={C.textSecondary} />
        </View>
        <Text style={styles.settingLabel}>{label}</Text>
      </View>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.background },
  pageTitle: {
    color: C.text,
    fontFamily: "Inter_700Bold",
    fontSize: 28,
    letterSpacing: -0.5,
  },
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: C.surface,
    marginHorizontal: 16,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: C.border,
    marginBottom: 8,
  },
  avatarLarge: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "rgba(224, 45, 45, 0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarLargeText: {
    color: C.primary,
    fontFamily: "Inter_700Bold",
    fontSize: 22,
  },
  profileInfo: { flex: 1, gap: 6 },
  profileName: {
    color: C.text,
    fontFamily: "Inter_600SemiBold",
    fontSize: 17,
    flex: 1,
  },
  profileAddress: {
    color: C.textSecondary,
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    flex: 1,
  },
  editRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  editInput: {
    flex: 1,
    color: C.text,
    fontFamily: "Inter_400Regular",
    fontSize: 15,
    backgroundColor: C.surfaceElevated,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: C.border,
  },
  editSaveBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "rgba(45, 206, 137, 0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  editCancelBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: C.surfaceElevated,
    alignItems: "center",
    justifyContent: "center",
  },
  sectionHeader: {
    color: C.textMuted,
    fontFamily: "Inter_600SemiBold",
    fontSize: 11,
    letterSpacing: 1.5,
    marginTop: 24,
    marginBottom: 8,
    paddingHorizontal: 20,
  },
  section: {
    backgroundColor: C.surface,
    marginHorizontal: 16,
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: C.border,
  },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 14,
    gap: 12,
  },
  settingRowLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
  },
  settingIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  settingLabel: {
    color: C.text,
    fontFamily: "Inter_500Medium",
    fontSize: 14,
  },
  settingDesc: {
    color: C.textMuted,
    fontFamily: "Inter_400Regular",
    fontSize: 11,
    marginTop: 1,
  },
  divider: {
    height: 1,
    backgroundColor: C.border,
    marginLeft: 62,
  },
  activeIndicator: {
    backgroundColor: "rgba(45, 206, 137, 0.15)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  activeText: {
    color: C.safe,
    fontFamily: "Inter_600SemiBold",
    fontSize: 12,
  },
  statValue: {
    color: C.text,
    fontFamily: "Inter_700Bold",
    fontSize: 18,
  },
  infoValue: {
    color: C.textSecondary,
    fontFamily: "Inter_400Regular",
    fontSize: 13,
  },
  dangerSection: {},
  dangerBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "rgba(224, 45, 45, 0.08)",
    marginHorizontal: 16,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: "rgba(224, 45, 45, 0.2)",
  },
  dangerBtnLabel: {
    color: C.primary,
    fontFamily: "Inter_500Medium",
    fontSize: 14,
  },
  dangerBtnDesc: {
    color: C.textMuted,
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    marginTop: 1,
  },
});
