import { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useTheme } from '@/hooks/use-theme';

const ITEM_H = 48;
const VISIBLE = 5;
const PAD = ITEM_H * 2; // centers item in 5-slot window

const MESES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayoo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];
// Fix typo
MESES[4] = 'Mayo';

const ANIO_BASE = 1900;
const ANIO_MAX = new Date().getFullYear();

const DIAS = Array.from({ length: 31 }, (_, i) => String(i + 1).padStart(2, '0'));
const MESES_ITEMS = MESES;
const ANIOS = Array.from({ length: ANIO_MAX - ANIO_BASE + 1 }, (_, i) => String(ANIO_BASE + i));

function Drum({
  initialIdx,
  items,
  width,
  onChange,
}: {
  initialIdx: number;
  items: string[];
  width: number;
  onChange: (idx: number) => void;
}) {
  const ref = useRef<ScrollView>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      ref.current?.scrollTo({ y: initialIdx * ITEM_H, animated: false });
    }, 80);
    return () => clearTimeout(t);
  }, []);

  function onEnd(offsetY: number) {
    const idx = Math.max(0, Math.min(items.length - 1, Math.round(offsetY / ITEM_H)));
    onChange(idx);
  }

  return (
    <View style={{ width }}>
      <ScrollView
        ref={ref}
        style={{ height: ITEM_H * VISIBLE }}
        snapToInterval={ITEM_H}
        decelerationRate="fast"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingVertical: PAD }}
        onMomentumScrollEnd={e => onEnd(e.nativeEvent.contentOffset.y)}
        onScrollEndDrag={e => onEnd(e.nativeEvent.contentOffset.y)}>
        {items.map((item, i) => (
          <View key={i} style={styles.drumItem}>
            <ThemedText style={styles.drumTexto}>{item}</ThemedText>
          </View>
        ))}
      </ScrollView>
      {/* Selection marker */}
      <View style={styles.lineaTop} pointerEvents="none" />
      <View style={styles.lineaBottom} pointerEvents="none" />
    </View>
  );
}

interface DatePickerModalProps {
  visible: boolean;
  date: Date;
  onConfirm: (date: Date) => void;
  onDismiss: () => void;
}

export function DatePickerModal({ visible, date, onConfirm, onDismiss }: DatePickerModalProps) {
  const theme = useTheme();
  const [drumKey, setDrumKey] = useState(0);

  const selDia = useRef(date.getDate() - 1);
  const selMes = useRef(date.getMonth());
  const selAnio = useRef(date.getFullYear() - ANIO_BASE);

  useEffect(() => {
    if (visible) {
      selDia.current = date.getDate() - 1;
      selMes.current = date.getMonth();
      selAnio.current = date.getFullYear() - ANIO_BASE;
      setDrumKey(k => k + 1);
    }
  }, [visible]);

  function confirmar() {
    const d = selDia.current + 1;
    const m = selMes.current;
    const a = ANIO_BASE + selAnio.current;
    const maxD = new Date(a, m + 1, 0).getDate();
    onConfirm(new Date(a, m, Math.min(d, maxD)));
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onDismiss}>
      <Pressable style={styles.overlay} onPress={onDismiss} />
      <ThemedView style={[styles.sheet, { backgroundColor: theme.backgroundElement }]}>
        <View style={[styles.header, { borderBottomColor: theme.backgroundSelected }]}>
          <Pressable onPress={onDismiss} hitSlop={10}>
            <ThemedText style={styles.cancelar}>Cancelar</ThemedText>
          </Pressable>
          <ThemedText type="small" themeColor="textSecondary">Fecha de nacimiento</ThemedText>
          <Pressable onPress={confirmar} hitSlop={10}>
            <ThemedText style={styles.listo}>Listo</ThemedText>
          </Pressable>
        </View>

        <View key={drumKey} style={styles.drums}>
          <Drum
            initialIdx={selDia.current}
            items={DIAS}
            width={60}
            onChange={idx => { selDia.current = idx; }}
          />
          <Drum
            initialIdx={selMes.current}
            items={MESES_ITEMS}
            width={130}
            onChange={idx => { selMes.current = idx; }}
          />
          <Drum
            initialIdx={selAnio.current}
            items={ANIOS}
            width={75}
            onChange={idx => { selAnio.current = idx; }}
          />
        </View>
      </ThemedView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1 },
  sheet: {
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    paddingBottom: 34,
    elevation: 20,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: -4 },
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  cancelar: { color: '#FF3B30', fontWeight: '600', fontSize: 16 },
  listo: { color: '#34C759', fontWeight: '700', fontSize: 16 },
  drums: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    position: 'relative',
  },
  drumItem: { height: ITEM_H, justifyContent: 'center', alignItems: 'center' },
  drumTexto: { fontSize: 18, fontWeight: '500' },
  lineaTop: {
    position: 'absolute',
    top: PAD,
    left: Spacing.three,
    right: Spacing.three,
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#34C759',
  },
  lineaBottom: {
    position: 'absolute',
    top: PAD + ITEM_H,
    left: Spacing.three,
    right: Spacing.three,
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#34C759',
  },
});
