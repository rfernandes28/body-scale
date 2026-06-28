import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import {
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { BottomTabInset, Spacing } from "@/constants/theme";
import { useUsuarioActual } from "@/context/usuario-context";
import { useMedicionesDB, type Medicion } from "@/db/mediciones";
import { useTheme } from "@/hooks/use-theme";
import {
  clasificarBMI,
  clasificarGrasa,
  clasificarGrasaVisceral,
  clasificarProteina,
  formatearFecha,
  type Clasificacion,
} from "@/lib/calculos";

// ─── Barra de rango ──────────────────────────────────────────────────────────

interface Segmento {
  color: string;
  pct: number; // fracción del ancho total (suma = 1)
}

interface Marcador {
  label: string;
  pct: number; // posición 0-1 dentro de la barra
}

interface CategoriaLabel {
  label: string;
  color: string;
  pct: number; // centro del segmento 0-1
}

function BaraRango({
  segmentos,
  indicadorPct,
  marcadores,
  categorias,
}: {
  segmentos: Segmento[];
  indicadorPct: number;
  marcadores: Marcador[];
  categorias: CategoriaLabel[];
}) {
  const pctClamped = Math.max(0.02, Math.min(0.98, indicadorPct));
  return (
    <View style={styles.baraContenedor}>
      {/* Marcadores numéricos arriba */}
      <View style={styles.baraFilaMarcadores}>
        {marcadores.map((m) => (
          <ThemedText
            key={m.label}
            themeColor="textSecondary"
            type="small"
            style={[styles.marcadorTexto, { left: `${m.pct * 100}%` as any }]}
          >
            {m.label}
          </ThemedText>
        ))}
      </View>

      {/* Barra coloreada + indicador */}
      <View style={styles.baraPista}>
        <View style={styles.baraSegmentos}>
          {segmentos.map((s, i) => (
            <View
              key={i}
              style={[
                styles.baraSegmento,
                { flex: s.pct, backgroundColor: s.color },
              ]}
            />
          ))}
        </View>
        {/* Indicador (emoji smiley) */}
        <View
          style={[styles.indicador, { left: `${pctClamped * 100}%` as any }]}
        >
          <MaterialCommunityIcons
            name="arrow-down-thin"
            size={18}
            color="#ffffff"
          />
        </View>
      </View>

      {/* Etiquetas de categoría abajo */}
      <View style={styles.baraFilaCategorias}>
        {categorias.map((c) => (
          <ThemedText
            key={c.label}
            type="small"
            style={[
              styles.categoriaTexto,
              { left: `${c.pct * 100}%` as any, color: c.color },
            ]}
          >
            {c.label}
          </ThemedText>
        ))}
      </View>
    </View>
  );
}

// ─── Helpers de barra por métrica ────────────────────────────────────────────

function baraParaPeso(peso: number, alturaM: number) {
  const min = 18.5 * alturaM * alturaM;
  const max = 24.9 * alturaM * alturaM;
  const obe = 30 * alturaM * alturaM;
  const rMin = min * 0.8;
  const rMax = obe * 1.2;
  const rango = rMax - rMin;
  return {
    segmentos: [
      { color: "#64B5F6", pct: (min - rMin) / rango },
      { color: "#4CAF50", pct: (max - min) / rango },
      { color: "#FFA726", pct: (obe - max) / rango },
      { color: "#EF5350", pct: (rMax - obe) / rango },
    ],
    indicadorPct: (peso - rMin) / rango,
    marcadores: [
      { label: min.toFixed(1), pct: (min - rMin) / rango },
      { label: max.toFixed(1), pct: (max - rMin) / rango },
      { label: obe.toFixed(1), pct: (obe - rMin) / rango },
    ],
    categorias: [
      { label: "Bajo", color: "#64B5F6", pct: (min - rMin) / rango / 2 },
      {
        label: "Saludable",
        color: "#4CAF50",
        pct: (min - rMin + (max - min) / 2) / rango,
      },
      {
        label: "Alto",
        color: "#FFA726",
        pct: (max - rMin + (obe - max) / 2) / rango,
      },
      {
        label: "Obeso",
        color: "#EF5350",
        pct: (obe - rMin + (rMax - obe) / 2) / rango,
      },
    ],
  };
}

function baraBMI(bmi: number) {
  const rMin = 14,
    rMax = 42;
  const rango = rMax - rMin;
  return {
    segmentos: [
      { color: "#64B5F6", pct: (18.5 - rMin) / rango },
      { color: "#4CAF50", pct: (25 - 18.5) / rango },
      { color: "#FFA726", pct: (30 - 25) / rango },
      { color: "#EF5350", pct: (rMax - 30) / rango },
    ],
    indicadorPct: (bmi - rMin) / rango,
    marcadores: [
      { label: "18.5", pct: (18.5 - rMin) / rango },
      { label: "24.9", pct: (25 - rMin) / rango },
      { label: "29.9", pct: (30 - rMin) / rango },
    ],
    categorias: [
      { label: "Bajo", color: "#64B5F6", pct: (18.5 - rMin) / rango / 2 },
      {
        label: "Saludable",
        color: "#4CAF50",
        pct: (18.5 - rMin + (25 - 18.5) / 2) / rango,
      },
      {
        label: "Alto",
        color: "#FFA726",
        pct: (25 - rMin + (30 - 25) / 2) / rango,
      },
      {
        label: "Obeso",
        color: "#EF5350",
        pct: (30 - rMin + (rMax - 30) / 2) / rango,
      },
    ],
  };
}

function baraGrasa(pct: number, genero: "M" | "F") {
  if (genero === "M") {
    const rMin = 2,
      rMax = 38;
    const rango = rMax - rMin;
    return {
      segmentos: [
        { color: "#64B5F6", pct: (6 - rMin) / rango },
        { color: "#4CAF50", pct: (18 - 6) / rango },
        { color: "#FFA726", pct: (25 - 18) / rango },
        { color: "#EF5350", pct: (rMax - 25) / rango },
      ],
      indicadorPct: (pct - rMin) / rango,
      marcadores: [
        { label: "6", pct: (6 - rMin) / rango },
        { label: "18", pct: (18 - rMin) / rango },
        { label: "25", pct: (25 - rMin) / rango },
      ],
      categorias: [
        { label: "Esencial", color: "#64B5F6", pct: (6 - rMin) / rango / 2 },
        {
          label: "Atlético",
          color: "#4CAF50",
          pct: (6 - rMin + (18 - 6) / 2) / rango,
        },
        {
          label: "Aceptable",
          color: "#FFA726",
          pct: (18 - rMin + (25 - 18) / 2) / rango,
        },
        {
          label: "Obesidad",
          color: "#EF5350",
          pct: (25 - rMin + (rMax - 25) / 2) / rango,
        },
      ],
    };
  } else {
    const rMin = 10,
      rMax = 45;
    const rango = rMax - rMin;
    return {
      segmentos: [
        { color: "#64B5F6", pct: (14 - rMin) / rango },
        { color: "#4CAF50", pct: (25 - 14) / rango },
        { color: "#FFA726", pct: (32 - 25) / rango },
        { color: "#EF5350", pct: (rMax - 32) / rango },
      ],
      indicadorPct: (pct - rMin) / rango,
      marcadores: [
        { label: "14", pct: (14 - rMin) / rango },
        { label: "25", pct: (25 - rMin) / rango },
        { label: "32", pct: (32 - rMin) / rango },
      ],
      categorias: [
        { label: "Esencial", color: "#64B5F6", pct: (14 - rMin) / rango / 2 },
        {
          label: "En forma",
          color: "#4CAF50",
          pct: (14 - rMin + (25 - 14) / 2) / rango,
        },
        {
          label: "Aceptable",
          color: "#FFA726",
          pct: (25 - rMin + (32 - 25) / 2) / rango,
        },
        {
          label: "Obesidad",
          color: "#EF5350",
          pct: (32 - rMin + (rMax - 32) / 2) / rango,
        },
      ],
    };
  }
}

function baraVisceral(nivel: number) {
  const rMin = 1,
    rMax = 20;
  const rango = rMax - rMin;
  return {
    segmentos: [
      { color: "#4CAF50", pct: (10 - rMin) / rango },
      { color: "#FFA726", pct: (15 - 10) / rango },
      { color: "#EF5350", pct: (rMax - 15) / rango },
    ],
    indicadorPct: (nivel - rMin) / rango,
    marcadores: [
      { label: "10", pct: (10 - rMin) / rango },
      { label: "15", pct: (15 - rMin) / rango },
    ],
    categorias: [
      { label: "Normal", color: "#4CAF50", pct: (10 - rMin) / rango / 2 },
      {
        label: "Alto",
        color: "#FFA726",
        pct: (10 - rMin + (15 - 10) / 2) / rango,
      },
      {
        label: "Muy alto",
        color: "#EF5350",
        pct: (15 - rMin + (rMax - 15) / 2) / rango,
      },
    ],
  };
}

function baraProteina(pct: number, genero: "M" | "F") {
  const bajo = genero === "M" ? 16 : 14;
  const alto = genero === "M" ? 20 : 17;
  const rMin = bajo * 0.7,
    rMax = alto * 1.4;
  const rango = rMax - rMin;
  return {
    segmentos: [
      { color: "#FFA726", pct: (bajo - rMin) / rango },
      { color: "#4CAF50", pct: (alto - bajo) / rango },
      { color: "#5B8DEF", pct: (rMax - alto) / rango },
    ],
    indicadorPct: (pct - rMin) / rango,
    marcadores: [
      { label: String(bajo), pct: (bajo - rMin) / rango },
      { label: String(alto), pct: (alto - rMin) / rango },
    ],
    categorias: [
      { label: "Bajo", color: "#FFA726", pct: (bajo - rMin) / rango / 2 },
      {
        label: "Normal",
        color: "#4CAF50",
        pct: (bajo - rMin + (alto - bajo) / 2) / rango,
      },
      {
        label: "Alto",
        color: "#5B8DEF",
        pct: (alto - rMin + (rMax - alto) / 2) / rango,
      },
    ],
  };
}

// ─── Fila de métrica expandible ───────────────────────────────────────────────

interface FilaMetricaProps {
  icono: ReactNode;
  nombre: string;
  valor: string;
  clasificacion?: Clasificacion;
  descripcion: string;
  bara?: ReturnType<typeof baraBMI>;
  accentColor?: string;
}

function FilaMetrica({
  icono,
  nombre,
  valor,
  clasificacion,
  descripcion,
  bara,
  accentColor,
}: FilaMetricaProps) {
  const [expandido, setExpandido] = useState(false);
  const theme = useTheme();
  const barColor = accentColor ?? theme.backgroundSelected;

  return (
    <Pressable
      onPress={() => setExpandido((e) => !e)}
      style={[
        styles.filaMetrica,
        { borderBottomColor: theme.backgroundSelected },
      ]}
    >
      <View style={styles.filaMetricaTop}>
        <View style={styles.filaMetricaIzq}>
          <View style={[styles.accentBarra, { backgroundColor: barColor }]} />
          {icono}
          <ThemedText style={styles.filaNombre}>{nombre}</ThemedText>
        </View>
        <View style={styles.filaMetricaDer}>
          <ThemedText style={styles.filaValor}>{valor}</ThemedText>
          {clasificacion && (
            <View
              style={[
                styles.badgeClasificacion,
                { backgroundColor: clasificacion.color + "22" },
              ]}
            >
              <ThemedText
                style={[styles.badgeTexto, { color: clasificacion.color }]}
              >
                {clasificacion.nivel} ↓
              </ThemedText>
            </View>
          )}
        </View>
      </View>

      {expandido && (
        <View style={styles.filaMetricaDetalle}>
          {bara && (
            <BaraRango
              segmentos={bara.segmentos}
              indicadorPct={bara.indicadorPct}
              marcadores={bara.marcadores}
              categorias={bara.categorias}
            />
          )}
          <ThemedText
            themeColor="textSecondary"
            type="small"
            style={styles.descripcion}
          >
            {descripcion}
          </ThemedText>
        </View>
      )}
    </Pressable>
  );
}

// ─── Pantalla principal ───────────────────────────────────────────────────────

const COLORES_AVATAR = ["#5B8DEF"];

function saludar(): string {
  const h = new Date().getHours();
  if (h < 12) return "Buenos días,";
  if (h < 19) return "Buenas tardes,";
  return "Buenas noches,";
}

function calcularEdadRapido(fechaNac: string): number {
  const hoy = new Date();
  const nac = new Date(fechaNac);
  let e = hoy.getFullYear() - nac.getFullYear();
  if (hoy.getMonth() < nac.getMonth()) e--;
  return e;
}

export default function Inicio() {
  const { usuario } = useUsuarioActual();
  const medicionesDB = useMedicionesDB();
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const [mediciones, setMediciones] = useState<Medicion[]>([]);
  const [cargando, setCargando] = useState(false);

  const cargar = useCallback(async () => {
    if (!usuario) return;
    setCargando(true);
    const lista = await medicionesDB.obtenerPorUsuario(usuario.id, 2);
    setMediciones(lista);
    setCargando(false);
  }, [usuario, medicionesDB]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  if (!usuario) {
    return (
      <ThemedView style={styles.centrado}>
        <ThemedText themeColor="textSecondary">
          Sin perfil seleccionado.
        </ThemedText>
      </ThemedView>
    );
  }

  const ultima = mediciones[0] ?? null;
  const anterior = mediciones[1] ?? null;
  const colorAvatar =
    COLORES_AVATAR[usuario.nombre.charCodeAt(0) % COLORES_AVATAR.length];
  const iniciales = usuario.nombre
    .trim()
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
  const alturaM = usuario.altura_cm / 100;
  const genero = usuario.genero;
  const delta = ultima && anterior ? ultima.peso_kg - anterior.peso_kg : null;

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeTop} edges={["top"]} />
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingBottom: insets.bottom + BottomTabInset + 24 },
        ]}
        refreshControl={
          <RefreshControl refreshing={cargando} onRefresh={cargar} />
        }
      >
        {/* Encabezado usuario */}
        <View style={styles.encabezado}>
          <View style={styles.encabezadoTexto}>
            <ThemedText themeColor="textSecondary" style={styles.saludoLabel}>
              {saludar()}
            </ThemedText>
            <ThemedText style={styles.saludoNombre}>
              {usuario.nombre.split(" ")[0]}
            </ThemedText>
          </View>
          <View>
            <Image
              source={require("../../../assets/images/logo-balanza.png")}
              style={styles.logoImagen}
            />
          </View>
        </View>

        {ultima ? (
          <>
            {/* Card de peso principal */}
            <ThemedView type="backgroundElement" style={styles.cardPeso}>
              <View style={styles.cardPesoHeader}>
                <View>
                  {ultima.bmi != null && (
                    <View
                      style={[
                        styles.badgeTop,
                        { backgroundColor: clasificarBMI(ultima.bmi).color },
                      ]}
                    >
                      <ThemedText style={styles.badgeTopTexto}>
                        {clasificarBMI(ultima.bmi).nivel}
                      </ThemedText>
                    </View>
                  )}
                  <View style={styles.pesoFila}>
                    <ThemedText style={styles.pesoGrande}>
                      {ultima.peso_kg.toFixed(2)}
                    </ThemedText>
                    <ThemedText style={styles.pesoUnidad}>kg</ThemedText>
                  </View>
                  <ThemedText themeColor="textSecondary" type="small">
                    {formatearFecha(ultima.fecha)}
                  </ThemedText>
                </View>
                <Pressable
                  style={({ pressed }) => [
                    styles.editarBtn,
                    { opacity: pressed ? 0.8 : 1 },
                  ]}
                  onPress={() => router.push("/medicion")}
                >
                  <View style={styles.editarBtnContenido}>
                    <MaterialCommunityIcons
                      name="scale-balance"
                      size={16}
                      color="#fff"
                    />
                    <ThemedText style={styles.editarBtnTexto}>Pesar</ThemedText>
                  </View>
                </Pressable>
              </View>

              {/* Barra de rango de peso */}
              <View style={styles.cardPesoBara}>
                <BaraRango {...baraParaPeso(ultima.peso_kg, alturaM)} />
              </View>
            </ThemedView>

            {/* Comparativa */}
            {delta !== null && (
              <ThemedView
                type="backgroundElement"
                style={styles.cardComparativa}
              >
                <View style={styles.comparativaFila}>
                  <MaterialCommunityIcons
                    name="chart-line-variant"
                    size={20}
                    color={theme.textSecondary}
                  />
                  <ThemedText type="small" style={styles.comparativaTexto}>
                    En comparación con la última vez (
                    {formatearFecha(anterior!.fecha)})
                  </ThemedText>
                  <ThemedText
                    style={[
                      styles.comparativaDelta,
                      { color: delta <= 0 ? "#34C759" : "#FF3B30" },
                    ]}
                  >
                    {delta >= 0 ? "+" : ""}
                    {delta.toFixed(1)}
                  </ThemedText>
                </View>
              </ThemedView>
            )}

            {/* Métricas corporales */}
            <ThemedText style={styles.seccionTitulo}>
              Métricas corporales
            </ThemedText>

            <ThemedView type="backgroundElement" style={styles.cardMetricas}>
              {ultima.bmi != null && (
                <FilaMetrica
                  icono={
                    <MaterialCommunityIcons
                      name="chart-bar"
                      size={20}
                      color={theme.textSecondary}
                    />
                  }
                  nombre="IMC (Índice de masa corporal)"
                  valor={ultima.bmi.toFixed(1)}
                  clasificacion={clasificarBMI(ultima.bmi)}
                  accentColor={clasificarBMI(ultima.bmi).color}
                  bara={baraBMI(ultima.bmi)}
                  descripcion="El índice de masa corporal (IMC) relaciona el peso con la altura al cuadrado. Es una herramienta para clasificar el estado de peso de una persona."
                />
              )}
              {ultima.grasa_pct != null && (
                <FilaMetrica
                  icono={
                    <MaterialCommunityIcons
                      name="fire"
                      size={20}
                      color={theme.textSecondary}
                    />
                  }
                  nombre="Grasa corporal"
                  valor={`${ultima.grasa_pct.toFixed(1)}%`}
                  clasificacion={clasificarGrasa(ultima.grasa_pct, genero)}
                  accentColor={clasificarGrasa(ultima.grasa_pct, genero).color}
                  bara={baraGrasa(ultima.grasa_pct, genero)}
                  descripcion="El porcentaje de grasa corporal mide la proporción de tejido adiposo respecto al peso total. Calculado con el método Deurenberg 1992."
                />
              )}
              {ultima.masa_muscular_kg != null && (
                <FilaMetrica
                  icono={
                    <MaterialCommunityIcons
                      name="arm-flex"
                      size={20}
                      color={theme.textSecondary}
                    />
                  }
                  nombre="Masa muscular"
                  valor={`${ultima.masa_muscular_kg.toFixed(1)} kg`}
                  accentColor="#34C759"
                  descripcion="La masa muscular esquelética representa el peso total de los músculos del cuerpo. Calculado mediante el método Janssen 2000 (BIA) cuando hay datos de impedancia."
                />
              )}
              {ultima.agua_pct != null && (
                <FilaMetrica
                  icono={
                    <MaterialCommunityIcons
                      name="water"
                      size={20}
                      color={theme.textSecondary}
                    />
                  }
                  nombre="Agua corporal"
                  valor={`${ultima.agua_pct.toFixed(1)}%`}
                  accentColor="#64B5F6"
                  descripcion="El agua corporal total incluye el líquido presente en células, tejidos y órganos. Calculado con la fórmula Hume-Weyers 1971."
                />
              )}
              {ultima.masa_osea_kg != null && (
                <FilaMetrica
                  icono={
                    <MaterialCommunityIcons
                      name="bone"
                      size={20}
                      color={theme.textSecondary}
                    />
                  }
                  nombre="Masa ósea"
                  valor={`${ultima.masa_osea_kg.toFixed(1)} kg`}
                  accentColor="#90CAF9"
                  descripcion="La masa ósea es el peso total de los huesos del esqueleto. Se estima con el método de Heymsfield como porcentaje del peso corporal."
                />
              )}
              {ultima.grasa_visceral != null && (
                <FilaMetrica
                  icono={
                    <MaterialCommunityIcons
                      name="heart-pulse"
                      size={20}
                      color={theme.textSecondary}
                    />
                  }
                  nombre="Grasa visceral"
                  valor={ultima.grasa_visceral.toFixed(1)}
                  clasificacion={clasificarGrasaVisceral(ultima.grasa_visceral)}
                  accentColor={
                    clasificarGrasaVisceral(ultima.grasa_visceral).color
                  }
                  bara={baraVisceral(ultima.grasa_visceral)}
                  descripcion="La grasa visceral rodea los órganos internos. Niveles elevados aumentan el riesgo de enfermedades cardiovasculares y metabólicas."
                />
              )}
              {ultima.bmr_kcal != null && (
                <FilaMetrica
                  icono={
                    <MaterialCommunityIcons
                      name="fire-circle"
                      size={20}
                      color={theme.textSecondary}
                    />
                  }
                  nombre="Metabolismo basal (BMR)"
                  valor={`${Math.round(ultima.bmr_kcal)} kcal`}
                  accentColor="#FF9F0A"
                  descripcion="La tasa metabólica basal es la energía mínima que necesita tu cuerpo en reposo. Calculado con la fórmula de Mifflin-St Jeor."
                />
              )}
              {ultima.tdee_kcal != null && (
                <FilaMetrica
                  icono={
                    <MaterialCommunityIcons
                      name="lightning-bolt"
                      size={20}
                      color={theme.textSecondary}
                    />
                  }
                  nombre="Gasto energético diario (TDEE)"
                  valor={`${Math.round(ultima.tdee_kcal)} kcal`}
                  accentColor="#FF6B35"
                  descripcion={`Energía total que gastas por día incluyendo actividad física (nivel: ${usuario.nivel_actividad.toLowerCase()}). Basado en tu BMR × factor de actividad.`}
                />
              )}
              {ultima.proteina_pct != null && (
                <FilaMetrica
                  icono={
                    <MaterialCommunityIcons
                      name="dna"
                      size={20}
                      color={theme.textSecondary}
                    />
                  }
                  nombre="Proteína corporal"
                  valor={`${ultima.proteina_pct.toFixed(1)}%`}
                  clasificacion={clasificarProteina(
                    ultima.proteina_pct,
                    genero,
                  )}
                  accentColor={
                    clasificarProteina(ultima.proteina_pct, genero).color
                  }
                  bara={baraProteina(ultima.proteina_pct, genero)}
                  descripcion="La proteína corporal representa la masa de proteínas en tejidos y músculos. Se calcula restando agua y masa ósea de la masa magra total."
                />
              )}
            </ThemedView>
          </>
        ) : (
          <ThemedView type="backgroundElement" style={styles.sinDatos}>
            <MaterialCommunityIcons
              name="scale-balance"
              size={64}
              color={theme.textSecondary}
            />
            <ThemedText themeColor="textSecondary" style={styles.sinDatosTexto}>
              Toma tu primera medición para ver tu composición corporal
              completa.
            </ThemedText>
            <Pressable
              style={({ pressed }) => [
                styles.botonPesar,
                { opacity: pressed ? 0.85 : 1 },
              ]}
              onPress={() => router.push("/medicion")}
            >
              <View style={styles.botonPesarContenido}>
                <MaterialCommunityIcons
                  name="scale-balance"
                  size={18}
                  color="#fff"
                />
                <ThemedText style={styles.botonPesarTexto}>
                  Pesar ahora
                </ThemedText>
              </View>
            </Pressable>
          </ThemedView>
        )}
      </ScrollView>
    </ThemedView>
  );
}

// ─── Estilos ──────────────────────────────────────────────────────────────────

const CARD_SHADOW = {
  shadowColor: "#000",
  shadowOpacity: 0.07,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 3 },
  elevation: 3,
} as const;

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeTop: { backgroundColor: "transparent" },
  centrado: { flex: 1, justifyContent: "center", alignItems: "center" },
  scroll: { paddingHorizontal: Spacing.three, gap: Spacing.two + 4 },

  encabezado: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  encabezadoTexto: { gap: 2 },
  saludoLabel: { fontSize: 13, fontWeight: "500" },
  saludoNombre: { fontSize: 28, fontWeight: "800", letterSpacing: -0.5 },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarTexto: { fontSize: 17, fontWeight: "bold", color: "#fff" },

  // Card peso
  cardPeso: {
    borderRadius: 20,
    padding: Spacing.three,
    gap: Spacing.two,
    ...CARD_SHADOW,
  },
  cardPesoHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  badgeTop: {
    alignSelf: "flex-start",
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 4,
    marginBottom: 8,
  },
  badgeTopTexto: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 13,
    letterSpacing: 0.2,
  },
  pesoFila: { flexDirection: "row", alignItems: "baseline", gap: 4 },
  pesoGrande: {
    fontSize: 72,
    fontWeight: "800",
    lineHeight: 78,
    letterSpacing: -2,
  },
  pesoUnidad: { fontSize: 22, fontWeight: "600" },
  editarBtn: {
    backgroundColor: "#4b4d4c",
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
    shadowColor: "#34C759",
    shadowOpacity: 0.4,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 5,
  },
  editarBtnContenido: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  editarBtnTexto: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 0.1,
  },
  editarIcono: { fontSize: 22 },
  cardPesoBara: { marginTop: Spacing.one },

  // Barra
  baraContenedor: { gap: 6 },
  baraFilaMarcadores: {
    flexDirection: "row",
    height: 16,
    position: "relative",
  },
  marcadorTexto: {
    position: "absolute",
    fontSize: 10,
    transform: [{ translateX: -14 }],
  },
  baraPista: { height: 32, position: "relative", justifyContent: "center" },
  baraSegmentos: {
    flexDirection: "row",
    height: 12,
    borderRadius: 6,
    overflow: "hidden",
  },
  baraSegmento: {},
  indicador: {
    position: "absolute",
    top: 4,
    transform: [{ translateX: -12 }],
    width: 24,
    height: 24,
    justifyContent: "center",
    alignItems: "center",
  },
  indicadorEmoji: { fontSize: 20, lineHeight: 24 },
  baraFilaCategorias: {
    flexDirection: "row",
    height: 18,
    position: "relative",
  },
  categoriaTexto: {
    position: "absolute",
    fontSize: 10,
    transform: [{ translateX: -18 }],
  },

  // Comparativa
  cardComparativa: { borderRadius: 20, padding: Spacing.three, ...CARD_SHADOW },
  comparativaFila: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.two,
  },
  comparativaIcono: { fontSize: 20 },
  comparativaTexto: { flex: 1, fontSize: 13 },
  comparativaDelta: { fontSize: 20, fontWeight: "800", letterSpacing: -0.5 },

  // Sección
  seccionTitulo: { fontSize: 17, fontWeight: "700", letterSpacing: -0.2 },

  // Card métricas
  cardMetricas: { borderRadius: 20, overflow: "hidden", ...CARD_SHADOW },

  // Fila métrica
  filaMetrica: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  filaMetricaTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: Spacing.one,
  },
  filaMetricaIzq: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.two,
    flex: 1,
    minWidth: 0,
  },
  accentBarra: { width: 3, height: 28, borderRadius: 2 },
  filaIcono: { fontSize: 20 },
  filaNombre: { fontSize: 14, fontWeight: "500", flex: 1 },
  filaMetricaDer: { alignItems: "flex-end", gap: 4, flexShrink: 0 },
  filaValor: { fontSize: 20, fontWeight: "700", letterSpacing: -0.5 },
  badgeClasificacion: {
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  badgeTexto: { fontSize: 11, fontWeight: "700" },
  filaMetricaDetalle: { marginTop: Spacing.two, gap: Spacing.two },
  descripcion: { lineHeight: 20, fontSize: 13 },

  // Sin datos
  sinDatos: {
    borderRadius: 20,
    padding: Spacing.five,
    alignItems: "center",
    gap: Spacing.three,
    ...CARD_SHADOW,
  },
  sinDatosIcono: { fontSize: 48 },
  sinDatosTexto: { textAlign: "center", lineHeight: 22 },
  botonPesar: {
    backgroundColor: "#34C759",
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two + 4,
    borderRadius: 16,
    shadowColor: "#34C759",
    shadowOpacity: 0.4,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 5,
  },
  botonPesarContenido: { flexDirection: "row", alignItems: "center", gap: 8 },
  botonPesarTexto: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
  logoImagen: {
    width: 50,
    height: 50,
    borderRadius: 6,
  },
});
