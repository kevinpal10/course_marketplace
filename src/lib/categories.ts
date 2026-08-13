// Lista fija para el MVP (design.md - Open Questions). `courses.category`
// solo tiene un CHECK... no, es texto libre a nivel de DB; esta lista
// controla los valores ofrecidos desde la UI.
export const CATEGORIES = [
  { value: "programming", label: "Programación" },
  { value: "data", label: "Datos e IA" },
  { value: "design", label: "Diseño" },
  { value: "business", label: "Negocios" },
  { value: "marketing", label: "Marketing" },
  { value: "other", label: "Otro" },
] as const;

export type CategoryValue = (typeof CATEGORIES)[number]["value"];

export function categoryLabel(value: string): string {
  return CATEGORIES.find((c) => c.value === value)?.label ?? value;
}
