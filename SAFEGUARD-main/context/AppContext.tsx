import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useMemo,
  ReactNode,
  useCallback,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import { Linking, Alert, Platform, Vibration } from "react-native";
import { Accelerometer } from "expo-sensors";
import * as Haptics from "expo-haptics";

export interface EmergencyContact {
  id: string;
  name: string;
  phone: string;
  relation: string;
}

export interface SafeZone {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  radius: number;
  type: "safe" | "unsafe";
}

export interface RouteState {
  startAddress: string;
  startLocation: { latitude: number; longitude: number } | null;
  endAddress: string;
  endLocation: { latitude: number; longitude: number } | null;
  isActive: boolean;
  startedAt: number | null;
  deviationWarned: boolean;
  deviationResponseTimeout: ReturnType<typeof setTimeout> | null;
}

export interface AppState {
  isLoaded: boolean;
  isOnboarded: boolean;
  userName: string;
  homeAddress: string;
  homeLocation: { latitude: number; longitude: number } | null;
  contacts: EmergencyContact[];
  safeZones: SafeZone[];
  isTracking: boolean;
  currentLocation: { latitude: number; longitude: number } | null;
  locationAccuracy: number | null;
  route: RouteState;
  isSOSActive: boolean;
  shakeCount: number;
}

interface AppContextValue extends AppState {
  setUserName: (name: string) => void;
  setHomeAddress: (address: string) => void;
  setHomeLocation: (loc: { latitude: number; longitude: number } | null) => void;
  completeOnboarding: () => Promise<void>;
  onboardWithData: (data: {
    userName: string;
    homeAddress: string;
    contacts: Omit<EmergencyContact, "id">[];
  }) => Promise<void>;
  addContact: (contact: Omit<EmergencyContact, "id">) => void;
  updateContact: (id: string, contact: Omit<EmergencyContact, "id">) => void;
  deleteContact: (id: string) => void;
  addSafeZone: (zone: Omit<SafeZone, "id">) => void;
  deleteSafeZone: (id: string) => void;
  startTracking: () => Promise<void>;
  stopTracking: () => void;
  startJourney: (start: string, startLoc: { latitude: number; longitude: number }, end: string, endLoc: { latitude: number; longitude: number }) => void;
  stopJourney: () => void;
  triggerSOS: () => void;
  cancelSOS: () => void;
  callContact: (contact: EmergencyContact) => void;
  smsContact: (contact: EmergencyContact) => void;
  shareLocation: () => void;
  respondSafe: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const STORAGE_KEY = "@saferoute_data";

function generateId() {
  return Date.now().toString() + Math.random().toString(36).substr(2, 9);
}

function distanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371000;
  const phi1 = (lat1 * Math.PI) / 180;
  const phi2 = (lat2 * Math.PI) / 180;
  const dphi = ((lat2 - lat1) * Math.PI) / 180;
  const dlambda = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dphi / 2) ** 2 +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(dlambda / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function distanceToSegment(
  lat: number,
  lon: number,
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const d1 = distanceMeters(lat, lon, lat1, lon1);
  const d2 = distanceMeters(lat, lon, lat2, lon2);
  const d12 = distanceMeters(lat1, lon1, lat2, lon2);
  if (d12 === 0) return d1;
  const t = Math.max(0, Math.min(1, (d1 ** 2 + d12 ** 2 - d2 ** 2) / (2 * d12 * d12)));
  const projLat = lat1 + t * (lat2 - lat1);
  const projLon = lon1 + t * (lon2 - lon1);
  return distanceMeters(lat, lon, projLat, projLon);
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [isOnboarded, setIsOnboarded] = useState(false);
  const [userName, setUserNameState] = useState("");
  const [homeAddress, setHomeAddressState] = useState("");
  const [homeLocation, setHomeLocationState] = useState<{ latitude: number; longitude: number } | null>(null);
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [safeZones, setSafeZones] = useState<SafeZone[]>([]);
  const [isTracking, setIsTracking] = useState(false);
  const [currentLocation, setCurrentLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [locationAccuracy, setLocationAccuracy] = useState<number | null>(null);
  const [isSOSActive, setIsSOSActive] = useState(false);
  const [shakeCount, setShakeCount] = useState(0);
  const [route, setRoute] = useState<RouteState>({
    startAddress: "",
    startLocation: null,
    endAddress: "",
    endLocation: null,
    isActive: false,
    startedAt: null,
    deviationWarned: false,
    deviationResponseTimeout: null,
  });

  const locationSubscription = useRef<Location.LocationSubscription | null>(null);
  const accelSubscription = useRef<ReturnType<typeof Accelerometer.addListener> | null>(null);
  const shakeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shakeCountRef = useRef(0);
  const lastShakeTime = useRef(0);
  const sosTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isSOSActiveRef = useRef(false);
  const routeRef = useRef(route);
  const contactsRef = useRef(contacts);
  const currentLocationRef = useRef(currentLocation);

  useEffect(() => { routeRef.current = route; }, [route]);
  useEffect(() => { contactsRef.current = contacts; }, [contacts]);
  useEffect(() => { currentLocationRef.current = currentLocation; }, [currentLocation]);
  useEffect(() => { isSOSActiveRef.current = isSOSActive; }, [isSOSActive]);

  useEffect(() => {
    loadData();
    startShakeDetection();
    return () => {
      accelSubscription.current?.remove();
      locationSubscription.current?.remove();
    };
  }, []);

  async function loadData() {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored) {
        const data = JSON.parse(stored);
        if (data.isOnboarded) setIsOnboarded(true);
        if (data.userName) setUserNameState(data.userName);
        if (data.homeAddress) setHomeAddressState(data.homeAddress);
        if (data.homeLocation) setHomeLocationState(data.homeLocation);
        if (data.contacts) setContacts(data.contacts);
        if (data.safeZones) setSafeZones(data.safeZones);
      }
    } catch (e) {
      console.warn("Failed to load data", e);
    } finally {
      // Mark loading complete only after AsyncStorage is fully read.
      // This prevents the race condition where the app redirects to
      // onboarding before it knows the user is already registered.
      setIsLoaded(true);
    }
  }

  async function saveData(updates: Partial<{
    isOnboarded: boolean;
    userName: string;
    homeAddress: string;
    homeLocation: { latitude: number; longitude: number } | null;
    contacts: EmergencyContact[];
    safeZones: SafeZone[];
  }>) {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      const existing = stored ? JSON.parse(stored) : {};
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ ...existing, ...updates }));
    } catch (e) {
      console.warn("Failed to save data", e);
    }
  }

  function startShakeDetection() {
    if (Platform.OS === "web") return;
    Accelerometer.setUpdateInterval(100);
    accelSubscription.current = Accelerometer.addListener(({ x, y, z }) => {
      const magnitude = Math.sqrt(x * x + y * y + z * z);
      const now = Date.now();
      if (magnitude > 2.5 && now - lastShakeTime.current > 400) {
        lastShakeTime.current = now;
        shakeCountRef.current += 1;
        setShakeCount(shakeCountRef.current);
        if (shakeTimer.current) clearTimeout(shakeTimer.current);
        if (shakeCountRef.current >= 3 && !isSOSActiveRef.current) {
          shakeCountRef.current = 0;
          setShakeCount(0);
          triggerSOS();
        } else {
          shakeTimer.current = setTimeout(() => {
            shakeCountRef.current = 0;
            setShakeCount(0);
          }, 2000);
        }
      }
    });
  }

  async function startTracking() {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission Required", "Location access is needed for SafeRoute to work.");
      return;
    }
    locationSubscription.current?.remove();
    locationSubscription.current = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.High,
        distanceInterval: 10,
        timeInterval: 5000,
      },
      (loc) => {
        const pos = { latitude: loc.coords.latitude, longitude: loc.coords.longitude };
        setCurrentLocation(pos);
        setLocationAccuracy(loc.coords.accuracy ?? null);
        checkRouteDeviation(pos);
        checkSafeZones(pos);
      }
    );
    setIsTracking(true);
  }

  function stopTracking() {
    locationSubscription.current?.remove();
    locationSubscription.current = null;
    setIsTracking(false);
  }

  function checkRouteDeviation(pos: { latitude: number; longitude: number }) {
    const r = routeRef.current;
    if (!r.isActive || !r.startLocation || !r.endLocation || r.deviationWarned) return;
    const dist = distanceToSegment(
      pos.latitude,
      pos.longitude,
      r.startLocation.latitude,
      r.startLocation.longitude,
      r.endLocation.latitude,
      r.endLocation.longitude
    );
    if (dist > 100) {
      setRoute((prev) => ({ ...prev, deviationWarned: true }));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      Alert.alert(
        "Route Deviation Detected",
        "You have deviated from your planned route by more than 100 meters. Are you safe?",
        [
          {
            text: "I'm Safe",
            onPress: () => {
              if (sosTimeoutRef.current) clearTimeout(sosTimeoutRef.current);
              setRoute((prev) => ({ ...prev, deviationWarned: false }));
            },
          },
          {
            text: "Need Help",
            style: "destructive",
            onPress: () => {
              if (sosTimeoutRef.current) clearTimeout(sosTimeoutRef.current);
              triggerSOS();
            },
          },
        ]
      );
      sosTimeoutRef.current = setTimeout(() => {
        if (!isSOSActiveRef.current) triggerSOS();
      }, 30000);
    }
  }

  function checkSafeZones(pos: { latitude: number; longitude: number }) {
    safeZones.forEach((zone) => {
      const dist = distanceMeters(pos.latitude, pos.longitude, zone.latitude, zone.longitude);
      if (dist <= zone.radius && zone.type === "unsafe") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        Alert.alert("Unsafe Zone", `You are entering "${zone.name}", which is marked as unsafe. Please be cautious.`);
      }
    });
  }

  function triggerSOS() {
    setIsSOSActive(true);
    isSOSActiveRef.current = true;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    Vibration.vibrate([0, 500, 200, 500, 200, 500]);
    const loc = currentLocationRef.current;
    const locationText = loc
      ? `https://maps.google.com/maps?q=${loc.latitude},${loc.longitude}`
      : "Location unavailable";
    const message = `EMERGENCY: I may be in danger. My live location: ${locationText}. Please help immediately!`;
    const ctacts = contactsRef.current;
    if (ctacts.length > 0) {
      ctacts.forEach((c) => {
        if (Platform.OS !== "web") {
          Linking.openURL(`sms:${c.phone}?body=${encodeURIComponent(message)}`).catch(() => {});
        }
      });
      if (Platform.OS !== "web") {
        setTimeout(() => {
          Linking.openURL(`tel:${ctacts[0].phone}`).catch(() => {});
        }, 1000);
      }
    }
  }

  function cancelSOS() {
    setIsSOSActive(false);
    isSOSActiveRef.current = false;
    Vibration.cancel();
    if (sosTimeoutRef.current) clearTimeout(sosTimeoutRef.current);
  }

  function respondSafe() {
    if (sosTimeoutRef.current) clearTimeout(sosTimeoutRef.current);
    setRoute((prev) => ({ ...prev, deviationWarned: false }));
  }

  function callContact(contact: EmergencyContact) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (Platform.OS !== "web") {
      Linking.openURL(`tel:${contact.phone}`).catch(() => Alert.alert("Error", "Cannot make call"));
    }
  }

  function smsContact(contact: EmergencyContact) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const loc = currentLocation;
    const locationText = loc
      ? `https://maps.google.com/maps?q=${loc.latitude},${loc.longitude}`
      : "Location unavailable";
    const msg = `Hi ${contact.name}, I'm using SafeRoute. My current location: ${locationText}`;
    if (Platform.OS !== "web") {
      Linking.openURL(`sms:${contact.phone}?body=${encodeURIComponent(msg)}`).catch(() => {});
    }
  }

  function shareLocation() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const loc = currentLocation;
    if (!loc) {
      Alert.alert("Location Unavailable", "Please enable location tracking first.");
      return;
    }
    const locationText = `https://maps.google.com/maps?q=${loc.latitude},${loc.longitude}`;
    const message = `I'm sharing my live location with you: ${locationText}`;
    if (Platform.OS !== "web") {
      Linking.openURL(`sms:?body=${encodeURIComponent(message)}`).catch(() => {});
    } else {
      Alert.alert("Location Link", locationText);
    }
  }

  function startJourney(start: string, startLoc: { latitude: number; longitude: number }, end: string, endLoc: { latitude: number; longitude: number }) {
    setRoute({
      startAddress: start,
      startLocation: startLoc,
      endAddress: end,
      endLocation: endLoc,
      isActive: true,
      startedAt: Date.now(),
      deviationWarned: false,
      deviationResponseTimeout: null,
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }

  function stopJourney() {
    setRoute({
      startAddress: "",
      startLocation: null,
      endAddress: "",
      endLocation: null,
      isActive: false,
      startedAt: null,
      deviationWarned: false,
      deviationResponseTimeout: null,
    });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  }

  const setUserName = useCallback((name: string) => {
    setUserNameState(name);
    saveData({ userName: name });
  }, []);

  const setHomeAddress = useCallback((address: string) => {
    setHomeAddressState(address);
    saveData({ homeAddress: address });
  }, []);

  const setHomeLocation = useCallback((loc: { latitude: number; longitude: number } | null) => {
    setHomeLocationState(loc);
    saveData({ homeLocation: loc });
  }, []);

  const completeOnboarding = useCallback(async () => {
    setIsOnboarded(true);
    await saveData({ isOnboarded: true });
  }, []);

  const onboardWithData = useCallback(async (data: {
    userName: string;
    homeAddress: string;
    contacts: Omit<EmergencyContact, "id">[];
  }) => {
    const newContacts: EmergencyContact[] = data.contacts.map((c) => ({
      ...c,
      id: generateId(),
    }));
    setUserNameState(data.userName);
    setHomeAddressState(data.homeAddress);
    setContacts(newContacts);
    setIsOnboarded(true);
    try {
      await AsyncStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          isOnboarded: true,
          userName: data.userName,
          homeAddress: data.homeAddress,
          homeLocation: null,
          contacts: newContacts,
          safeZones: [],
        })
      );
    } catch (e) {
      console.warn("Failed to save onboarding data", e);
    }
  }, []);

  const addContact = useCallback((contact: Omit<EmergencyContact, "id">) => {
    const newContact = { ...contact, id: generateId() };
    setContacts((prev) => {
      const updated = [...prev, newContact];
      saveData({ contacts: updated });
      return updated;
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, []);

  const updateContact = useCallback((id: string, contact: Omit<EmergencyContact, "id">) => {
    setContacts((prev) => {
      const updated = prev.map((c) => (c.id === id ? { ...contact, id } : c));
      saveData({ contacts: updated });
      return updated;
    });
  }, []);

  const deleteContact = useCallback((id: string) => {
    setContacts((prev) => {
      const updated = prev.filter((c) => c.id !== id);
      saveData({ contacts: updated });
      return updated;
    });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  }, []);

  const addSafeZone = useCallback((zone: Omit<SafeZone, "id">) => {
    const newZone = { ...zone, id: generateId() };
    setSafeZones((prev) => {
      const updated = [...prev, newZone];
      saveData({ safeZones: updated });
      return updated;
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, []);

  const deleteSafeZone = useCallback((id: string) => {
    setSafeZones((prev) => {
      const updated = prev.filter((z) => z.id !== id);
      saveData({ safeZones: updated });
      return updated;
    });
  }, []);

  const value = useMemo(() => ({
    isLoaded,
    isOnboarded,
    userName,
    homeAddress,
    homeLocation,
    contacts,
    safeZones,
    isTracking,
    currentLocation,
    locationAccuracy,
    route,
    isSOSActive,
    shakeCount,
    setUserName,
    setHomeAddress,
    setHomeLocation,
    completeOnboarding,
    onboardWithData,
    addContact,
    updateContact,
    deleteContact,
    addSafeZone,
    deleteSafeZone,
    startTracking,
    stopTracking,
    startJourney,
    stopJourney,
    triggerSOS,
    cancelSOS,
    callContact,
    smsContact,
    shareLocation,
    respondSafe,
  }), [
    isLoaded, isOnboarded, userName, homeAddress, homeLocation, contacts, safeZones,
    isTracking, currentLocation, locationAccuracy, route, isSOSActive, shakeCount,
    setUserName, setHomeAddress, setHomeLocation, completeOnboarding, onboardWithData,
    addContact, updateContact, deleteContact, addSafeZone, deleteSafeZone,
  ]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
