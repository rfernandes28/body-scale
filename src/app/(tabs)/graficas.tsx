import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { GraficoLinea } from "@/components/grafico-linea";
import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { BottomTabInset, Spacing } from "@/constants/theme";
import { useUsuarioActual } from "@/context/usuario-context";
import { useMedicionesDB, type Medicion } from "@/db/mediciones";
import { useTheme } from "@/hooks/use-theme";

type MetricaKey =
  | "peso_kg"
  | "bmi"
  | "grasa_pct"
  | "masa_muscular_kg"
  | "agua_pct"
  | "grasa_visceral"
  | "proteina_pct";

interface MetricaDef {
  key: MetricaKey;
  label: string;
  unidad: string;
  color: string;
  positiveIsGood: boolean;
}

const METRICAS: MetricaDef[] = [
  {
    key: "peso_kg",
    label: "Peso",
    unidad: "kg",
    color: "#2124de",
    positiveIsGood: false,
  },
  {
    key: "bmi",
    label: "IMC",
    unidad: "",
    color: "#FF9F0A",
    positiveIsGood: false,
  },
  {
    key: "grasa_pct",
    label: "Grasa",
    unidad: "%",
    color: "#FF6B6B",
    positiveIsGood: false,
  },
  {
    key: "masa_muscular_kg",
    label: "Músculo",
    unidad: "kg",
    color: "#34C759",
    positiveIsGood: true,
  },
  {
    key: "agua_pct",
    label: "Agua",
    unidad: "%",
    color: "#64B5F6",
    positiveIsGood: true,
  },
  {
    key: "grasa_visceral",
    label: "G. Visceral",
    unidad: "",
    color: "#FF3B30",
    positiveIsGood: false,
  },
  {
    key: "proteina_pct",
    label: "Proteína",
    unidad: "%",
    color: "#AF52DE",
    positiveIsGood: true,
  },
];

const PERIODOS = [
  { label: "7D", dias: 7 },
  { label: "30D", dias: 30 },
  { label: "90D", dias: 90 },
];

function formatFechaLarga(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getDate()).padStart(2, "0")}`;
}

export default function Graficas() {
  const { usuario } = useUsuarioActual();
  const medicionesDB = useMedicionesDB();
  const insets = useSafeAreaInsets();
  const theme = useTheme();

  const [mediciones, setMediciones] = useState<Medicion[]>([]);
  const [metricaIdx, setMetricaIdx] = useState(0);
  const [periodoIdx, setPeriodoIdx] = useState(1);

  useEffect(() => {
    if (!usuario) return;
    medicionesDB.obtenerPorUsuario(usuario.id, 200).then(setMediciones);
  }, [usuario]);

  const metrica = METRICAS[metricaIdx];
  const periodo = PERIODOS[periodoIdx];

  const datos = useMemo(() => {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - periodo.dias);
    return mediciones
      .filter((m) => {
        const val = m[metrica.key];
        return val != null && new Date(m.fecha) >= cutoff;
      })
      .map((m) => ({ fecha: m.fecha, valor: m[metrica.key] as number }))
      .reverse();
  }, [mediciones, metrica.key, periodo.dias]);

  const stats = useMemo(() => {
    if (datos.length === 0) return null;
    const vals = datos.map((d) => d.valor);
    const promedio = vals.reduce((a, b) => a + b, 0) / vals.length;
    const max = Math.max(...vals);
    const min = Math.min(...vals);
    const cambio = datos[datos.length - 1].valor - datos[0].valor;
    return { promedio, max, min, cambio };
  }, [datos]);

  const cambioColor = stats
    ? stats.cambio === 0
      ? theme.textSecondary
      : stats.cambio > 0 === metrica.positiveIsGood
        ? "#34C759"
        : "#FF3B30"
    : theme.textSecondary;

  if (!usuario) {
    return (
      <ThemedView style={styles.centrado}>
        <ThemedText themeColor="textSecondary">
          Sin perfil seleccionado.
        </ThemedText>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + Spacing.two }]}>
        <ThemedText style={styles.headerTitle}>Evolución</ThemedText>
        <ThemedText themeColor="textSecondary" style={styles.headerSub}>
          {usuario.nombre.split(" ")[0]}
        </ThemedText>
      </View>

      {/* Metric selector - horizontal scroll */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.metricaScroll}
        contentContainerStyle={styles.metricaContenido}
      >
        {METRICAS.map((m, i) => (
          <Pressable
            key={m.key}
            style={[
              styles.metricaBtn,
              metricaIdx === i && { borderBottomColor: m.color },
            ]}
            onPress={() => setMetricaIdx(i)}
          >
            <ThemedText
              style={[
                styles.metricaBtnTexto,
                metricaIdx === i && { color: m.color, fontWeight: "700" },
              ]}
            >
              {m.label}
            </ThemedText>
          </Pressable>
        ))}
      </ScrollView>

      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingBottom: insets.bottom + BottomTabInset + 24 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Period filter */}
        <View
          style={[
            styles.periodoFila,
            { backgroundColor: theme.backgroundSelected },
          ]}
        >
          {PERIODOS.map((p, i) => (
            <Pressable
              key={p.label}
              style={[
                styles.periodoBtn,
                periodoIdx === i && [
                  styles.periodoBtnActivo,
                  { backgroundColor: metrica.color },
                ],
              ]}
              onPress={() => setPeriodoIdx(i)}
            >
              <ThemedText
                style={[
                  styles.periodoBtnTexto,
                  { color: periodoIdx === i ? "#fff" : theme.textSecondary },
                ]}
              >
                {p.label}
              </ThemedText>
            </Pressable>
          ))}
        </View>

        {/* Date range */}
        {datos.length >= 2 && (
          <ThemedText themeColor="textSecondary" style={styles.rango}>
            {formatFechaLarga(datos[0].fecha)} →{" "}
            {formatFechaLarga(datos[datos.length - 1].fecha)}
          </ThemedText>
        )}

        {/* Chart */}
        <ThemedView type="backgroundElement" style={styles.chartCard}>
          {datos.length < 2 ? (
            <View style={styles.sinDatos}>
              <MaterialCommunityIcons
                name="chart-line-variant"
                size={44}
                color={theme.textSecondary}
              />
              <ThemedText
                themeColor="textSecondary"
                style={styles.sinDatosTexto}
              >
                Sin suficientes datos en este período
              </ThemedText>
            </View>
          ) : (
            <GraficoLinea
              datos={datos}
              color={metrica.color}
              height={210}
              unidad={metrica.unidad}
            />
          )}
        </ThemedView>

        {/* Stats */}
        {stats && (
          <ThemedView type="backgroundElement" style={styles.statsCard}>
            <ThemedText
              type="small"
              themeColor="textSecondary"
              style={styles.statsEncabezado}
            >
              Últimos {periodo.dias} días
            </ThemedText>
            <View style={styles.statsGrid}>
              <View style={styles.statItem}>
                <ThemedText style={styles.statValor}>
                  {stats.promedio.toFixed(1)}
                  {metrica.unidad}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  Promedio
                </ThemedText>
              </View>
              <View style={[styles.statItem, styles.statItemBorder]}>
                <View style={styles.statCambioFila}>
                  <MaterialCommunityIcons
                    name={
                      stats.cambio > 0
                        ? "arrow-up"
                        : stats.cambio < 0
                          ? "arrow-down"
                          : "minus"
                    }
                    size={16}
                    color={cambioColor}
                  />
                  <ThemedText
                    style={[styles.statValor, { color: cambioColor }]}
                  >
                    {Math.abs(stats.cambio).toFixed(1)}
                    {metrica.unidad}
                  </ThemedText>
                </View>
                <ThemedText type="small" themeColor="textSecondary">
                  Cambio
                </ThemedText>
              </View>
              <View style={[styles.statItem, styles.statItemBorder]}>
                <ThemedText style={styles.statValor}>
                  {stats.max.toFixed(1)}
                  {metrica.unidad}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  Máximo
                </ThemedText>
              </View>
              <View style={[styles.statItem, styles.statItemBorder]}>
                <ThemedText style={styles.statValor}>
                  {stats.min.toFixed(1)}
                  {metrica.unidad}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  Mínimo
                </ThemedText>
              </View>
            </View>
          </ThemedView>
        )}
      </ScrollView>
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
  centrado: { flex: 1, justifyContent: "center", alignItems: "center" },

  header: {
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.one,
  },
  headerTitle: { fontSize: 28, fontWeight: "800", letterSpacing: -0.5 },
  headerSub: { fontSize: 14, marginTop: 2 },

  metricaScroll: { flexGrow: 0 },
  metricaContenido: { paddingHorizontal: Spacing.three, gap: 4 },
  metricaBtn: {
    paddingHorizontal: 14,
    paddingVertical: Spacing.two,
    borderBottomWidth: 2.5,
    borderBottomColor: "transparent",
  },
  metricaBtnTexto: { fontSize: 14, fontWeight: "500" },

  scroll: {
    paddingHorizontal: Spacing.three,
    gap: Spacing.two + 4,
    paddingTop: Spacing.two,
  },

  periodoFila: {
    flexDirection: "row",
    gap: 4,
    borderRadius: 12,
    padding: 4,
  },
  periodoBtn: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 9,
    alignItems: "center",
  },
  periodoBtnActivo: {},
  periodoBtnTexto: { fontSize: 13, fontWeight: "600" },

  rango: { textAlign: "center", fontSize: 12 },

  chartCard: {
    borderRadius: 20,
    padding: Spacing.two,
    paddingTop: Spacing.two + 4,
    ...CARD_SHADOW,
  },
  sinDatos: {
    alignItems: "center",
    gap: Spacing.two,
    paddingVertical: Spacing.five,
  },
  sinDatosTexto: { textAlign: "center" },

  statsCard: {
    borderRadius: 20,
    padding: Spacing.three,
    gap: Spacing.two,
    ...CARD_SHADOW,
  },
  statsEncabezado: { letterSpacing: 0.2 },
  statsGrid: { flexDirection: "row" },
  statItem: { flex: 1, alignItems: "center", gap: 4 },
  statItemBorder: {
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderLeftColor: "#CBD5E1",
  },
  statValor: { fontSize: 20, fontWeight: "700", letterSpacing: -0.5 },
  statCambioFila: { flexDirection: "row", alignItems: "center", gap: 2 },
});
