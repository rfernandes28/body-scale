import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { BottomTabInset, Spacing } from "@/constants/theme";
import { useTema, type ModoTema } from "@/context/tema-context";
import { useUsuarioActual } from "@/context/usuario-context";
import { useUsuariosDB, type Usuario } from "@/db/usuarios";
import { useTheme } from "@/hooks/use-theme";
import { ETIQUETAS_ACTIVIDAD } from "@/lib/calculos";

const COLORES_AVATAR = ["#5B8DEF"];

function Avatar({ nombre, size = 52 }: { nombre: string; size?: number }) {
  const iniciales = nombre
    .trim()
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
  const color = COLORES_AVATAR[nombre.charCodeAt(0) % COLORES_AVATAR.length];
  return (
    <View
      style={[
        styles.avatar,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
        },
      ]}
    >
      <ThemedText
        style={[styles.avatarTexto, { fontSize: size * 0.36, color: "#fff" }]}
      >
        {iniciales}
      </ThemedText>
    </View>
  );
}

const OPCIONES_TEMA: { modo: ModoTema; icono: string; label: string }[] = [
  { modo: "light", icono: "weather-sunny", label: "Claro" },
  { modo: "dark", icono: "weather-night", label: "Oscuro" },
  { modo: "system", icono: "cellphone", label: "Sistema" },
];

export default function Perfiles() {
  const { usuario: activo, setUsuario } = useUsuarioActual();
  const db = useUsuariosDB();
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const { modo, setModo } = useTema();
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [cargando, setCargando] = useState(false);

  const cargar = useCallback(async () => {
    setCargando(true);
    const lista = await db.obtenerTodos();
    setUsuarios(lista);
    setCargando(false);
  }, [db]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  function cambiarPerfil(u: Usuario) {
    setUsuario(u);
    router.replace("/(tabs)/inicio");
  }

  function confirmarEliminar(u: Usuario) {
    Alert.alert(
      "Eliminar perfil",
      `¿Eliminar a ${u.nombre}? Se borrarán todas sus mediciones.`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Eliminar",
          style: "destructive",
          onPress: async () => {
            await db.eliminar(u.id);
            if (activo?.id === u.id) setUsuario(null);
            cargar();
          },
        },
      ],
    );
  }

  function calcularEdad(fechaNacimiento: string): number {
    const hoy = new Date();
    const nac = new Date(fechaNacimiento);
    let edad = hoy.getFullYear() - nac.getFullYear();
    if (hoy.getMonth() - nac.getMonth() < 0) edad--;
    return edad;
  }

  return (
    <ThemedView style={styles.container}>
      <FlatList
        data={usuarios}
        keyExtractor={(u) => u.id.toString()}
        refreshControl={
          <RefreshControl refreshing={cargando} onRefresh={cargar} />
        }
        contentContainerStyle={[
          styles.lista,
          {
            paddingTop: insets.top + Spacing.three,
            paddingBottom: insets.bottom + BottomTabInset + 24,
          },
        ]}
        ListHeaderComponent={
          <View style={styles.headerFila}>
            <ThemedText type="subtitle" style={styles.titulo}>
              Perfiles
            </ThemedText>
            <Pressable
              style={({ pressed }) => [
                styles.botonPlus,
                { opacity: pressed ? 0.75 : 1 },
              ]}
              hitSlop={8}
              onPress={() => router.push("/perfil/nuevo")}
            >
              <MaterialCommunityIcons
                name="account-multiple-plus"
                size={20}
                color="#fff"
              />
            </Pressable>
          </View>
        }
        renderItem={({ item }) => {
          const esActivo = activo?.id === item.id;
          return (
            <ThemedView
              type="backgroundElement"
              style={[styles.fila, esActivo && styles.filaActiva]}
            >
              <Avatar nombre={item.nombre} />
              <View style={styles.info}>
                <View style={styles.filaEncabezado}>
                  <ThemedText style={styles.nombre}>{item.nombre}</ThemedText>
                  {esActivo && (
                    <View style={styles.badge}>
                      <ThemedText style={styles.badgeTexto}>Activo</ThemedText>
                    </View>
                  )}
                </View>
                <ThemedText themeColor="textSecondary" type="small">
                  {item.genero === "M" ? "Hombre" : "Mujer"} ·{" "}
                  {calcularEdad(item.fecha_nacimiento)} años · {item.altura_cm}{" "}
                  cm
                </ThemedText>
                <ThemedText themeColor="textSecondary" type="small">
                  {ETIQUETAS_ACTIVIDAD[item.nivel_actividad]}
                </ThemedText>
              </View>
              <View style={styles.acciones}>
                {!esActivo && (
                  <Pressable
                    onPress={() => cambiarPerfil(item)}
                    style={[styles.botonAccion, styles.botonUsarPill]}
                    hitSlop={4}
                  >
                    <ThemedText style={styles.botonSeleccionar}>
                      Usar
                    </ThemedText>
                  </Pressable>
                )}
                <Pressable
                  onPress={() => router.push(`/perfil/${item.id}`)}
                  style={styles.botonIcono}
                  hitSlop={4}
                >
                  <MaterialCommunityIcons
                    name="pencil-outline"
                    size={18}
                    color={theme.textSecondary}
                  />
                </Pressable>
                <Pressable
                  onPress={() => confirmarEliminar(item)}
                  style={styles.botonIcono}
                  hitSlop={4}
                >
                  <MaterialCommunityIcons
                    name="trash-can-outline"
                    size={18}
                    color="#FF3B30"
                  />
                </Pressable>
              </View>
            </ThemedView>
          );
        }}
        ListEmptyComponent={
          !cargando ? (
            <View style={styles.vacio}>
              <MaterialCommunityIcons
                name="account-outline"
                size={48}
                color={theme.textSecondary}
              />
              <ThemedText themeColor="textSecondary" style={styles.vacioTexto}>
                No hay perfiles.
              </ThemedText>
            </View>
          ) : null
        }
        ListFooterComponent={
          <ThemedView type="backgroundElement" style={styles.cardApariencia}>
            <ThemedText style={styles.aparienciaTitulo}>Apariencia</ThemedText>
            <View style={styles.aparienciaOpciones}>
              {OPCIONES_TEMA.map((op) => {
                const activo = modo === op.modo;
                return (
                  <Pressable
                    key={op.modo}
                    style={[
                      styles.aparienciaOpcion,
                      {
                        backgroundColor: activo
                          ? "#4b4d4c"
                          : theme.backgroundSelected,
                      },
                    ]}
                    onPress={() => setModo(op.modo)}
                  >
                    <MaterialCommunityIcons
                      name={op.icono as any}
                      size={20}
                      color={activo ? "#fff" : theme.textSecondary}
                    />
                    <ThemedText
                      style={[
                        styles.aparienciaLabel,
                        { color: activo ? "#fff" : theme.textSecondary },
                      ]}
                    >
                      {op.label}
                    </ThemedText>
                  </Pressable>
                );
              })}
            </View>
          </ThemedView>
        }
      />
    </ThemedView>
  );
}

const CARD_SHADOW = {
  shadowColor: "#000",
  shadowOpacity: 0.07,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 3 },
  elevation: 3,
} as const;

const styles = StyleSheet.create({
  container: { flex: 1 },
  lista: { paddingHorizontal: Spacing.three, gap: Spacing.two + 4 },
  headerFila: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.two,
  },
  titulo: { letterSpacing: -0.3 },
  botonPlus: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: "#4b4d4c",
    justifyContent: "center",
    alignItems: "center",
    elevation: 5,
  },
  fila: {
    borderRadius: 20,
    padding: Spacing.three,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.two,
    ...CARD_SHADOW,
  },
  filaActiva: { borderWidth: 2, borderColor: "#34C759" },
  avatar: { justifyContent: "center", alignItems: "center" },
  avatarTexto: { fontWeight: "bold" },
  info: { flex: 1, gap: 3 },
  filaEncabezado: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.one,
  },
  nombre: { fontSize: 17, fontWeight: "700", letterSpacing: -0.2 },
  badge: {
    backgroundColor: "#34C759",
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  badgeTexto: { color: "#fff", fontSize: 11, fontWeight: "700" },
  acciones: {
    flexDirection: "column",
    alignItems: "flex-end",
    gap: Spacing.one,
  },
  botonAccion: {},
  botonUsarPill: {
    backgroundColor: "#34C759",
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  botonSeleccionar: { color: "#fff", fontWeight: "700", fontSize: 13 },
  botonIcono: {
    width: 32,
    height: 32,
    justifyContent: "center",
    alignItems: "center",
  },
  botonIconoTexto: { fontSize: 16 },
  vacio: { alignItems: "center", gap: Spacing.two, paddingTop: Spacing.five },
  vacioIcono: { fontSize: 40 },
  vacioTexto: { textAlign: "center" },
  cardApariencia: {
    borderRadius: 20,
    padding: Spacing.three,
    gap: Spacing.two,
    marginTop: Spacing.two + 4,
    ...CARD_SHADOW,
  },
  aparienciaTitulo: { fontSize: 15, fontWeight: "700", letterSpacing: -0.2 },
  aparienciaOpciones: { flexDirection: "row", gap: Spacing.one + 4 },
  aparienciaOpcion: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: Spacing.two + 2,
    borderRadius: 14,
  },
  aparienciaLabel: { fontSize: 12, fontWeight: "600" },
});
