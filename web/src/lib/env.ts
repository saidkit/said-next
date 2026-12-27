import "server-only";
import { z } from "zod";

/** `NAME=` in an env file means "not set", as if the line were not there. */
const blankIsUnset = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === "" ? undefined : value), schema);

/**
 * Runtime environment (ADR-NEXT-S10). Validated ONCE at boot via
 * `src/instrumentation.ts` — a missing/malformed value crashes startup, not a
 * request. `import "server-only"` hard-fails if this is pulled into a client
 * bundle. Build-time `NEXT_PUBLIC_*` constants are environment-invariant and
 * belong in a separate client-safe module, never here.
 */
const ServerEnv = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    CMS_CLIENT: blankIsUnset(z.enum(["mdx", "wordpress"]).default("mdx")),
    WORDPRESS_API_URL: blankIsUnset(z.url().optional()),
    // Not `blankIsUnset`: an empty address on a server must stop it, not publish localhost.
    SITE_URL: z.url().default("http://localhost:3000"),
    REVALIDATE_SECRET: blankIsUnset(z.string().optional()),
  })
  .refine((e) => e.CMS_CLIENT !== "wordpress" || Boolean(e.WORDPRESS_API_URL), {
    message: "WORDPRESS_API_URL is required when CMS_CLIENT=wordpress",
    path: ["WORDPRESS_API_URL"],
  });

export type ServerEnv = z.infer<typeof ServerEnv>;

let cached: ServerEnv | undefined;

/** Memoized; first call is `instrumentation.register()` at boot, so a bad config fails startup. */
export function serverEnv(): ServerEnv {
  return (cached ??= parseEnv());
}

/** Names what is wrong and never the value: the text goes to the log. */
function parseEnv(): ServerEnv {
  const parsed = ServerEnv.safeParse(process.env);
  if (parsed.success) return parsed.data;
  const names = [...new Set(parsed.error.issues.map((issue) => String(issue.path[0])))];
  const problems = names.map((name) => `${name} is ${process.env[name] ? "not valid" : "missing"}`);
  throw new Error(`Wrong environment: ${problems.join(", ")}. See .env.example.`);
}
