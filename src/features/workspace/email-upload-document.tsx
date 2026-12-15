"use client";

import { useRef } from "react";
import { Upload, X } from "lucide-react";
import { Button, IconButton } from "@/components/ui/button";
import { useEmailStore } from "@/features/workspace/email-store";

/** Adds the marketer's own documents to the email. They are new, so MLR reviews each one. */
export function UploadDocumentButton() {
  const uploads = useEmailStore((s) => s.uploads);
  const setEmail = useEmailStore((s) => s.set);
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <Button size="sm" variant="secondary" onClick={() => input.current?.click()} className="gap-1.5 font-bold">
        <Upload className="size-3.5" />
        Upload a Document
      </Button>
      <input
        ref={input}
        type="file"
        multiple
        accept=".pdf,.doc,.docx,.ppt,.pptx"
        aria-label="Upload a document"
        className="hidden"
        onChange={(e) => {
          const added = Array.from(e.target.files ?? []).map((file, i) => ({ id: `upload-${Date.now()}-${i}`, name: file.name, size: file.size, url: URL.createObjectURL(file) }));
          if (added.length) setEmail({ uploads: [...uploads, ...added] });
          e.target.value = "";
        }}
      />
    </>
  );
}

export function RemoveUpload({ id, title }: { id: string; title: string }) {
  const uploads = useEmailStore((s) => s.uploads);
  const setEmail = useEmailStore((s) => s.set);
  return (
    <IconButton
      size={7}
      aria-label={`Remove ${title}`}
      onClick={() => {
        const gone = uploads.find((u) => u.id === id);
        if (gone) URL.revokeObjectURL(gone.url);
        setEmail({ uploads: uploads.filter((u) => u.id !== id) });
      }}
    >
      <X className="size-3.5" />
    </IconButton>
  );
}
