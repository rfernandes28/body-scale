import { useCallback, useEffect, useState } from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import {
  Alert,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useUsuarioActual } from '@/context/usuario-context';
import { useMedicionesDB, type Medicion } from '@/db/mediciones';
import { BottomTabInset, Spacing } from '@/constants/theme';
import {
  clasificarBMI,
  clasificarGrasa,
  clasificarGrasaVisceral,
  clasificarProteina,
  formatearFecha,
} from '@/lib/calculos';
import { useTheme } from '@/hooks/use-theme';

// ─── Fila de detalle en modal ─────────────────────────────────────────────────

function FilaDetalle({
  icono,
  nombre,
  valor,
  badge,
}: {
  icono: string;
  nombre: string;
  valor: string;
  badge?: { label: string; color: string };
}) {
  const theme = useTheme();
  return (
    <View style={[styles.detalleFilaContenedor, { borderBottomColor: theme.backgroundSelected }]}>
      <View style={styles.detalleFilaIzq}>
        <MaterialCommunityIcons name={icono as any} size={20} color={theme.textSecondary} />
        <ThemedText style={styles.detalleFilaNombre}>{nombre}</ThemedText>
      </View>
      <View style={styles.detalleFilaDer}>
        <ThemedText style={styles.detalleFilaValor}>{valor}</ThemedText>
        {badge && (
          <View style={[styles.detalleBadge, { backgroundColor: badge.color + '22' }]}>
            <ThemedText style={[styles.detalleBadgeTexto, { color: badge.color }]}>
              {badge.label}
            </ThemedText>
          </View>
        )}
      </View>
    </View>
  );
}

// ─── Modal de detalle ─────────────────────────────────────────────────────────

function ModalDetalle({
  medicion,
  anterior,
  genero,
  onCerrar,
  onEliminar,
}: {
  medicion: Medicion;
  anterior: Medicion | null;
  genero: 'M' | 'F';
  onCerrar: () => void;
  onEliminar: () => void;
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const delta = anterior ? medicion.peso_kg - anterior.peso_kg : null;

  return (
    <Modal animationType="slide" transparent presentationStyle="overFullScreen" onRequestClose={onCerrar}>
      {/* Fondo semitransparente */}
      <Pressable style={styles.modalOverlay} onPress={onCerrar} />

      {/* Sheet */}
      <View style={[styles.sheet, { backgroundColor: theme.background, paddingBottom: insets.bottom + 16 }]}>
        {/* Handle */}
        <View style={[styles.sheetHandle, { backgroundColor: theme.backgroundSelected }]} />

        {/* Hero: fecha + peso + delta + cerrar */}
        <View style={[styles.sheetHero, { backgroundColor: theme.backgroundElement }]}>
          <View style={styles.sheetHeroTop}>
            <ThemedText themeColor="textSecondary" style={styles.sheetFecha}>
              {formatearFecha(medicion.fecha)}
            </ThemedText>
            <Pressable
              style={[styles.sheetCerrarBtn, { backgroundColor: theme.backgroundSelected }]}
              onPress={onCerrar}
              hitSlop={8}
            >
              <MaterialCommunityIcons name="close" size={18} color={theme.text} />
            </Pressable>
          </View>

          <View style={styles.sheetPesoFila}>
            <ThemedText style={styles.sheetPeso}>{medicion.peso_kg.toFixed(1)}</ThemedText>
            <View style={styles.sheetPesoDer}>
              <ThemedText themeColor="textSecondary" style={styles.sheetPesoUnidad}>kg</ThemedText>
              {delta !== null && (
                <View style={[
                  styles.deltaBadge,
                  { backgroundColor: (delta <= 0 ? '#34C759' : '#FF3B30') + '22' },
                ]}>
                  <ThemedText style={[styles.deltaBadgeTexto, { color: delta <= 0 ? '#34C759' : '#FF3B30' }]}>
                    {delta >= 0 ? '+' : ''}{delta.toFixed(1)} kg
                  </ThemedText>
                </View>
              )}
            </View>
          </View>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} style={styles.sheetScroll}>
          {/* Composición corporal */}
          {(medicion.bmi != null || medicion.grasa_pct != null || medicion.masa_muscular_kg != null ||
            medicion.masa_magra_kg != null || medicion.masa_osea_kg != null || medicion.agua_pct != null ||
            medicion.proteina_pct != null || medicion.grasa_visceral != null) && (
            <View style={[styles.seccionCard, { backgroundColor: theme.backgroundElement }]}>
              <ThemedText themeColor="textSecondary" style={styles.seccionLabel}>
                COMPOSICIÓN CORPORAL
              </ThemedText>

              {medicion.bmi != null && (
                <FilaDetalle
                  icono="calculator-variant-outline"
                  nombre="IMC"
                  valor={medicion.bmi.toFixed(1)}
                  badge={clasificarBMI(medicion.bmi)}
                />
              )}
              {medicion.grasa_pct != null && (
                <FilaDetalle
                  icono="water-percent"
                  nombre="Grasa corporal"
                  valor={`${medicion.grasa_pct.toFixed(1)}%`}
                  badge={clasificarGrasa(medicion.grasa_pct, genero)}
                />
              )}
              {medicion.masa_muscular_kg != null && (
                <FilaDetalle
                  icono="arm-flex-outline"
                  nombre="Masa muscular"
                  valor={`${medicion.masa_muscular_kg.toFixed(1)} kg`}
                />
              )}
              {medicion.masa_magra_kg != null && (
                <FilaDetalle
                  icono="human"
                  nombre="Masa magra"
                  valor={`${medicion.masa_magra_kg.toFixed(1)} kg`}
                />
              )}
              {medicion.masa_osea_kg != null && (
                <FilaDetalle
                  icono="bone"
                  nombre="Masa ósea"
                  valor={`${medicion.masa_osea_kg.toFixed(1)} kg`}
                />
              )}
              {medicion.agua_pct != null && (
                <FilaDetalle
                  icono="water-outline"
                  nombre="Agua corporal"
                  valor={`${medicion.agua_pct.toFixed(1)}%`}
                />
              )}
              {medicion.proteina_pct != null && (
                <FilaDetalle
                  icono="dna"
                  nombre="Proteína corporal"
                  valor={`${medicion.proteina_pct.toFixed(1)}%`}
                  badge={clasificarProteina(medicion.proteina_pct, genero)}
                />
              )}
              {medicion.grasa_visceral != null && (
                <FilaDetalle
                  icono="circle-slice-4"
                  nombre="Grasa visceral"
                  valor={medicion.grasa_visceral.toFixed(1)}
                  badge={clasificarGrasaVisceral(medicion.grasa_visceral)}
                />
              )}
            </View>
          )}

          {/* Energía */}
          {(medicion.bmr_kcal != null || medicion.tdee_kcal != null) && (
            <View style={[styles.seccionCard, { backgroundColor: theme.backgroundElement }]}>
              <ThemedText themeColor="textSecondary" style={styles.seccionLabel}>
                ENERGÍA
              </ThemedText>
              {medicion.bmr_kcal != null && (
                <FilaDetalle
                  icono="fire-circle"
                  nombre="Metabolismo basal (BMR)"
                  valor={`${Math.round(medicion.bmr_kcal)} kcal`}
                />
              )}
              {medicion.tdee_kcal != null && (
                <FilaDetalle
                  icono="lightning-bolt"
                  nombre="Gasto diario (TDEE)"
                  valor={`${Math.round(medicion.tdee_kcal)} kcal`}
                />
              )}
            </View>
          )}

          {/* Medidas adicionales */}
          {(medicion.cintura_cm != null || medicion.cadera_cm != null || medicion.impedancia_ohm != null) && (
            <View style={[styles.seccionCard, { backgroundColor: theme.backgroundElement }]}>
              <ThemedText themeColor="textSecondary" style={styles.seccionLabel}>
                MEDIDAS
              </ThemedText>
              {medicion.cintura_cm != null && (
                <FilaDetalle icono="tape-measure" nombre="Cintura" valor={`${medicion.cintura_cm} cm`} />
              )}
              {medicion.cadera_cm != null && (
                <FilaDetalle icono="human-female" nombre="Cadera" valor={`${medicion.cadera_cm} cm`} />
              )}
              {medicion.impedancia_ohm != null && (
                <FilaDetalle icono="flash-outline" nombre="Impedancia" valor={`${medicion.impedancia_ohm} Ω`} />
              )}
            </View>
          )}

          {/* Notas */}
          {medicion.notas && (
            <View style={[styles.seccionCard, styles.notasCard, { backgroundColor: theme.backgroundElement }]}>
              <ThemedText themeColor="textSecondary" style={styles.seccionLabel}>NOTAS</ThemedText>
              <ThemedText style={styles.notasTexto}>{medicion.notas}</ThemedText>
            </View>
          )}

          {/* Eliminar */}
          <Pressable
            style={({ pressed }) => [styles.btnEliminar, { opacity: pressed ? 0.75 : 1 }]}
            onPress={onEliminar}
          >
            <MaterialCommunityIcons name="trash-can-outline" size={18} color="#FF3B30" />
            <ThemedText style={styles.btnEliminarTexto}>Eliminar medición</ThemedText>
          </Pressable>
        </ScrollView>
      </View>
    </Modal>
  );
}

// ─── Fila lista ───────────────────────────────────────────────────────────────

function FilaMedicion({
  medicion,
  anterior,
  onSeleccionar,
}: {
  medicion: Medicion;
  anterior: Medicion | null;
  onSeleccionar: () => void;
}) {
  const theme = useTheme();
  const delta = anterior ? medicion.peso_kg - anterior.peso_kg : null;

  return (
    <Pressable
      style={({ pressed }) => [
        styles.fila,
        { backgroundColor: theme.backgroundElement, opacity: pressed ? 0.8 : 1 },
      ]}
      onPress={onSeleccionar}
    >
      <View style={styles.filaIzq}>
        <ThemedText type="small" themeColor="textSecondary">
          {formatearFecha(medicion.fecha)}
        </ThemedText>
        <View style={styles.filaPeso}>
          <ThemedText style={styles.peso}>{medicion.peso_kg.toFixed(1)}</ThemedText>
          <ThemedText themeColor="textSecondary"> kg</ThemedText>
          {delta !== null && (
            <ThemedText style={[styles.delta, { color: delta <= 0 ? '#34C759' : '#FF3B30' }]}>
              {' '}({delta >= 0 ? '+' : ''}{delta.toFixed(1)})
            </ThemedText>
          )}
        </View>
        <View style={styles.metricas}>
          {medicion.bmi != null && (
            <ThemedText themeColor="textSecondary" type="small">
              IMC {medicion.bmi.toFixed(1)}
            </ThemedText>
          )}
          {medicion.grasa_pct != null && (
            <ThemedText themeColor="textSecondary" type="small">
              · Grasa {medicion.grasa_pct.toFixed(1)}%
            </ThemedText>
          )}
          {medicion.masa_muscular_kg != null && (
            <ThemedText themeColor="textSecondary" type="small">
              · Músculo {medicion.masa_muscular_kg.toFixed(1)} kg
            </ThemedText>
          )}
        </View>
      </View>
      <MaterialCommunityIcons name="chevron-right" size={20} color={theme.textSecondary} />
    </Pressable>
  );
}

// ─── Pantalla principal ───────────────────────────────────────────────────────

export default function Historia() {
  const { usuario } = useUsuarioActual();
  const medicionesDB = useMedicionesDB();
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const [mediciones, setMediciones] = useState<Medicion[]>([]);
  const [cargando, setCargando] = useState(false);
  const [seleccionada, setSeleccionada] = useState<Medicion | null>(null);

  const cargar = useCallback(async () => {
    if (!usuario) return;
    setCargando(true);
    const lista = await medicionesDB.obtenerPorUsuario(usuario.id, 50);
    setMediciones(lista);
    setCargando(false);
  }, [usuario, medicionesDB]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  function confirmarEliminar(m: Medicion) {
    Alert.alert('Eliminar medición', `¿Borrar medición del ${formatearFecha(m.fecha)}?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          await medicionesDB.eliminar(m.id);
          setSeleccionada(null);
          cargar();
        },
      },
    ]);
  }

  if (!usuario) {
    return (
      <ThemedView style={styles.centrado}>
        <ThemedText themeColor="textSecondary">Sin perfil seleccionado.</ThemedText>
      </ThemedView>
    );
  }

  const idxSeleccionada = seleccionada ? mediciones.findIndex(m => m.id === seleccionada.id) : -1;
  const anteriorSeleccionada = idxSeleccionada >= 0 ? (mediciones[idxSeleccionada + 1] ?? null) : null;

  return (
    <ThemedView style={styles.container}>
      <FlatList
        data={mediciones}
        keyExtractor={m => m.id.toString()}
        refreshControl={<RefreshControl refreshing={cargando} onRefresh={cargar} />}
        contentContainerStyle={[
          styles.lista,
          { paddingTop: insets.top + Spacing.three, paddingBottom: insets.bottom + BottomTabInset + 24 },
        ]}
        ListHeaderComponent={
          <ThemedText type="subtitle" style={styles.titulo}>
            Historial de {usuario.nombre.split(' ')[0]}
          </ThemedText>
        }
        renderItem={({ item, index }) => (
          <FilaMedicion
            medicion={item}
            anterior={mediciones[index + 1] ?? null}
            onSeleccionar={() => setSeleccionada(item)}
          />
        )}
        ListEmptyComponent={
          !cargando ? (
            <View style={styles.vacio}>
              <MaterialCommunityIcons name="clipboard-list-outline" size={48} color={theme.textSecondary} />
              <ThemedText themeColor="textSecondary" style={styles.vacioTexto}>
                Aún no hay mediciones.{'\n'}Usa el botón de pesaje en Inicio para registrar la primera.
              </ThemedText>
            </View>
          ) : null
        }
      />

      {seleccionada && (
        <ModalDetalle
          medicion={seleccionada}
          anterior={anteriorSeleccionada}
          genero={usuario.genero as 'M' | 'F'}
          onCerrar={() => setSeleccionada(null)}
          onEliminar={() => confirmarEliminar(seleccionada)}
        />
      )}
    </ThemedView>
  );
}

// ─── Estilos ──────────────────────────────────────────────────────────────────

const CARD_SHADOW = {
  shadowColor: '#000',
  shadowOpacity: 0.07,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 3 },
  elevation: 3,
} as const;

const styles = StyleSheet.create({
  container: { flex: 1 },
  centrado: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  lista: { paddingHorizontal: Spacing.three, gap: Spacing.two + 4 },
  titulo: { letterSpacing: -0.3, marginBottom: Spacing.two },

  fila: {
    borderRadius: 20,
    padding: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    ...CARD_SHADOW,
  },
  filaIzq: { flex: 1, gap: 5 },
  filaPeso: { flexDirection: 'row', alignItems: 'baseline' },
  peso: { fontSize: 30, fontWeight: '800', letterSpacing: -0.5 },
  delta: { fontSize: 14, fontWeight: '700' },
  metricas: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },

  vacio: { alignItems: 'center', gap: Spacing.two, paddingTop: Spacing.five, paddingHorizontal: Spacing.four },
  vacioTexto: { textAlign: 'center', lineHeight: 22 },

  // Modal
  modalOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  sheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: '90%',
    ...CARD_SHADOW,
    shadowOpacity: 0.18,
    shadowRadius: 24,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: 10,
    marginBottom: 8,
  },
  sheetHero: {
    marginHorizontal: Spacing.three,
    borderRadius: 20,
    padding: Spacing.three,
    marginBottom: Spacing.two + 4,
    gap: Spacing.one,
  },
  sheetHeroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  sheetFecha: { fontSize: 13, fontWeight: '500' },
  sheetCerrarBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sheetPesoFila: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
  },
  sheetPeso: { fontSize: 72, fontWeight: '800', letterSpacing: -2, lineHeight: 76 },
  sheetPesoDer: { flexDirection: 'column', gap: 6, paddingBottom: 6 },
  sheetPesoUnidad: { fontSize: 22, fontWeight: '600' },
  deltaBadge: { borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4, alignSelf: 'flex-start' },
  deltaBadgeTexto: { fontSize: 13, fontWeight: '700' },
  sheetScroll: { paddingHorizontal: Spacing.three },

  // Secciones
  seccionCard: {
    marginBottom: Spacing.two + 4,
    borderRadius: 16,
    overflow: 'hidden',
    ...CARD_SHADOW,
  },
  seccionLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },

  // Fila detalle
  detalleFilaContenedor: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
    backgroundColor: 'transparent',
  },
  detalleFilaIzq: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flex: 1 },
  detalleFilaNombre: { fontSize: 14, fontWeight: '500' },
  detalleFilaDer: { alignItems: 'flex-end', gap: 4 },
  detalleFilaValor: { fontSize: 16, fontWeight: '700', letterSpacing: -0.3 },
  detalleBadge: { borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2 },
  detalleBadgeTexto: { fontSize: 11, fontWeight: '700' },

  // Notas
  notasCard: {},
  notasTexto: { paddingHorizontal: Spacing.three, paddingBottom: Spacing.three, lineHeight: 20, fontSize: 14 },

  // Eliminar
  btnEliminar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: Spacing.three,
    marginTop: Spacing.one,
    paddingVertical: Spacing.two + 4,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#FF3B30',
  },
  btnEliminarTexto: { color: '#FF3B30', fontSize: 15, fontWeight: '700' },
});
