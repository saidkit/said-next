import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Each test reads the environment anew: `serverEnv` keeps its first answer.
async function read(env: Record<string, string>) {
  for (const [name, value] of Object.entries(env)) vi.stubEnv(name, value);
  return (await import("./env")).serverEnv();
}

describe("serverEnv", () => {
  beforeEach(() => {
    vi.resetModules();
    for (const name of ["CMS_CLIENT", "WORDPRESS_API_URL", "SITE_URL", "REVALIDATE_SECRET"]) vi.stubEnv(name, undefined);
  });
  afterEach(() => vi.unstubAllEnvs());

  it("needs nothing set", async () => {
    expect(await read({})).toMatchObject({ CMS_CLIENT: "mdx", SITE_URL: "http://localhost:3000" });
  });

  it("takes an empty optional variable as not set", async () => {
    const env = await read({ CMS_CLIENT: "", WORDPRESS_API_URL: "", REVALIDATE_SECRET: "" });
    expect(env.CMS_CLIENT).toBe("mdx");
    expect(env.WORDPRESS_API_URL).toBeUndefined();
    expect(env.REVALIDATE_SECRET).toBeUndefined();
  });

  it("still asks for the address WordPress needs, and refuses an empty site address", async () => {
    await expect(read({ CMS_CLIENT: "wordpress", WORDPRESS_API_URL: "", SITE_URL: "" })).rejects.toThrow("SITE_URL is missing");
  });

  it("names the missing variable", async () => {
    await expect(read({ CMS_CLIENT: "wordpress" })).rejects.toThrow("WORDPRESS_API_URL is missing");
  });

  it("names every wrong variable, and never its value", async () => {
    const error = await read({ SITE_URL: "wrong-address", CMS_CLIENT: "wrong-client" }).catch((e: Error) => e);
    expect(String(error)).toContain("SITE_URL is not valid");
    expect(String(error)).toContain("CMS_CLIENT is not valid");
    expect(String(error)).not.toMatch(/wrong-/);
  });
});
