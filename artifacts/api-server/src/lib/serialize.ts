/**
 * Converts a Drizzle ORM result (which has Date objects) into a plain JSON-safe
 * object so Zod schemas that expect ISO strings can parse it correctly.
 */
export function serialize<T>(data: T): T {
  return JSON.parse(JSON.stringify(data)) as T;
}
