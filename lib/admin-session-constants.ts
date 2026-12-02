export const ADMIN_BROADCAST_CHANNEL = "kreva_admin_session";

export type AdminBroadcastMessage =
  | { type: "SIGNED_OUT"; reason?: string }
  | { type: "SIGNED_IN" };
