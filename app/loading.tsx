import { APP_NAME } from "@/lib/site-config";
export default function Loading() { return <main className="grid min-h-[70svh] place-items-center"><p role="status" className="animate-pulse text-muted-foreground">Loading {APP_NAME}…</p></main>; }
