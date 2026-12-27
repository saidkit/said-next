/**
 * JSON-LD as the text of a `<script>`. `<` is written as an escape, so that a
 * `</script>` inside a headline stays text and cannot close the tag.
 */
export function jsonLdText(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
