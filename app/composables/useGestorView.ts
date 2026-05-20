export type GestorView = 'procesos' | 'usuarios' | 'revisiones'

export function useGestorView() {
  const view = useState<GestorView>('gestor-view', () => 'procesos')
  return { view }
}
