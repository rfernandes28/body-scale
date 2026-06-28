export type Genero = 'M' | 'F';
export type NivelActividad = 'SEDENTARIO' | 'LEVE' | 'MODERADO' | 'INTENSO' | 'EXTREMO';

export interface ResultadosCalculo {
  bmi: number;
  grasa_pct: number;
  masa_magra_kg: number;
  masa_muscular_kg: number;
  masa_osea_kg: number;
  agua_pct: number;
  agua_kg: number;
  grasa_visceral: number;
  bmr_kcal: number;
  tdee_kcal: number;
  proteina_pct: number;
  proteina_kg: number;
}

export interface Clasificacion {
  nivel: string;
  color: string;
}

const FACTORES_ACTIVIDAD: Record<NivelActividad, number> = {
  SEDENTARIO: 1.2,
  LEVE: 1.375,
  MODERADO: 1.55,
  INTENSO: 1.725,
  EXTREMO: 1.9,
};

export const ETIQUETAS_ACTIVIDAD: Record<NivelActividad, string> = {
  SEDENTARIO: 'Sedentario (sin ejercicio)',
  LEVE: 'Leve (1-3 días/sem)',
  MODERADO: 'Moderado (3-5 días/sem)',
  INTENSO: 'Intenso (6-7 días/sem)',
  EXTREMO: 'Extremo (trabajo físico)',
};

function redondear(n: number, decimales = 1): number {
  const f = 10 ** decimales;
  return Math.round(n * f) / f;
}

export function calcularEdadDesde(fechaNacimiento: string): number {
  const hoy = new Date();
  const nac = new Date(fechaNacimiento);
  let edad = hoy.getFullYear() - nac.getFullYear();
  const m = hoy.getMonth() - nac.getMonth();
  if (m < 0 || (m === 0 && hoy.getDate() < nac.getDate())) edad--;
  return edad;
}

// BMI: peso(kg) / altura(m)²
export function calcularBMI(peso_kg: number, altura_cm: number): number {
  const h = altura_cm / 100;
  return redondear(peso_kg / (h * h), 2);
}

// BMR Mifflin-St Jeor
export function calcularBMR(peso_kg: number, altura_cm: number, edad: number, genero: Genero): number {
  const base = 10 * peso_kg + 6.25 * altura_cm - 5 * edad;
  return Math.round(genero === 'M' ? base + 5 : base - 161);
}

export function calcularTDEE(bmr: number, nivel: NivelActividad): number {
  return Math.round(bmr * FACTORES_ACTIVIDAD[nivel]);
}

// Deurenberg 1992 — BMI-based, buena correlación general
export function calcularGrasaPct(bmi: number, edad: number, genero: Genero): number {
  const esMasculino = genero === 'M' ? 1 : 0;
  const grasa = (1.2 * bmi) + (0.23 * edad) - (10.8 * esMasculino) - 5.4;
  return redondear(Math.max(3, Math.min(70, grasa)));
}

// Gallagher 2000 (alternativa, no-Asian)
export function calcularGrasaGallagher(bmi: number, edad: number, genero: Genero): number {
  const esMasculino = genero === 'M' ? 1 : 0;
  const grasa = 64.5 - (848.0 / bmi) + (0.079 * edad) - (16.4 * esMasculino);
  return redondear(Math.max(3, Math.min(70, grasa)));
}

// Hume-Weyers 1971 — agua corporal total
export function calcularAgua(peso_kg: number, altura_cm: number, genero: Genero): { agua_kg: number; agua_pct: number } {
  const agua_kg = genero === 'M'
    ? 0.194786 * altura_cm + 0.296785 * peso_kg - 14.012934
    : 0.34454 * altura_cm + 0.183809 * peso_kg - 35.270121;
  return {
    agua_kg: redondear(Math.max(0, agua_kg)),
    agua_pct: redondear(Math.max(0, (agua_kg / peso_kg) * 100)),
  };
}

// LBM desde grasa corporal
export function calcularMasaMagra(peso_kg: number, grasa_pct: number): number {
  return redondear(peso_kg * (1 - grasa_pct / 100));
}

// Heymsfield — masa ósea
export function calcularMasaOsea(peso_kg: number, genero: Genero): number {
  return redondear(peso_kg * (genero === 'M' ? 0.041 : 0.036));
}

// Janssen 2000 — masa muscular esquelética con impedancia (BIA)
export function calcularMusculo(altura_cm: number, impedancia_ohm: number, edad: number, genero: Genero): number {
  const isMale = genero === 'M' ? 1 : 0;
  const smm = 0.401 * (altura_cm * altura_cm / impedancia_ohm) + 3.825 * isMale - 0.071 * edad + 5.102;
  return redondear(Math.max(8, Math.min(75, smm)));
}

// Proteína corporal: masa magra - agua - masa ósea
export function calcularProteina(masa_magra_kg: number, agua_kg: number, masa_osea_kg: number, peso_kg: number): { proteina_kg: number; proteina_pct: number } {
  const proteina_kg = redondear(Math.max(0, masa_magra_kg - agua_kg - masa_osea_kg));
  const proteina_pct = redondear(Math.max(0, (proteina_kg / peso_kg) * 100));
  return { proteina_kg, proteina_pct };
}

// Visceral fat — estimación empírica (sin cintura)
export function calcularGrasaVisceral(bmi: number, edad: number, genero: Genero): number {
  const base = genero === 'M'
    ? bmi * 0.267 + edad * 0.145 - 5.4
    : bmi * 0.235 + edad * 0.128 - 7.2;
  return redondear(Math.max(1, Math.min(20, base)));
}

export function calcularTodo(
  peso_kg: number,
  altura_cm: number,
  edad: number,
  genero: Genero,
  nivel_actividad: NivelActividad,
  impedancia_ohm?: number,
): ResultadosCalculo {
  const bmi = calcularBMI(peso_kg, altura_cm);
  const grasa_pct = calcularGrasaPct(bmi, edad, genero);
  const masa_magra_kg = calcularMasaMagra(peso_kg, grasa_pct);
  const masa_osea_kg = calcularMasaOsea(peso_kg, genero);
  const { agua_kg, agua_pct } = calcularAgua(peso_kg, altura_cm, genero);
  const bmr_kcal = calcularBMR(peso_kg, altura_cm, edad, genero);
  const tdee_kcal = calcularTDEE(bmr_kcal, nivel_actividad);
  const grasa_visceral = calcularGrasaVisceral(bmi, edad, genero);

  const masa_muscular_kg = impedancia_ohm && impedancia_ohm > 100
    ? calcularMusculo(altura_cm, impedancia_ohm, edad, genero)
    : redondear(Math.max(0, masa_magra_kg - masa_osea_kg));

  const { proteina_kg, proteina_pct } = calcularProteina(masa_magra_kg, agua_kg, masa_osea_kg, peso_kg);

  return { bmi, grasa_pct, masa_magra_kg, masa_muscular_kg, masa_osea_kg, agua_pct, agua_kg, grasa_visceral, bmr_kcal, tdee_kcal, proteina_pct, proteina_kg };
}

export function clasificarBMI(bmi: number): Clasificacion {
  if (bmi < 18.5) return { nivel: 'Bajo peso', color: '#FF9F0A' };
  if (bmi < 25) return { nivel: 'Normal', color: '#34C759' };
  if (bmi < 30) return { nivel: 'Sobrepeso', color: '#FF9F0A' };
  if (bmi < 35) return { nivel: 'Obesidad I', color: '#FF6B35' };
  return { nivel: 'Obesidad II', color: '#FF3B30' };
}

export function clasificarGrasa(pct: number, genero: Genero): Clasificacion {
  if (genero === 'M') {
    if (pct < 6) return { nivel: 'Esencial', color: '#FF9F0A' };
    if (pct < 14) return { nivel: 'Atlético', color: '#34C759' };
    if (pct < 18) return { nivel: 'En forma', color: '#34C759' };
    if (pct < 25) return { nivel: 'Aceptable', color: '#FF9F0A' };
    return { nivel: 'Obesidad', color: '#FF3B30' };
  } else {
    if (pct < 14) return { nivel: 'Esencial', color: '#FF9F0A' };
    if (pct < 21) return { nivel: 'Atlética', color: '#34C759' };
    if (pct < 25) return { nivel: 'En forma', color: '#34C759' };
    if (pct < 32) return { nivel: 'Aceptable', color: '#FF9F0A' };
    return { nivel: 'Obesidad', color: '#FF3B30' };
  }
}

export function clasificarProteina(pct: number, genero: Genero): Clasificacion {
  if (genero === 'M') {
    if (pct < 16) return { nivel: 'Bajo', color: '#FF9F0A' };
    if (pct < 20) return { nivel: 'Normal', color: '#34C759' };
    return { nivel: 'Alto', color: '#5B8DEF' };
  } else {
    if (pct < 14) return { nivel: 'Bajo', color: '#FF9F0A' };
    if (pct < 17) return { nivel: 'Normal', color: '#34C759' };
    return { nivel: 'Alto', color: '#5B8DEF' };
  }
}

export function clasificarGrasaVisceral(nivel: number): Clasificacion {
  if (nivel < 10) return { nivel: 'Normal', color: '#34C759' };
  if (nivel < 15) return { nivel: 'Alto', color: '#FF9F0A' };
  return { nivel: 'Muy alto', color: '#FF3B30' };
}

export function formatearFecha(isoString: string): string {
  const d = new Date(isoString);
  return d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });
}
