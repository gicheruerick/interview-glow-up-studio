import { supabase } from "@/integrations/supabase/client";
import type { AiErrorCode } from "./interview";

export class ApiError extends Error {
  constructor(public code: AiErrorCode) {
    super(code);
  }
}

/** Calls one of the app's own /api routes as the signed-in person. */
export async function apiFetch(path: string, init: RequestInit): Promise<Response> {
  const { data } = await supabase.auth.getSession();
  const headers = new Headers(init.headers);
  const token = data.session?.access_token;
  if (token) headers.set("Authorization", `Bearer ${token}`);
  let response: Response;
  try {
    response = await fetch(path, { ...init, headers });
  } catch {
    throw new ApiError("failed");
  }
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null);
    const code = body && typeof body === "object" && "error" in body ? body.error : null;
    throw new ApiError(code === "credits" || code === "busy" ? code : "failed");
  }
  return response;
}
