import { StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { type Clasificacion } from '@/lib/calculos';

interface Props {
  etiqueta: string;
  valor: string | number;
  unidad?: string;
  clasificacion?: Clasificacion;
  ancho?: 'completo' | 'medio';
}

export function TarjetaMetrica({ etiqueta, valor, unidad, clasificacion, ancho = 'medio' }: Props) {
  return (
    <ThemedView
      type="backgroundElement"
      style={[styles.tarjeta, ancho === 'completo' && styles.completo]}>
      <ThemedText themeColor="textSecondary" type="small" style={styles.etiqueta}>
        {etiqueta}
      </ThemedText>
      <View style={styles.fila}>
        <ThemedText style={styles.valor}>{valor}</ThemedText>
        {unidad ? (
          <ThemedText themeColor="textSecondary" type="small" style={styles.unidad}>
            {' '}{unidad}
          </ThemedText>
        ) : null}
      </View>
      {clasificacion ? (
        <ThemedText type="small" style={[styles.clasificacion, { color: clasificacion.color }]}>
          {clasificacion.nivel}
        </ThemedText>
      ) : null}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    flex: 1,
    padding: Spacing.three,
    borderRadius: 14,
    gap: 4,
    minWidth: 0,
  },
  completo: { flex: 0, width: '100%' },
  etiqueta: { lineHeight: 16 },
  fila: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap' },
  valor: { fontSize: 22, fontWeight: '700', lineHeight: 28 },
  unidad: { lineHeight: 22 },
  clasificacion: { fontWeight: '600' },
});
