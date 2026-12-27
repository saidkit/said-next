/**
 * Validate runtime env once at boot, before the server accepts traffic
 * (ADR-NEXT-S10). A bad config crashes startup — the container never becomes
 * healthy — instead of surfacing as a request-time 500 through the S09 boundary.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { serverEnv } = await import("@/lib/env");
    try {
      serverEnv();
    } catch (error) {
      // Next would keep the server up and answer 500 to every request.
      console.error(error instanceof Error ? error.message : error);
      process.exit(1);
    }
  }
}
