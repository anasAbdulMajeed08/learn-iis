// Each app knows which control comes next. The desktop owns its presentation.
export function cue(condition, title, detail) {
  return condition ? { 'data-cue': title, 'data-cue-detail': detail } : undefined
}
