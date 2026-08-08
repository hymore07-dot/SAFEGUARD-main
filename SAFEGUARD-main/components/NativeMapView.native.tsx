import React from "react";
import { StyleSheet } from "react-native";
import MapView, { Marker, Circle, Polyline, PROVIDER_DEFAULT } from "react-native-maps";
import { Ionicons } from "@expo/vector-icons";
import { View } from "react-native";
import { C } from "@/constants/colors";
import type { SafeZone } from "@/context/AppContext";
import type { EmergencyService } from "@/lib/nearbyServices";
import { getServiceColor, getServiceIcon } from "@/lib/nearbyServices";

interface RouteState {
  startLocation: { latitude: number; longitude: number } | null;
  endLocation: { latitude: number; longitude: number } | null;
  isActive: boolean;
}

interface HomeMapProps {
  mapRef: React.RefObject<MapView>;
  initialRegion: { latitude: number; longitude: number; latitudeDelta: number; longitudeDelta: number };
  isTracking: boolean;
  route: RouteState;
  safeZones: SafeZone[];
  onReady: () => void;
}

export function HomeMap({ mapRef, initialRegion, isTracking, route, safeZones, onReady }: HomeMapProps) {
  return (
    <MapView
      ref={mapRef}
      style={StyleSheet.absoluteFill}
      initialRegion={initialRegion}
      showsUserLocation={isTracking}
      showsMyLocationButton={false}
      customMapStyle={darkMapStyle}
      onMapReady={onReady}
    >
      {route.isActive && route.startLocation && route.endLocation && (
        <>
          <Marker coordinate={route.startLocation} title="Start">
            <View style={styles.markerStart}>
              <Ionicons name="location" size={20} color="#fff" />
            </View>
          </Marker>
          <Marker coordinate={route.endLocation} title="Destination">
            <View style={styles.markerEnd}>
              <Ionicons name="flag" size={20} color="#fff" />
            </View>
          </Marker>
          <Polyline
            coordinates={[route.startLocation, route.endLocation]}
            strokeColor={C.primary}
            strokeWidth={4}
            lineDashPattern={[10, 5]}
          />
        </>
      )}
      {safeZones.map((zone) => (
        <React.Fragment key={zone.id}>
          <Marker
            coordinate={{ latitude: zone.latitude, longitude: zone.longitude }}
            title={zone.name}
          >
            <View style={[styles.zoneMarker, { backgroundColor: zone.type === "safe" ? C.safe : C.primary }]}>
              <Ionicons name={zone.type === "safe" ? "shield-checkmark" : "warning"} size={14} color="#fff" />
            </View>
          </Marker>
          <Circle
            center={{ latitude: zone.latitude, longitude: zone.longitude }}
            radius={zone.radius}
            fillColor={zone.type === "safe" ? "rgba(45, 206, 137, 0.15)" : "rgba(224, 45, 45, 0.15)"}
            strokeColor={zone.type === "safe" ? C.safe : C.primary}
            strokeWidth={2}
          />
        </React.Fragment>
      ))}
    </MapView>
  );
}

interface RouteMapProps {
  mapRef: React.RefObject<MapView>;
  initialRegion: { latitude: number; longitude: number; latitudeDelta: number; longitudeDelta: number };
  route: RouteState;
}

export function RouteMap({ mapRef, initialRegion, route }: RouteMapProps) {
  return (
    <MapView
      ref={mapRef}
      style={StyleSheet.absoluteFill}
      initialRegion={initialRegion}
      customMapStyle={darkMapStyle}
      showsUserLocation={true}
    >
      {route.isActive && route.startLocation && (
        <Marker coordinate={route.startLocation} title="Start">
          <View style={styles.markerStart}>
            <Ionicons name="location" size={18} color="#fff" />
          </View>
        </Marker>
      )}
      {route.isActive && route.endLocation && (
        <Marker coordinate={route.endLocation} title="Destination">
          <View style={styles.markerEnd}>
            <Ionicons name="flag" size={18} color="#fff" />
          </View>
        </Marker>
      )}
      {route.isActive && route.startLocation && route.endLocation && (
        <Polyline
          coordinates={[route.startLocation, route.endLocation]}
          strokeColor={C.primary}
          strokeWidth={4}
          lineDashPattern={[12, 6]}
        />
      )}
    </MapView>
  );
}

interface SafetyMapProps {
  mapRef: React.RefObject<MapView>;
  initialRegion: { latitude: number; longitude: number; latitudeDelta: number; longitudeDelta: number };
  safeZones: SafeZone[];
  emergencyServices: EmergencyService[];
  pendingLocation: { latitude: number; longitude: number } | null;
  onPress: (event: any) => void;
}

export function SafetyMap({ mapRef, initialRegion, safeZones, emergencyServices, pendingLocation, onPress }: SafetyMapProps) {
  return (
    <MapView
      ref={mapRef}
      style={StyleSheet.absoluteFill}
      initialRegion={initialRegion}
      customMapStyle={darkMapStyle}
      onPress={onPress}
      showsUserLocation={true}
    >
      {safeZones.map((zone) => (
        <React.Fragment key={zone.id}>
          <Marker
            coordinate={{ latitude: zone.latitude, longitude: zone.longitude }}
            title={zone.name}
            description={zone.type === "safe" ? "Safe Zone" : "Unsafe Zone"}
          >
            <View style={[styles.zoneMarker, { backgroundColor: zone.type === "safe" ? C.safe : C.primary }]}>
              <Ionicons name={zone.type === "safe" ? "shield-checkmark" : "warning"} size={14} color="#fff" />
            </View>
          </Marker>
          <Circle
            center={{ latitude: zone.latitude, longitude: zone.longitude }}
            radius={zone.radius}
            fillColor={zone.type === "safe" ? "rgba(45, 206, 137, 0.15)" : "rgba(224, 45, 45, 0.15)"}
            strokeColor={zone.type === "safe" ? C.safe : C.primary}
            strokeWidth={2}
          />
        </React.Fragment>
      ))}
      {emergencyServices.map((svc) => (
        <Marker
          key={`svc-${svc.id}`}
          coordinate={{ latitude: svc.latitude, longitude: svc.longitude }}
          title={svc.name}
          description={svc.phone ?? undefined}
        >
          <View style={[styles.serviceMarker, { backgroundColor: getServiceColor(svc.type) }]}>
            <Ionicons name={getServiceIcon(svc.type) as any} size={12} color="#fff" />
          </View>
        </Marker>
      ))}
      {pendingLocation && (
        <Marker coordinate={pendingLocation}>
          <View style={styles.pendingMarker}>
            <Ionicons name="add" size={16} color="#fff" />
          </View>
        </Marker>
      )}
    </MapView>
  );
}

const darkMapStyle = [
  { elementType: "geometry", stylers: [{ color: "#0d1b2a" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#8a9bac" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#0a1628" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#1a2b40" }] },
  { featureType: "road.arterial", elementType: "geometry", stylers: [{ color: "#243858" }] },
  { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#2d4a6e" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#0a1628" }] },
  { featureType: "poi", elementType: "geometry", stylers: [{ color: "#132038" }] },
];

const styles = StyleSheet.create({
  markerStart: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: C.safe,
    alignItems: "center",
    justifyContent: "center",
  },
  markerEnd: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: C.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  zoneMarker: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  pendingMarker: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: C.secondary,
    alignItems: "center",
    justifyContent: "center",
  },
  serviceMarker: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.6)",
  },
});
