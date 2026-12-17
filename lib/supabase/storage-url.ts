export function safeStorageImageUrl(value: string | null | undefined): string | null {
  if (!value) return null;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!supabaseUrl) return null;

  try {
    const allowedOrigin = new URL(supabaseUrl).origin;
    const parsed = new URL(value);
    if (parsed.origin !== allowedOrigin) return null;
    if (
      !parsed.pathname.startsWith("/storage/v1/object/public/")
      && !parsed.pathname.startsWith("/storage/v1/object/sign/")
    ) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}
