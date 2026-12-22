export async function withRetry(fn, attempts = 3, delayMs = 800) {
  let lastErr = null;
  for (let i = 0; i < attempts; i++) {
    const { data, error } = await fn();
    if (!error) return data;
    lastErr = error;
    if (i < attempts - 1) {
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw new Error(lastErr?.message || "Supabase request failed");
}
