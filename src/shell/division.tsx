import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { DivisionId } from '@/data/types'

export type DivisionScope = 'all' | DivisionId
const Ctx = createContext<{ scope: DivisionScope; setScope: (s: DivisionScope) => void }>({ scope: 'all', setScope: () => {} })
export function DivisionProvider({ children }: { children: ReactNode }) {
  const [scope, setScopeState] = useState<DivisionScope>(() => (localStorage.getItem('sc:scope') as DivisionScope) || 'all')
  useEffect(() => { localStorage.setItem('sc:scope', scope) }, [scope])
  return <Ctx.Provider value={{ scope, setScope: setScopeState }}>{children}</Ctx.Provider>
}
/** The consolidated (all divisions) or single-division view chosen in the sidebar switcher. */
export const useScope = () => useContext(Ctx)
export const inScope = (scope: DivisionScope, d?: DivisionId | DivisionId[]) => scope === 'all' || (Array.isArray(d) ? d.includes(scope) : d === scope)
