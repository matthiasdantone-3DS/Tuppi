export function newId(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return `tuppi-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
