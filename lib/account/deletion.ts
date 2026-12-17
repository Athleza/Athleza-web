import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const OWNED_BUCKETS = [
  "avatars",
  "group-avatars",
  "group-covers",
  "group-post-images",
] as const;

type AdminClient = ReturnType<typeof createSupabaseAdminClient>;

export async function listOwnedObjects(admin: AdminClient, bucket: string, root: string) {
  const files: string[] = [];
  const pending = [root];
  while (pending.length) {
    const prefix = pending.pop()!;
    const { data, error } = await admin.storage.from(bucket).list(prefix, { limit: 1000 });
    if (error) throw error;
    for (const entry of data ?? []) {
      const path = `${prefix}/${entry.name}`;
      if (entry.id) files.push(path);
      else pending.push(path);
    }
  }
  return files;
}

export async function cleanupOwnedStorage(admin: AdminClient, userId: string) {
  const failures: Array<{ bucket: string; message: string }> = [];
  for (const bucket of OWNED_BUCKETS) {
    try {
      const paths = await listOwnedObjects(admin, bucket, userId);
      if (!paths.length) continue;
      const { error } = await admin.storage.from(bucket).remove(paths);
      if (error) failures.push({ bucket, message: error.message });
    } catch (error) {
      failures.push({
        bucket,
        message: error instanceof Error ? error.message : "Storage listing failed.",
      });
    }
  }
  return failures;
}

export function deletionErrorText(value: unknown) {
  const text = value instanceof Error ? value.message : String(value ?? "Unknown deletion error.");
  return text.slice(0, 4000);
}
