import React, { useState } from "react";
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
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import Animated, { FadeInDown, FadeInRight } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { C } from "@/constants/colors";
import { useApp, EmergencyContact } from "@/context/AppContext";

const RELATIONS = ["Mother", "Father", "Sister", "Brother", "Friend", "Partner", "Other"];

export default function ContactsScreen() {
  const insets = useSafeAreaInsets();
  const { contacts, addContact, updateContact, deleteContact, callContact, smsContact } = useApp();
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [relation, setRelation] = useState("Friend");

  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const bottomPadding = Platform.OS === "web" ? 84 + 34 : insets.bottom;

  function openAdd() {
    setEditingId(null);
    setName("");
    setPhone("");
    setRelation("Friend");
    setShowModal(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }

  function openEdit(contact: EmergencyContact) {
    setEditingId(contact.id);
    setName(contact.name);
    setPhone(contact.phone);
    setRelation(contact.relation);
    setShowModal(true);
  }

  function handleSave() {
    if (!name.trim() || !phone.trim()) {
      Alert.alert("Required", "Please enter name and phone number.");
      return;
    }
    if (editingId) {
      updateContact(editingId, { name: name.trim(), phone: phone.trim(), relation });
    } else {
      addContact({ name: name.trim(), phone: phone.trim(), relation });
    }
    setShowModal(false);
  }

  function handleDelete(contact: EmergencyContact) {
    Alert.alert(
      "Remove Contact",
      `Remove ${contact.name} from emergency contacts?`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Remove", style: "destructive", onPress: () => deleteContact(contact.id) },
      ]
    );
  }

  const isPrimary = (index: number) => index === 0;

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={{ paddingTop: topPadding + 16, paddingBottom: bottomPadding + 16 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Emergency Contacts</Text>
            <Text style={styles.subtitle}>Alerted immediately when SOS is triggered</Text>
          </View>
          <TouchableOpacity style={styles.addButton} onPress={openAdd} activeOpacity={0.8}>
            <Ionicons name="add" size={22} color="#fff" />
          </TouchableOpacity>
        </View>

        {contacts.length === 0 ? (
          <Animated.View entering={FadeInDown.duration(400)} style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <Ionicons name="people-outline" size={40} color={C.textMuted} />
            </View>
            <Text style={styles.emptyTitle}>No emergency contacts</Text>
            <Text style={styles.emptyText}>Add trusted people who will be notified in an emergency</Text>
            <TouchableOpacity style={styles.emptyAddButton} onPress={openAdd} activeOpacity={0.85}>
              <Ionicons name="add-circle" size={18} color={C.primary} />
              <Text style={styles.emptyAddText}>Add First Contact</Text>
            </TouchableOpacity>
          </Animated.View>
        ) : (
          <View style={styles.contactsList}>
            {contacts.map((contact, index) => (
              <Animated.View
                key={contact.id}
                entering={FadeInDown.duration(300).delay(index * 60)}
              >
                <ContactCard
                  contact={contact}
                  isPrimary={isPrimary(index)}
                  onCall={() => callContact(contact)}
                  onSMS={() => smsContact(contact)}
                  onEdit={() => openEdit(contact)}
                  onDelete={() => handleDelete(contact)}
                />
              </Animated.View>
            ))}
          </View>
        )}

        {contacts.length > 0 && (
          <View style={styles.infoBox}>
            <Ionicons name="information-circle" size={16} color={C.textMuted} />
            <Text style={styles.infoText}>
              {contacts[0].name} is your primary contact and will be called first in an emergency.
            </Text>
          </View>
        )}
      </ScrollView>

      <Modal
        visible={showModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { paddingBottom: insets.bottom + 24 }]}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{editingId ? "Edit Contact" : "Add Contact"}</Text>
              <TouchableOpacity onPress={() => setShowModal(false)}>
                <Ionicons name="close" size={24} color={C.textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={styles.modalForm}>
              <View style={styles.formGroup}>
                <Text style={styles.label}>Name</Text>
                <TextInput
                  style={styles.input}
                  value={name}
                  onChangeText={setName}
                  placeholder="Full name"
                  placeholderTextColor={C.textMuted}
                  autoCapitalize="words"
                />
              </View>
              <View style={styles.formGroup}>
                <Text style={styles.label}>Phone</Text>
                <TextInput
                  style={styles.input}
                  value={phone}
                  onChangeText={setPhone}
                  placeholder="+1 (555) 000-0000"
                  placeholderTextColor={C.textMuted}
                  keyboardType="phone-pad"
                />
              </View>
              <View style={styles.formGroup}>
                <Text style={styles.label}>Relationship</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.relationsRow}>
                  {RELATIONS.map((r) => (
                    <TouchableOpacity
                      key={r}
                      style={[styles.relationChip, relation === r && styles.relationChipActive]}
                      onPress={() => { setRelation(r); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
                      activeOpacity={0.8}
                    >
                      <Text style={[styles.relationChipText, relation === r && styles.relationChipTextActive]}>{r}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            </View>

            <TouchableOpacity style={styles.saveButton} onPress={handleSave} activeOpacity={0.85}>
              <Text style={styles.saveButtonText}>{editingId ? "Save Changes" : "Add Contact"}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function ContactCard({
  contact,
  isPrimary,
  onCall,
  onSMS,
  onEdit,
  onDelete,
}: {
  contact: EmergencyContact;
  isPrimary: boolean;
  onCall: () => void;
  onSMS: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const initials = contact.name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);

  return (
    <View style={[styles.card, isPrimary && styles.cardPrimary]}>
      {isPrimary && (
        <View style={styles.primaryBadge}>
          <Ionicons name="star" size={10} color={C.warning} />
          <Text style={styles.primaryBadgeText}>PRIMARY</Text>
        </View>
      )}
      <View style={styles.cardContent}>
        <View style={[styles.avatar, isPrimary && styles.avatarPrimary]}>
          <Text style={styles.avatarText}>{initials}</Text>
        </View>
        <View style={styles.cardInfo}>
          <Text style={styles.contactName}>{contact.name}</Text>
          <Text style={styles.contactRelation}>{contact.relation}</Text>
          <Text style={styles.contactPhone}>{contact.phone}</Text>
        </View>
        <View style={styles.cardActions}>
          <TouchableOpacity style={styles.actionBtn} onPress={onCall} activeOpacity={0.8}>
            <Ionicons name="call" size={18} color={C.safe} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionBtn} onPress={onSMS} activeOpacity={0.8}>
            <Ionicons name="chatbubble" size={18} color={C.primary} />
          </TouchableOpacity>
        </View>
      </View>
      <View style={styles.cardFooter}>
        <TouchableOpacity onPress={onEdit} style={styles.footerBtn} activeOpacity={0.8}>
          <Ionicons name="create-outline" size={15} color={C.textSecondary} />
          <Text style={styles.footerBtnText}>Edit</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={onDelete} style={styles.footerBtn} activeOpacity={0.8}>
          <Ionicons name="trash-outline" size={15} color={C.primary} />
          <Text style={[styles.footerBtnText, { color: C.primary }]}>Remove</Text>
        </TouchableOpacity>
      </View>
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
    marginBottom: 24,
  },
  title: {
    color: C.text,
    fontFamily: "Inter_700Bold",
    fontSize: 24,
    letterSpacing: -0.5,
  },
  subtitle: {
    color: C.textSecondary,
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    marginTop: 2,
  },
  addButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: C.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  contactsList: {
    paddingHorizontal: 16,
    gap: 12,
  },
  card: {
    backgroundColor: C.surface,
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: C.border,
  },
  cardPrimary: {
    borderColor: C.primary,
    backgroundColor: "rgba(224, 45, 45, 0.06)",
  },
  primaryBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: "rgba(245, 166, 35, 0.15)",
    borderBottomWidth: 1,
    borderBottomColor: "rgba(245, 166, 35, 0.2)",
  },
  primaryBadgeText: {
    color: C.warning,
    fontFamily: "Inter_700Bold",
    fontSize: 10,
    letterSpacing: 1,
  },
  cardContent: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    gap: 12,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: C.borderLight,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarPrimary: {
    backgroundColor: "rgba(224, 45, 45, 0.2)",
  },
  avatarText: {
    color: C.text,
    fontFamily: "Inter_700Bold",
    fontSize: 16,
  },
  cardInfo: { flex: 1 },
  contactName: {
    color: C.text,
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
  },
  contactRelation: {
    color: C.textSecondary,
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    marginTop: 2,
  },
  contactPhone: {
    color: C.textMuted,
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    marginTop: 1,
  },
  cardActions: {
    flexDirection: "row",
    gap: 8,
  },
  actionBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: C.surfaceElevated,
    alignItems: "center",
    justifyContent: "center",
  },
  cardFooter: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: C.border,
  },
  footerBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    padding: 10,
  },
  footerBtnText: {
    color: C.textSecondary,
    fontFamily: "Inter_500Medium",
    fontSize: 13,
  },
  emptyState: {
    alignItems: "center",
    paddingHorizontal: 32,
    paddingTop: 60,
    gap: 12,
  },
  emptyIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: C.surface,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: C.border,
  },
  emptyTitle: {
    color: C.text,
    fontFamily: "Inter_600SemiBold",
    fontSize: 18,
    textAlign: "center",
  },
  emptyText: {
    color: C.textSecondary,
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
  },
  emptyAddButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(224, 45, 45, 0.12)",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(224, 45, 45, 0.3)",
    marginTop: 8,
  },
  emptyAddText: {
    color: C.primary,
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
  },
  infoBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    marginHorizontal: 16,
    marginTop: 16,
    padding: 12,
    backgroundColor: C.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: C.border,
  },
  infoText: {
    color: C.textMuted,
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    flex: 1,
    lineHeight: 18,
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
    paddingTop: 12,
    paddingHorizontal: 20,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: C.border,
  },
  modalHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: C.border,
    alignSelf: "center",
    marginBottom: 16,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 24,
  },
  modalTitle: {
    color: C.text,
    fontFamily: "Inter_700Bold",
    fontSize: 20,
  },
  modalForm: { gap: 16 },
  formGroup: { gap: 8 },
  label: {
    color: C.textSecondary,
    fontFamily: "Inter_500Medium",
    fontSize: 12,
    letterSpacing: 0.5,
    textTransform: "uppercase",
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
  relationsRow: { flexDirection: "row" },
  relationChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: C.surface,
    marginRight: 8,
    borderWidth: 1,
    borderColor: C.border,
  },
  relationChipActive: {
    backgroundColor: "rgba(224, 45, 45, 0.15)",
    borderColor: C.primary,
  },
  relationChipText: {
    color: C.textSecondary,
    fontFamily: "Inter_500Medium",
    fontSize: 13,
  },
  relationChipTextActive: {
    color: C.primary,
  },
  saveButton: {
    backgroundColor: C.primary,
    borderRadius: 14,
    padding: 16,
    alignItems: "center",
    marginTop: 24,
  },
  saveButtonText: {
    color: "#fff",
    fontFamily: "Inter_600SemiBold",
    fontSize: 16,
  },
});
