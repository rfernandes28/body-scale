import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { DatePickerModal } from "@/components/date-picker-modal";
import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { Spacing } from "@/constants/theme";
import { useUsuariosDB, type NivelActividad } from "@/db/usuarios";
import { useTheme } from "@/hooks/use-theme";
import { ETIQUETAS_ACTIVIDAD } from "@/lib/calculos";

const NIVELES: NivelActividad[] = [
  "SEDENTARIO",
  "LEVE",
  "MODERADO",
  "INTENSO",
  "EXTREMO",
];

function formatearFechaDisplay(d: Date): string {
  return d.toLocaleDateString("es-ES", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function validarAltura(texto: string): boolean {
  const h = parseFloat(texto);
  return h >= 100 && h <= 230;
}

export default function NuevoPerfil() {
  const db = useUsuariosDB();
  const insets = useSafeAreaInsets();
  const theme = useTheme();

  const [nombre, setNombre] = useState("");
  const [fecha, setFecha] = useState(new Date(1990, 0, 1));
  const [mostrarPicker, setMostrarPicker] = useState(false);
  const [genero, setGenero] = useState<"M" | "F" | null>(null);
  const [alturaTexto, setAlturaTexto] = useState("");
  const [actividad, setActividad] = useState<NivelActividad>("MODERADO");
  const [mostrarDropdown, setMostrarDropdown] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  async function guardar() {
    setError("");
    if (!nombre.trim()) {
      setError("El nombre es obligatorio.");
      return;
    }
    if (!genero) {
      setError("Selecciona el género.");
      return;
    }

    const edad = new Date().getFullYear() - fecha.getFullYear();
    if (edad < 1 || edad > 120) {
      setError("Fecha de nacimiento fuera de rango.");
      return;
    }

    if (!validarAltura(alturaTexto)) {
      setError("Altura debe estar entre 100 y 230 cm.");
      return;
    }

    setGuardando(true);
    try {
      await db.crear({
        nombre: nombre.trim(),
        fecha_nacimiento: fecha.toISOString().split("T")[0],
        genero,
        altura_cm: parseFloat(alturaTexto),
        nivel_actividad: actividad,
      });
      router.back();
    } catch {
      Alert.alert("Error", "No se pudo guardar el perfil.");
    } finally {
      setGuardando(false);
    }
  }

  const inputStyle = [
    styles.input,
    { backgroundColor: theme.backgroundElement, color: theme.text },
  ];

  return (
    <ThemedView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.kav}
        keyboardVerticalOffset={Platform.OS === "ios" ? 88 : 0}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scroll,
            { paddingBottom: insets.bottom + Spacing.five + Spacing.two },
          ]}
          keyboardShouldPersistTaps="handled"
        >
          <ThemedText
            type="small"
            themeColor="textSecondary"
            style={styles.etiqueta}
          >
            NOMBRE
          </ThemedText>
          <TextInput
            style={inputStyle}
            placeholder="Nombre completo"
            placeholderTextColor={theme.textSecondary}
            value={nombre}
            onChangeText={setNombre}
            autoCapitalize="words"
          />

          <ThemedText
            type="small"
            themeColor="textSecondary"
            style={styles.etiqueta}
          >
            FECHA DE NACIMIENTO
          </ThemedText>
          <Pressable
            style={[inputStyle, styles.botonFecha]}
            onPress={() => setMostrarPicker(true)}
          >
            <ThemedText style={{ color: theme.text }}>
              {formatearFechaDisplay(fecha)}
            </ThemedText>
            <MaterialCommunityIcons
              name="calendar-outline"
              size={20}
              color={theme.textSecondary}
            />
          </Pressable>
          <DatePickerModal
            visible={mostrarPicker}
            date={fecha}
            onConfirm={(d) => {
              setFecha(d);
              setMostrarPicker(false);
            }}
            onDismiss={() => setMostrarPicker(false)}
          />

          <ThemedText
            type="small"
            themeColor="textSecondary"
            style={styles.etiqueta}
          >
            GÉNERO
          </ThemedText>
          <View style={styles.selectorGenero}>
            {(["M", "F"] as const).map((g) => (
              <Pressable
                key={g}
                style={[
                  styles.botonGenero,
                  {
                    backgroundColor:
                      genero === g ? "#34C759" : theme.backgroundElement,
                  },
                ]}
                onPress={() => setGenero(g)}
              >
                <MaterialCommunityIcons
                  name={g === "M" ? "gender-male" : "gender-female"}
                  size={18}
                  color={genero === g ? "#fff" : theme.text}
                />
                <ThemedText
                  style={[
                    styles.textoGenero,
                    { color: genero === g ? "#fff" : theme.text },
                  ]}
                >
                  {g === "M" ? "Masculino" : "Femenino"}
                </ThemedText>
              </Pressable>
            ))}
          </View>

          <ThemedText
            type="small"
            themeColor="textSecondary"
            style={styles.etiqueta}
          >
            ALTURA (cm)
          </ThemedText>
          <TextInput
            style={inputStyle}
            placeholder="Ej: 175"
            placeholderTextColor={theme.textSecondary}
            value={alturaTexto}
            onChangeText={setAlturaTexto}
            keyboardType="numeric"
            maxLength={5}
          />

          <ThemedText
            type="small"
            themeColor="textSecondary"
            style={styles.etiqueta}
          >
            NIVEL DE ACTIVIDAD
          </ThemedText>
          <Pressable
            style={[inputStyle, styles.botonDropdown]}
            onPress={() => setMostrarDropdown(true)}
          >
            <ThemedText style={{ color: theme.text }}>
              {ETIQUETAS_ACTIVIDAD[actividad]}
            </ThemedText>
            <MaterialCommunityIcons
              name="chevron-down"
              size={20}
              color={theme.textSecondary}
            />
          </Pressable>
          <Modal
            visible={mostrarDropdown}
            transparent
            animationType="fade"
            onRequestClose={() => setMostrarDropdown(false)}
          >
            <Pressable
              style={styles.modalOverlay}
              onPress={() => setMostrarDropdown(false)}
            >
              <View
                style={[
                  styles.modalContent,
                  { backgroundColor: theme.backgroundElement },
                ]}
              >
                {NIVELES.map((n) => (
                  <Pressable
                    key={n}
                    style={[
                      styles.opcionDropdown,
                      {
                        backgroundColor:
                          actividad === n ? "#34C759" : "transparent",
                      },
                    ]}
                    onPress={() => {
                      setActividad(n);
                      setMostrarDropdown(false);
                    }}
                  >
                    <ThemedText
                      style={[
                        styles.textoOpcion,
                        { color: actividad === n ? "#fff" : theme.text },
                      ]}
                    >
                      {ETIQUETAS_ACTIVIDAD[n]}
                    </ThemedText>
                    {actividad === n && (
                      <MaterialCommunityIcons
                        name="check"
                        size={18}
                        color="#fff"
                      />
                    )}
                  </Pressable>
                ))}
              </View>
            </Pressable>
          </Modal>

          {error ? <ThemedText style={styles.error}>{error}</ThemedText> : null}

          <Pressable
            style={({ pressed }) => [
              styles.botonGuardar,
              { opacity: pressed || guardando ? 0.75 : 1 },
            ]}
            disabled={guardando}
            onPress={guardar}
          >
            <ThemedText style={styles.botonTexto}>
              {guardando ? "Guardando..." : "Crear perfil"}
            </ThemedText>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  kav: { flex: 1 },
  scroll: { padding: Spacing.three, gap: Spacing.one },
  etiqueta: { marginTop: Spacing.two, letterSpacing: 0.5 },
  input: {
    borderRadius: 12,
    padding: Spacing.three,
    fontSize: 16,
    marginTop: 6,
  },
  selectorGenero: { flexDirection: "row", gap: Spacing.two, marginTop: 6 },
  botonGenero: {
    flex: 1,
    padding: Spacing.three,
    borderRadius: 12,
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    gap: 6,
  },
  textoGenero: { fontWeight: "600", fontSize: 15 },
  botonDropdown: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
  modalContent: {
    borderRadius: 16,
    minWidth: 280,
    maxWidth: "85%",
    maxHeight: "60%",
    overflow: "hidden",
    elevation: 10,
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
  opcionDropdown: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: Spacing.three,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(0, 0, 0, 0.1)",
  },
  textoOpcion: { fontSize: 15, flex: 1, fontWeight: "500" },
  error: { color: "#FF3B30", textAlign: "center", marginTop: Spacing.two },
  botonFecha: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  botonGuardar: {
    backgroundColor: "#34C759",
    padding: Spacing.three,
    borderRadius: 14,
    alignItems: "center",
    marginTop: Spacing.three,
  },
  botonTexto: { color: "#fff", fontSize: 16, fontWeight: "700" },
});
