import { useColorScheme as useSystemScheme } from 'react-native';
import { useTema } from '@/context/tema-context';

export function useColorScheme(): 'light' | 'dark' {
  const { modo } = useTema();
  const system = useSystemScheme();
  if (modo === 'system') return system === 'dark' ? 'dark' : 'light';
  return modo;
}
