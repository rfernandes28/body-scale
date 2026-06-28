import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { Spacing } from "@/constants/theme";
import { useUsuarioActual } from "@/context/usuario-context";
import { useUsuariosDB, type Usuario } from "@/db/usuarios";
import { useTheme } from "@/hooks/use-theme";

const COLORES_AVATAR = ["#5B8DEF"];

function Avatar({ nombre, size = 56 }: { nombre: string; size?: number }) {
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
          borderRadius: size * 0.32,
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

export default function SeleccionUsuario() {
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [cargando, setCargando] = useState(true);
  const db = useUsuariosDB();
  const { setUsuario } = useUsuarioActual();
  const insets = useSafeAreaInsets();
  const theme = useTheme();

  const cargar = useCallback(async () => {
    setCargando(true);
    const lista = await db.obtenerTodos();
    setUsuarios(lista);
    setCargando(false);
  }, [db]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  function seleccionar(u: Usuario) {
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
            cargar();
          },
        },
      ],
    );
  }

  return (
    <ThemedView style={[styles.container, { paddingTop: insets.top }]}>
      <FlatList
        data={usuarios}
        keyExtractor={(u) => u.id.toString()}
        contentContainerStyle={[
          styles.lista,
          { paddingBottom: insets.bottom + Spacing.four },
        ]}
        refreshing={cargando}
        onRefresh={cargar}
        ListHeaderComponent={
          <View style={styles.encabezado}>
            <View style={styles.encabezadoFila}>
              <View style={styles.logoFila}>
                <View style={styles.logoIcono}>
                  <Image
                    source={require("../../assets/images/logo-balanza.png")}
                    style={styles.logoImagen}
                  />
                </View>
                <ThemedText style={styles.appTitulo}>BodyScale</ThemedText>
              </View>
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
            <ThemedText themeColor="textSecondary" style={styles.appSubtitulo}>
              ¿Quién va a pesarse hoy?
            </ThemedText>
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            style={({ pressed }) => [
              styles.fila,
              {
                backgroundColor: theme.backgroundElement,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
            onPress={() => seleccionar(item)}
            onLongPress={() => confirmarEliminar(item)}
          >
            <Avatar nombre={item.nombre} />
            <View style={styles.info}>
              <ThemedText style={styles.nombre}>{item.nombre}</ThemedText>
              <ThemedText themeColor="textSecondary" type="small">
                {item.genero === "M" ? "Hombre" : "Mujer"} · {item.altura_cm} cm
              </ThemedText>
            </View>
            <MaterialCommunityIcons
              name="chevron-right"
              size={20}
              color={theme.textSecondary}
            />
          </Pressable>
        )}
        ListEmptyComponent={
          !cargando ? (
            <View style={styles.vacio}>
              <View style={styles.vacioPill}>
                <MaterialCommunityIcons
                  name="account-plus-outline"
                  size={32}
                  color="#34C759"
                />
              </View>
              <ThemedText style={styles.vacioTitulo}>Sin perfiles</ThemedText>
              <ThemedText themeColor="textSecondary" style={styles.vacioDesc}>
                Crea tu primer perfil para comenzar a registrar tu progreso.
              </ThemedText>
              <Pressable
                style={({ pressed }) => [
                  styles.botonCrear,
                  { opacity: pressed ? 0.8 : 1 },
                ]}
                onPress={() => router.push("/perfil/nuevo")}
              >
                <MaterialCommunityIcons name="plus" size={18} color="#fff" />
                <ThemedText style={styles.botonCrearTexto}>
                  Crear perfil
                </ThemedText>
              </Pressable>
            </View>
          ) : null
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

  encabezado: {
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.two,
    gap: 6,
  },
  encabezadoFila: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  logoFila: { flexDirection: "row", alignItems: "center", gap: Spacing.two },
  logoIcono: {
    width: 50,
    height: 50,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  logoImagen: {
    width: 50,
    height: 50,
    borderRadius: 6,
  },
  appTitulo: { fontSize: 22, fontWeight: "800", letterSpacing: -0.5 },
  appSubtitulo: { fontSize: 14 },

  botonPlus: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: "#4b4d4c",
    justifyContent: "center",
    alignItems: "center",
    elevation: 5,
  },

  lista: { paddingHorizontal: Spacing.three, gap: Spacing.two + 4 },

  fila: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.three,
    borderRadius: 20,
    gap: Spacing.two + 4,
    ...CARD_SHADOW,
  },
  avatar: { justifyContent: "center", alignItems: "center" },
  avatarTexto: { fontWeight: "bold" },
  info: { flex: 1, gap: 3 },
  nombre: { fontSize: 17, fontWeight: "700", letterSpacing: -0.2 },

  vacio: {
    alignItems: "center",
    paddingTop: Spacing.six,
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
  },
  vacioPill: {
    width: 72,
    height: 72,
    borderRadius: 24,
    backgroundColor: "#34C75918",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: Spacing.one,
  },
  vacioTitulo: { fontSize: 20, fontWeight: "700", letterSpacing: -0.3 },
  vacioDesc: { textAlign: "center", lineHeight: 22, fontSize: 14 },
  botonCrear: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#34C759",
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + 2,
    borderRadius: 14,
    marginTop: Spacing.one,
    shadowColor: "#34C759",
    shadowOpacity: 0.35,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 5,
  },
  botonCrearTexto: { color: "#fff", fontSize: 15, fontWeight: "700" },
});
