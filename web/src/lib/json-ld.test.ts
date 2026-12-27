import { expect, it } from "vitest";
import { jsonLdText } from "./json-ld";

it("cannot close the script tag, and reads back unchanged", () => {
  const data = { headline: "About </script><script>alert(1)</script> and <!--" };
  const text = jsonLdText(data);
  expect(text).not.toContain("<");
  expect(JSON.parse(text)).toEqual(data);
});
