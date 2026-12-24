/*
 * Puntuación y ordenamiento de combinaciones.
 * La prioridad pertenece a cada grupo individual (escala 1-10).
 */

export function scoreCombination(groups) {
  // TODO: definir y documentar la fórmula de puntuación.
  return groups.reduce((total, group) => total + (group.priority ?? 0), 0);
}

export function sortByPreference(combinations) {
  return [...combinations].sort((a, b) => b.score - a.score);
}
