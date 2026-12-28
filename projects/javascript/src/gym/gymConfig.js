/**
 * Where the gym API lives. Dev hits the Express mirror (server/gym-routes.js);
 * production hits gym-api.php next to index.html.
 */

const isDev = process.env.NODE_ENV === 'development';

/** REACT_APP_GYM_DEMO=true swaps the API for a browser-only localStorage store (no MySQL needed). */
export const isGymDemo = process.env.REACT_APP_GYM_DEMO === 'true';

/** Sessions last this long so the phone stays signed in at the gym. */
export const GYM_REMEMBER_DAYS = 90;

/**
 * @param {'auth'|'logs'|'last-values'|'exercises'} resource
 * @param {{ id?: number, action?: string, query?: Record<string,string> }} [opts]
 */
export function gymApiUrl(resource, { id = null, action = '', query = {} } = {}) {
  const qs = new URLSearchParams(query).toString();
  if (isDev) {
    let url = `http://localhost:4201/api/gym/${resource}`;
    if (action) url += `/${action}`;
    if (id != null) url += `/${id}`;
    return qs ? `${url}?${qs}` : url;
  }
  const params = new URLSearchParams({ resource, ...query });
  if (action) params.set('action', action);
  if (id != null) params.set('id', String(id));
  return `/gym-api.php?${params.toString()}`;
}
