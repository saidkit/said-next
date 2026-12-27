import { describe, expect, it } from "vitest";
import { submitContact } from "./submit";

function form(fields: Record<string, string>) {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, value);
  return data;
}

describe("submitContact", () => {
  it("accepts a valid form", async () => {
    const state = await submitContact({ ok: true }, form({ email: "ada@example.com", message: "Hi" }));
    expect(state.ok).toBe(true);
    expect(state.errors).toBeUndefined();
  });

  it("returns an error for each wrong field instead of throwing", async () => {
    const state = await submitContact({ ok: true }, form({ email: "nope", message: "" }));
    expect(state).toMatchObject({
      ok: false,
      errors: { email: "Enter a valid email.", message: "Message can't be empty." },
    });
  });
});
