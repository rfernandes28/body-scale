<img src="assets/images/logo-balanza.png" width="64" alt="BodyScale logo" />

# BodyScale

**v1.0.0 · 2026-06-24**

App móvil para registrar y analizar composición corporal mediante básculas Bluetooth BLE. Multi-usuario, almacenamiento local SQLite, algoritmos de composición corporal derivados de fórmulas clínicas estándar.

---

## Características

- **Multi-perfil** — perfiles independientes con nombre, género, altura, fecha de nacimiento y nivel de actividad
- **Bluetooth BLE** — conexión a básculas compatibles (Yoda1 y similares) para captura automática de peso e impedancia
- **Composición corporal** — cálculo de IMC, grasa corporal, masa muscular, masa magra, masa ósea, agua corporal, proteína, grasa visceral, BMR y TDEE
- **Historial** — registro cronológico de mediciones con delta respecto a la anterior; tap para ver detalle completo en bottom sheet
- **Gráficas** — evolución temporal de cualquier métrica con estadísticas (promedio, cambio, máximo, mínimo) por período (7 / 30 / 90 días)
- **Tema claro / oscuro / sistema** — persistido en SQLite; paleta Grafito en oscuro
- **Sin dependencias de red** — 100 % offline, datos locales

---

## Stack

| Capa | Tecnología |
|---|---|
| Framework | Expo SDK 56 / Expo Router v4 |
| Runtime | React Native 0.85 / React 19 |
| Lenguaje | TypeScript 6 |
| Base de datos | `expo-sqlite` (SQLite local) |
| Bluetooth | `react-native-ble-plx` |
| Gráficas | `react-native-svg` (curvas Bézier custom) |
| Iconos | `@expo/vector-icons` MaterialCommunityIcons |
| Navegación | File-based routing (Expo Router) |

---

## Estructura

```
src/
├── app/
│   ├── (tabs)/
│   │   ├── inicio.tsx       # Dashboard principal: peso + métricas
│   │   ├── historia.tsx     # Historial de mediciones
│   │   ├── graficas.tsx     # Gráficas de evolución
│   │   └── perfiles.tsx     # Gestión de perfiles + tema
│   ├── index.tsx            # Selector de usuario
│   ├── medicion.tsx         # Flujo de pesaje BLE
│   └── perfil/              # Crear / editar perfil
├── components/
│   ├── grafico-linea.tsx    # Chart SVG con gradiente y puntos
│   ├── themed-text.tsx
│   └── themed-view.tsx
├── constants/
│   └── theme.ts             # Tokens de color y espaciado (light/dark)
├── context/
│   ├── tema-context.tsx     # Tema global (lee/escribe SQLite)
│   └── usuario-context.tsx  # Perfil activo
├── db/
│   ├── index.ts             # CREATE TABLE + migraciones
│   ├── usuarios.ts
│   ├── mediciones.ts
│   └── configuracion.ts     # Tabla clave-valor (tema, prefs)
├── hooks/
│   ├── use-color-scheme.ts  # Lee TemaContext en lugar de RN
│   └── use-theme.ts
└── lib/
    ├── calculos.ts          # Algoritmos de composición corporal
    └── ble.ts               # Parser de paquetes BLE
```

---

## Algoritmos de composición corporal

| Métrica | Fórmula / Referencia |
|---|---|
| Grasa corporal % | Deurenberg 1992 (BMI-based) |
| Agua corporal | Hume-Weyers 1971 |
| Masa muscular (con BIA) | Janssen 2000 |
| Masa ósea | Heymsfield (% de peso) |
| Proteína corporal | `masa_magra − agua − masa_ósea` |
| Grasa visceral | Estimación empírica (BMI + edad) |
| BMR | Mifflin-St Jeor |
| TDEE | `BMR × factor de actividad` |

---

## Instalación

### Prerrequisitos

- Node.js 20+
- Expo CLI (`npm i -g expo`)
- iOS: Xcode + simulador o dispositivo físico
- Android: Android Studio + SDK o dispositivo con depuración USB

### Setup

```bash
git clone <repo-url>
cd body-scale
npm install
```

### Desarrollo (Expo Go)

```bash
npm start
# escanear QR con Expo Go en iOS/Android
```

> Bluetooth BLE **no funciona en Expo Go** — requiere build nativo.

### Build nativo

```bash
npx expo prebuild        # genera carpetas ios/ y android/
npm run ios              # build + run en iOS
npm run android          # build + run en Android
```

---

## Base de datos

SQLite local, inicializada en `src/db/index.ts`. Tablas:

| Tabla | Descripción |
|---|---|
| `usuarios` | Perfiles (nombre, género, altura, fecha nac., actividad) |
| `mediciones` | Registros de pesaje con todas las métricas calculadas |
| `configuracion` | Clave-valor para preferencias (e.g. `tema: 'dark'`) |

---

## Permisos (Android)

```
BLUETOOTH
BLUETOOTH_ADMIN
BLUETOOTH_CONNECT
BLUETOOTH_SCAN
ACCESS_FINE_LOCATION
```

---

## Licencia

Privado — todos los derechos reservados.
