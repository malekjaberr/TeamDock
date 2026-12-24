import { createContext, useContext, useEffect, useId } from 'react';

/** Ids of the fields that hold text which was typed but not saved. */
export const UnsavedContext = createContext<Set<string> | null>(null);

/** Tells the surrounding sheet to ask before it closes. */
export function useUnsaved(dirty: boolean) {
  const unsaved = useContext(UnsavedContext);
  const id = useId();
  useEffect(() => {
    if (!dirty || !unsaved) return;
    unsaved.add(id);
    return () => { unsaved.delete(id); };
  }, [dirty, id, unsaved]);
}
