/**
 * fetch() wrapper for admin dashboard mutations. Behaves exactly like fetch,
 * but when the server rejects the request (or the network fails) the admin is
 * told, so a failed database write is never silently ignored. Callers that
 * reload their list afterwards then show the real persisted state.
 */
export async function adminFetch(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(input, init);
  } catch {
    window.alert("Network error: your change was NOT saved. Please try again.");
    throw new Error("network");
  }
  if (!res.ok) {
    let message = `Request failed (${res.status}).`;
    try {
      const body = (await res.clone().json()) as { error?: string };
      if (body.error) message = body.error;
    } catch {
      // non-JSON error body
    }
    if (res.status === 401) message = "Your session expired. Please sign in again.";
    window.alert(`Not saved: ${message}`);
  }
  return res;
}
