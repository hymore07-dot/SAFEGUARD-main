import React, { useState, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  FadeInDown,
  FadeInRight,
} from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { C } from "@/constants/colors";
import { useApp } from "@/context/AppContext";

const STEPS = ["welcome", "name", "home", "contacts", "done"] as const;
type Step = typeof STEPS[number];

export default function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const { onboardWithData } = useApp();
  const [step, setStep] = useState<Step>("welcome");
  const [name, setNameInput] = useState("");
  const [home, setHomeInput] = useState("");
  const [contactName, setContactName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [contactRelation, setContactRelation] = useState("");
  const [contacts, setContacts] = useState<{ name: string; phone: string; relation: string }[]>([]);

  const stepIndex = STEPS.indexOf(step);
  const progress = (stepIndex / (STEPS.length - 1)) * 100;

  function nextStep() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const idx = STEPS.indexOf(step);
    if (idx < STEPS.length - 1) {
      setStep(STEPS[idx + 1]);
    }
  }

  function handleNameNext() {
    if (!name.trim()) {
      Alert.alert("Name Required", "Please enter your name to continue.");
      return;
    }
    setUserName(name.trim());
    nextStep();
  }

  function handleHomeNext() {
    if (!home.trim()) {
      Alert.alert("Address Required", "Please enter your home address.");
      return;
    }
    setHomeAddress(home.trim());
    nextStep();
  }

  function addContactLocal() {
    if (!contactName.trim() || !contactPhone.trim()) {
      Alert.alert("Required", "Please enter contact name and phone number.");
      return;
    }
    setContacts((prev) => [...prev, { name: contactName.trim(), phone: contactPhone.trim(), relation: contactRelation.trim() || "Contact" }]);
    setContactName("");
    setContactPhone("");
    setContactRelation("");
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }

  function handleContactsDone() {
    if (contacts.length === 0) {
      Alert.alert("Emergency Contacts Required", "Please add at least one emergency contact for your safety.");
      return;
    }
    contacts.forEach((c) => addContact(c));
    nextStep();
  }

  function prevStep() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const idx = STEPS.indexOf(step);
    if (idx > 0) {
      setStep(STEPS[idx - 1]);
    }
  }

  async function handleFinish() {
    await completeOnboarding();
    router.replace("/(tabs)");
  }

  return (
    <LinearGradient colors={["#0A1628", "#0D1F35", "#0A1628"]} style={styles.container}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <View style={[styles.inner, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }]}>
          {step !== "welcome" && step !== "done" && (
            <View style={styles.progressContainer}>
              <TouchableOpacity onPress={prevStep} style={styles.backButton} activeOpacity={0.7}>
                <Ionicons name="arrow-back" size={20} color={C.textSecondary} />
              </TouchableOpacity>
              <View style={styles.progressTrack}>
                <Animated.View style={[styles.progressFill, { width: `${progress}%` }]} />
              </View>
              <Text style={styles.progressText}>{stepIndex} of {STEPS.length - 2}</Text>
            </View>
          )}
          {step === "done" && (
            <View style={styles.progressContainer}>
              <View style={{ width: 36 }} />
              <View style={{ flex: 1 }} />
            </View>
          )}

          <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {step === "welcome" && (
              <Animated.View entering={FadeInDown.duration(600)} style={styles.stepContainer}>
                <View style={styles.shieldContainer}>
                  <View style={styles.shieldOuter}>
                    <Ionicons name="shield-checkmark" size={64} color={C.primary} />
                  </View>
                </View>
                <Text style={styles.welcomeTitle}>Safeguard</Text>
                <Text style={styles.welcomeSubtitle}>Your personal safety companion. Travel with confidence knowing you're protected every step of the way.</Text>
                <View style={styles.featuresGrid}>
                  <FeatureItem icon="location" text="Live GPS Tracking" />
                  <FeatureItem icon="alert-circle" text="Instant SOS Alerts" />
                  <FeatureItem icon="people" text="Emergency Contacts" />
                  <FeatureItem icon="map" text="Safe Route Planning" />
                </View>
                <TouchableOpacity style={styles.primaryButton} onPress={nextStep} activeOpacity={0.85}>
                  <Text style={styles.primaryButtonText}>Get Started</Text>
                  <Ionicons name="arrow-forward" size={20} color="#fff" />
                </TouchableOpacity>
              </Animated.View>
            )}

            {step === "name" && (
              <Animated.View entering={FadeInRight.duration(400)} style={styles.stepContainer}>
                <View style={styles.stepIconContainer}>
                  <Ionicons name="person-circle" size={52} color={C.primary} />
                </View>
                <Text style={styles.stepTitle}>What's your name?</Text>
                <Text style={styles.stepSubtitle}>This will be shown in your safety profile and emergency alerts.</Text>
                <TextInput
                  style={styles.input}
                  value={name}
                  onChangeText={setNameInput}
                  placeholder="Your full name"
                  placeholderTextColor={C.textMuted}
                  autoCapitalize="words"
                  autoFocus
                  returnKeyType="next"
                  onSubmitEditing={handleNameNext}
                />
                <TouchableOpacity style={styles.primaryButton} onPress={handleNameNext} activeOpacity={0.85}>
                  <Text style={styles.primaryButtonText}>Continue</Text>
                  <Ionicons name="arrow-forward" size={20} color="#fff" />
                </TouchableOpacity>
              </Animated.View>
            )}

            {step === "home" && (
              <Animated.View entering={FadeInRight.duration(400)} style={styles.stepContainer}>
                <View style={styles.stepIconContainer}>
                  <Ionicons name="home" size={52} color={C.primary} />
                </View>
                <Text style={styles.stepTitle}>Your home address</Text>
                <Text style={styles.stepSubtitle}>Used as a reference point and for safe zone setup.</Text>
                <TextInput
                  style={styles.input}
                  value={home}
                  onChangeText={setHomeInput}
                  placeholder="Enter your home address"
                  placeholderTextColor={C.textMuted}
                  autoCapitalize="words"
                  autoFocus
                  multiline
                  returnKeyType="done"
                  onSubmitEditing={handleHomeNext}
                />
                <TouchableOpacity style={styles.primaryButton} onPress={handleHomeNext} activeOpacity={0.85}>
                  <Text style={styles.primaryButtonText}>Continue</Text>
                  <Ionicons name="arrow-forward" size={20} color="#fff" />
                </TouchableOpacity>
              </Animated.View>
            )}

            {step === "contacts" && (
              <Animated.View entering={FadeInRight.duration(400)} style={styles.stepContainer}>
                <View style={styles.stepIconContainer}>
                  <Ionicons name="people" size={52} color={C.primary} />
                </View>
                <Text style={styles.stepTitle}>Emergency contacts</Text>
                <Text style={styles.stepSubtitle}>Add people who will be alerted in an emergency. You'll need at least one.</Text>

                {contacts.map((c, i) => (
                  <Animated.View entering={FadeInDown.duration(300)} key={i} style={styles.contactChip}>
                    <Ionicons name="checkmark-circle" size={20} color={C.safe} />
                    <View style={{ flex: 1, marginLeft: 10 }}>
                      <Text style={styles.chipName}>{c.name}</Text>
                      <Text style={styles.chipDetail}>{c.relation} • {c.phone}</Text>
                    </View>
                  </Animated.View>
                ))}

                <View style={styles.contactForm}>
                  <TextInput
                    style={styles.input}
                    value={contactName}
                    onChangeText={setContactName}
                    placeholder="Contact name"
                    placeholderTextColor={C.textMuted}
                    autoCapitalize="words"
                  />
                  <TextInput
                    style={styles.input}
                    value={contactPhone}
                    onChangeText={setContactPhone}
                    placeholder="Phone number"
                    placeholderTextColor={C.textMuted}
                    keyboardType="phone-pad"
                  />
                  <TextInput
                    style={styles.input}
                    value={contactRelation}
                    onChangeText={setContactRelation}
                    placeholder="Relationship (e.g. Mom, Sister)"
                    placeholderTextColor={C.textMuted}
                    autoCapitalize="words"
                  />
                  <TouchableOpacity style={styles.addContactButton} onPress={addContactLocal} activeOpacity={0.8}>
                    <Ionicons name="add-circle" size={20} color={C.primary} />
                    <Text style={styles.addContactText}>Add Contact</Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  style={[styles.primaryButton, contacts.length === 0 && styles.buttonDisabled]}
                  onPress={handleContactsDone}
                  activeOpacity={0.85}
                >
                  <Text style={styles.primaryButtonText}>
                    {contacts.length === 0 ? "Add at least 1 contact" : `Continue with ${contacts.length} contact${contacts.length > 1 ? "s" : ""}`}
                  </Text>
                  {contacts.length > 0 && <Ionicons name="arrow-forward" size={20} color="#fff" />}
                </TouchableOpacity>
              </Animated.View>
            )}

            {step === "done" && (
              <Animated.View entering={FadeInDown.duration(600)} style={styles.stepContainer}>
                <View style={styles.doneIconContainer}>
                  <Ionicons name="shield-checkmark" size={80} color={C.safe} />
                </View>
                <Text style={styles.welcomeTitle}>You're Protected</Text>
                <Text style={styles.welcomeSubtitle}>Safeguard is set up and ready to keep you safe. Shake your phone 3 times to trigger an emergency alert.</Text>
                <View style={styles.tipsContainer}>
                  <TipItem text="Shake phone 3x for instant SOS" />
                  <TipItem text="Start a journey to enable route monitoring" />
                  <TipItem text="Mark unsafe zones on the safety map" />
                </View>
                <TouchableOpacity style={styles.primaryButton} onPress={handleFinish} activeOpacity={0.85}>
                  <Text style={styles.primaryButtonText}>Open Safeguard</Text>
                  <Ionicons name="shield-checkmark" size={20} color="#fff" />
                </TouchableOpacity>
              </Animated.View>
            )}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

function FeatureItem({ icon, text }: { icon: string; text: string }) {
  return (
    <View style={styles.featureItem}>
      <Ionicons name={icon as any} size={20} color={C.primary} />
      <Text style={styles.featureText}>{text}</Text>
    </View>
  );
}

function TipItem({ text }: { text: string }) {
  return (
    <View style={styles.tipItem}>
      <Ionicons name="checkmark-circle" size={18} color={C.safe} />
      <Text style={styles.tipText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  inner: { flex: 1, paddingHorizontal: 24 },
  progressContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 32,
    gap: 12,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: C.surface,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: C.border,
  },
  progressTrack: {
    flex: 1,
    height: 4,
    backgroundColor: C.border,
    borderRadius: 2,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: C.primary,
    borderRadius: 2,
  },
  progressText: {
    color: C.textSecondary,
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingBottom: 24,
  },
  stepContainer: {
    flex: 1,
    gap: 20,
  },
  shieldContainer: {
    alignItems: "center",
    marginBottom: 8,
  },
  shieldOuter: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "rgba(224, 45, 45, 0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  welcomeTitle: {
    fontSize: 36,
    fontFamily: "Inter_700Bold",
    color: C.text,
    textAlign: "center",
    letterSpacing: -1,
  },
  welcomeSubtitle: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    color: C.textSecondary,
    textAlign: "center",
    lineHeight: 22,
  },
  featuresGrid: {
    gap: 12,
    marginVertical: 8,
  },
  featureItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: C.surface,
    padding: 14,
    borderRadius: 12,
    gap: 12,
    borderWidth: 1,
    borderColor: C.border,
  },
  featureText: {
    color: C.text,
    fontFamily: "Inter_500Medium",
    fontSize: 14,
  },
  stepIconContainer: {
    alignItems: "center",
    marginBottom: 8,
  },
  stepTitle: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    color: C.text,
    letterSpacing: -0.5,
  },
  stepSubtitle: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: C.textSecondary,
    lineHeight: 20,
  },
  input: {
    backgroundColor: C.surface,
    borderRadius: 12,
    padding: 16,
    color: C.text,
    fontFamily: "Inter_400Regular",
    fontSize: 15,
    borderWidth: 1,
    borderColor: C.border,
  },
  primaryButton: {
    backgroundColor: C.primary,
    borderRadius: 14,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 8,
  },
  primaryButtonText: {
    color: "#fff",
    fontFamily: "Inter_600SemiBold",
    fontSize: 16,
  },
  buttonDisabled: {
    backgroundColor: C.textMuted,
  },
  contactForm: {
    gap: 12,
  },
  addContactButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 14,
    backgroundColor: "rgba(224, 45, 45, 0.1)",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(224, 45, 45, 0.3)",
    justifyContent: "center",
  },
  addContactText: {
    color: C.primary,
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
  },
  contactChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(45, 206, 137, 0.1)",
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: "rgba(45, 206, 137, 0.25)",
  },
  chipName: {
    color: C.text,
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
  },
  chipDetail: {
    color: C.textSecondary,
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    marginTop: 2,
  },
  doneIconContainer: {
    alignItems: "center",
    marginBottom: 8,
  },
  tipsContainer: {
    gap: 12,
    marginVertical: 8,
  },
  tipItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  tipText: {
    color: C.textSecondary,
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    flex: 1,
  },
});
