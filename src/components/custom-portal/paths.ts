export const SIMPLE_EXAMPLE_PATH = "/dashboard/advanced/svix-react-example";
export const PORTAL_BASE = "/dashboard/advanced/custom-portal";

export const portalPaths = {
  home: PORTAL_BASE,
  endpoints: `${PORTAL_BASE}/endpoints`,
  newEndpoint: `${PORTAL_BASE}/endpoints/new`,
  endpoint: (endpointId: string) => `${PORTAL_BASE}/endpoints/${endpointId}`,
  endpointMessage: (endpointId: string, messageId: string) =>
    `${PORTAL_BASE}/endpoints/${endpointId}/messages/${messageId}`,
  messages: `${PORTAL_BASE}/messages`,
  message: (messageId: string) => `${PORTAL_BASE}/messages/${messageId}`,
  eventTypes: `${PORTAL_BASE}/event-types`,
};

export function firstQueryValue(
  value: string | string[] | undefined
): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}
