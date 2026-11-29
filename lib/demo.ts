// Demo mode: DEMO_MODE=true skips Supabase sign-in. If DEMO_PASSWORD is also set, visitors must enter it once.
export const DEMO = process.env.DEMO_MODE === "true";
export const demoToken = async () => {
  const pw = process.env.DEMO_PASSWORD;
  if (!pw) return null;
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`demo:${pw}`));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
};
