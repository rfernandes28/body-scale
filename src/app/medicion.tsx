import { Buffer } from 'buffer';
import { useCallback, useEffect, useRef, useState } from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Alert, PermissionsAndroid, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TarjetaMetrica } from '@/components/tarjeta-metrica';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useUsuarioActual } from '@/context/usuario-context';
import { useMedicionesDB } from '@/db/mediciones';
import { Spacing } from '@/constants/theme';
import { bleManager } from '@/lib/ble';
import {
  calcularEdadDesde,
  calcularTodo,
  clasificarBMI,
  clasificarGrasa,
  type ResultadosCalculo,
} from '@/lib/calculos';

type Estado = 'idle' | 'buscando' | 'midiendo' | 'listo' | 'guardando';

export default function Medicion() {
  const { usuario } = useUsuarioActual();
  const medicionesDB = useMedicionesDB();
  const insets = useSafeAreaInsets();

  const [estado, setEstado] = useState<Estado>('idle');
  const [peso, setPeso] = useState(0);
  const [impedancia, setImpedancia] = useState(0);
  const [resultados, setResultados] = useState<ResultadosCalculo | null>(null);
  const pesosRecientes = useRef<number[]>([]);

  const solicitarPermisos = useCallback(async (): Promise<boolean> => {
    if (Platform.OS !== 'android') return true;
    const permisos = Platform.Version >= 31
      ? [PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN, PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT]
      : [PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION];
    const result = await PermissionsAndroid.requestMultiple(permisos);
    return permisos.every(p => result[p] === PermissionsAndroid.RESULTS.GRANTED);
  }, []);

  const iniciarEscaneo = useCallback(async () => {
    if (!usuario) {
      Alert.alert('Error', 'No hay perfil seleccionado.');
      return;
    }
    const ok = await solicitarPermisos();
    if (!ok) {
      Alert.alert('Permiso requerido', 'Autoriza el uso de Bluetooth para conectar con la balanza.');
      return;
    }

    setEstado('buscando');
    bleManager.startDeviceScan(null, null, (error, device) => {
      if (error) {
        setEstado('idle');
        Alert.alert('Error Bluetooth', error.message);
        return;
      }
      if (!device?.name?.includes('Yoda1') || !device.manufacturerData) return;

      const buf = Buffer.from(device.manufacturerData, 'base64');
      if (buf.length < 6) return;

      const pesoRaw = (buf[2] << 8) + buf[3];
      const pesoKg = pesoRaw / 100.0;
      const impedanciaOhm = (buf[4] << 8) + buf[5];

      if (pesoKg <= 0) return;

      setPeso(pesoKg);
      setImpedancia(impedanciaOhm);
      setEstado('midiendo');

      // Estabilización: byte 6 == 2 (protocolo OKOK) O 3 lecturas iguales seguidas
      const recent = pesosRecientes.current;
      recent.push(pesoKg);
      if (recent.length > 5) recent.shift();
      const estable =
        (buf.length >= 7 && buf[6] === 2) ||
        (recent.length >= 3 && recent.slice(-3).every(p => Math.abs(p - pesoKg) < 0.2));

      if (estable) {
        bleManager.stopDeviceScan();
        pesosRecientes.current = [];
        const edad = calcularEdadDesde(usuario.fecha_nacimiento);
        const calc = calcularTodo(pesoKg, usuario.altura_cm, edad, usuario.genero, usuario.nivel_actividad, impedanciaOhm);
        setResultados(calc);
        setEstado('listo');
      }
    });
  }, [usuario, solicitarPermisos]);

  useEffect(() => {
    return () => { bleManager.stopDeviceScan(); };
  }, []);

  async function guardar() {
    if (!usuario || !resultados || peso === 0) return;
    setEstado('guardando');
    try {
      await medicionesDB.guardar({
        usuario_id: usuario.id,
        fecha: new Date().toISOString(),
        peso_kg: peso,
        impedancia_ohm: impedancia || null,
        bmi: resultados.bmi,
        grasa_pct: resultados.grasa_pct,
        masa_muscular_kg: resultados.masa_muscular_kg,
        agua_pct: resultados.agua_pct,
        masa_osea_kg: resultados.masa_osea_kg,
        masa_magra_kg: resultados.masa_magra_kg,
        grasa_visceral: resultados.grasa_visceral,
        bmr_kcal: resultados.bmr_kcal,
        tdee_kcal: resultados.tdee_kcal,
        proteina_pct: resultados.proteina_pct,
        cintura_cm: null,
        cadera_cm: null,
        notas: null,
      });
      router.back();
    } catch {
      Alert.alert('Error', 'No se pudo guardar la medición.');
      setEstado('listo');
    }
  }

  const etiquetaBoton: Record<Estado, string> = {
    idle: 'Conectar balanza',
    buscando: 'Buscando balanza...',
    midiendo: 'Recibiendo datos...',
    listo: '',
    guardando: 'Guardando...',
  };

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: Spacing.four, paddingBottom: insets.bottom + Spacing.four },
        ]}>

        {/* Peso en vivo */}
        <ThemedView type="backgroundElement" style={styles.cardPeso}>
          <ThemedText themeColor="textSecondary" type="small">
            {estado === 'idle' ? 'Peso actual' : estado === 'buscando' ? 'Buscando...' : 'Peso registrado'}
          </ThemedText>
          <View style={styles.filaPeso}>
            <ThemedText style={styles.peso}>{peso > 0 ? peso.toFixed(1) : '—'}</ThemedText>
            <ThemedText themeColor="textSecondary" style={styles.pesoUnidad}> kg</ThemedText>
          </View>
          {impedancia > 0 && (
            <ThemedText themeColor="textSecondary" type="small">
              Impedancia: {impedancia} Ω
            </ThemedText>
          )}
        </ThemedView>

        {/* Resultados calculados */}
        {resultados && (
          <>
            <ThemedText type="small" themeColor="textSecondary" style={styles.seccion}>
              COMPOSICIÓN CORPORAL
            </ThemedText>

            <View style={styles.grid}>
              <TarjetaMetrica
                etiqueta="IMC"
                valor={resultados.bmi.toFixed(1)}
                clasificacion={clasificarBMI(resultados.bmi)}
              />
              <TarjetaMetrica
                etiqueta="Grasa corporal"
                valor={resultados.grasa_pct.toFixed(1)}
                unidad="%"
                clasificacion={usuario ? clasificarGrasa(resultados.grasa_pct, usuario.genero) : undefined}
              />
            </View>

            <View style={styles.grid}>
              <TarjetaMetrica
                etiqueta="Masa muscular"
                valor={resultados.masa_muscular_kg.toFixed(1)}
                unidad="kg"
              />
              <TarjetaMetrica
                etiqueta="Masa magra"
                valor={resultados.masa_magra_kg.toFixed(1)}
                unidad="kg"
              />
            </View>

            <View style={styles.grid}>
              <TarjetaMetrica
                etiqueta="Agua corporal"
                valor={resultados.agua_pct.toFixed(1)}
                unidad="%"
              />
              <TarjetaMetrica
                etiqueta="Masa ósea"
                valor={resultados.masa_osea_kg.toFixed(1)}
                unidad="kg"
              />
            </View>

            <View style={styles.grid}>
              <TarjetaMetrica
                etiqueta="Metabolismo basal"
                valor={Math.round(resultados.bmr_kcal)}
                unidad="kcal"
              />
              <TarjetaMetrica
                etiqueta="Gasto diario"
                valor={Math.round(resultados.tdee_kcal)}
                unidad="kcal"
              />
            </View>

            <Pressable
              style={({ pressed }) => [styles.botonGuardar, { opacity: pressed || estado === 'guardando' ? 0.75 : 1 }]}
              disabled={estado === 'guardando'}
              onPress={guardar}>
              <View style={styles.botonContenido}>
                <MaterialCommunityIcons name="check" size={20} color="#fff" />
                <ThemedText style={styles.botonTexto}>
                  {estado === 'guardando' ? 'Guardando...' : 'Guardar medición'}
                </ThemedText>
              </View>
            </Pressable>
          </>
        )}

        {/* Confirmar manual cuando la balanza no envía byte de estabilización */}
        {estado === 'midiendo' && peso > 0 && (
          <Pressable
            style={({ pressed }) => [styles.botonConfirmar, { opacity: pressed ? 0.75 : 1 }]}
            onPress={() => {
              bleManager.stopDeviceScan();
              pesosRecientes.current = [];
              const edad = calcularEdadDesde(usuario!.fecha_nacimiento);
              const calc = calcularTodo(peso, usuario!.altura_cm, edad, usuario!.genero, usuario!.nivel_actividad, impedancia || undefined);
              setResultados(calc);
              setEstado('listo');
            }}>
            <View style={styles.botonContenido}>
              <MaterialCommunityIcons name="check" size={20} color="#fff" />
              <ThemedText style={styles.botonTexto}>Usar esta medición</ThemedText>
            </View>
          </Pressable>
        )}

        {/* Botón conectar */}
        {estado !== 'listo' && estado !== 'guardando' && estado !== 'midiendo' && (
          <Pressable
            style={({ pressed }) => [
              styles.botonConectar,
              { opacity: pressed || estado !== 'idle' ? 0.75 : 1 },
            ]}
            disabled={estado !== 'idle'}
            onPress={iniciarEscaneo}>
            <View style={styles.botonContenido}>
              <MaterialCommunityIcons name="scale-balance" size={20} color="#fff" />
              <ThemedText style={styles.botonTexto}>{etiquetaBoton[estado]}</ThemedText>
            </View>
          </Pressable>
        )}

        <ThemedText themeColor="textSecondary" type="small" style={styles.nota}>
          Cálculos basados en Mifflin-St Jeor (BMR), Deurenberg 1992 (grasa),{'\n'}
          Hume-Weyers 1971 (agua) y Janssen 2000 (músculo con BIA).
        </ThemedText>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingHorizontal: Spacing.three, gap: Spacing.two + 4 },
  cardPeso: {
    borderRadius: 20, padding: Spacing.four, alignItems: 'center',
    shadowColor: '#000', shadowOpacity: 0.07, shadowRadius: 12,
    shadowOffset: { width: 0, height: 3 }, elevation: 3,
  },
  filaPeso: { flexDirection: 'row', alignItems: 'baseline' },
  peso: { fontSize: 68, fontWeight: '800', lineHeight: 76, letterSpacing: -2 },
  pesoUnidad: { fontSize: 26, fontWeight: '600' },
  seccion: { letterSpacing: 0.5, marginTop: Spacing.one },
  grid: { flexDirection: 'row', gap: Spacing.two },
  botonConfirmar: {
    backgroundColor: '#F59E0B',
    padding: Spacing.three,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#F59E0B',
    shadowOpacity: 0.4,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 5,
  },
  botonConectar: {
    backgroundColor: '#34C759',
    padding: Spacing.three,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#34C759',
    shadowOpacity: 0.4,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 5,
  },
  botonGuardar: {
    backgroundColor: '#22C55E',
    padding: Spacing.three,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#22C55E',
    shadowOpacity: 0.4,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 5,
  },
  botonContenido: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  botonTexto: { color: '#fff', fontSize: 16, fontWeight: '700', letterSpacing: 0.2 },
  nota: { textAlign: 'center', lineHeight: 18, marginTop: Spacing.two },
});
