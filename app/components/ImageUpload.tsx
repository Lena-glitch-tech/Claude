import { useState } from "react";
import { BlockStack, Button, DropZone, InlineStack, Spinner, Text, Thumbnail } from "@shopify/polaris";

/**
 * Uploads an image to Shopify Files through the app (staged upload), then
 * returns its CDN URL. Only images; 2 MB max (decor should stay light).
 */
export function ImageUpload({ value, onChange, label, disabled }: { value: string; onChange(url: string): void; label: string; disabled?: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function upload(file: File) {
    setError("");
    if (!/^image\/(png|webp|gif|svg\+xml|jpeg)$/.test(file.type)) return setError("Use a PNG, WebP, GIF, SVG or JPEG image.");
    if (file.size > 2 * 1024 * 1024) return setError("Images must be 2 MB or smaller.");
    setBusy(true);
    try {
      const stage = await fetch("/api/uploads", { method: "POST", body: JSON.stringify({ step: "stage", filename: file.name, mimeType: file.type, fileSize: file.size }) }).then((r) => r.json());
      if (!stage.url) throw new Error(stage.error || "Upload failed");
      const form = new FormData();
      for (const p of stage.parameters as { name: string; value: string }[]) form.append(p.name, p.value);
      form.append("file", file);
      const put = await fetch(stage.url, { method: "POST", body: form });
      if (!put.ok) throw new Error("Upload failed");
      const done = await fetch("/api/uploads", { method: "POST", body: JSON.stringify({ step: "create", resourceUrl: stage.resourceUrl }) }).then((r) => r.json());
      if (!done.url) throw new Error(done.error || "Shopify is still processing the image; try again in a moment.");
      onChange(done.url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <BlockStack gap="200">
      <Text as="span">{label}</Text>
      {value ? (
        <InlineStack gap="300" blockAlign="center">
          <Thumbnail source={value} alt="" size="small" />
          <Button variant="plain" tone="critical" onClick={() => onChange("")} disabled={disabled}>Remove</Button>
        </InlineStack>
      ) : (
        <DropZone accept="image/*" type="image" allowMultiple={false} disabled={disabled || busy} onDropAccepted={(files) => files[0] && upload(files[0])} label={label} labelHidden>
          {busy ? <div style={{ padding: 20, textAlign: "center" }}><Spinner size="small" /></div> : <DropZone.FileUpload actionHint="PNG, WebP, GIF, SVG or JPEG · max 2 MB" />}
        </DropZone>
      )}
      {error && <Text as="p" tone="critical">{error}</Text>}
    </BlockStack>
  );
}
