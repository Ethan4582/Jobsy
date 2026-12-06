export type FilterValue = string | string[] | undefined;

export function selectedValues(value: FilterValue): string[] {
  return (Array.isArray(value) ? value : value ? [value] : []).filter(Boolean);
}

export function matchesFilter(value: string, selected: FilterValue): boolean {
  const options = selectedValues(selected);
  return options.length === 0 || options.includes(value);
}
