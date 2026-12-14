"use client";

import { useRef, useState, type DragEvent, type ChangeEvent } from "react";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function FileDropzone({
  files,
  onFilesChange,
  disabled,
}: {
  files: FileList | File[] | null;
  onFilesChange: (files: FileList | null) => void;
  disabled?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const fileArray = files ? Array.from(files) : [];
  const count = fileArray.length;

  function openPicker() {
    if (disabled) return;
    inputRef.current?.click();
  }

  function onInputChange(e: ChangeEvent<HTMLInputElement>) {
    onFilesChange(e.target.files);
  }

  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
    if (disabled) return;
    const dropped = e.dataTransfer.files;
    if (dropped && dropped.length > 0) {
      onFilesChange(dropped);
      if (inputRef.current) {
        // Keep native input in sync for form UX; FileList assignment is limited,
        // so we rely on controlled `files` state from the parent.
        inputRef.current.value = "";
      }
    }
  }

  function onDragOver(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    if (!disabled) setDragging(true);
  }

  function onDragLeave(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
  }

  const previewNames = fileArray.slice(0, 3).map((f) => f.name);
  const extra = count > 3 ? count - 3 : 0;

  return (
    <div className="space-y-3">
      <input
        ref={inputRef}
        type="file"
        accept=".json,application/json"
        multiple
        className="sr-only"
        disabled={disabled}
        onChange={onInputChange}
      />
      <div
        role="button"
        tabIndex={0}
        aria-disabled={disabled}
        className={cn(
          "file-dropzone",
          dragging && "file-dropzone-active",
          count > 0 && "file-dropzone-has-files",
          disabled && "pointer-events-none opacity-60",
        )}
        onClick={openPicker}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            openPicker();
          }
        }}
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
      >
        <div className="flex size-10 items-center justify-center rounded-lg bg-brand-accent text-[color:var(--brand-on-accent)]">
          <Upload className="size-5" aria-hidden />
        </div>
        {count === 0 ? (
          <>
            <p className="text-sm font-medium text-brand-ink">
              Arrastra archivos JSON aquí
            </p>
            <p className="text-xs text-brand-muted">o</p>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                openPicker();
              }}
            >
              Seleccionar archivos
            </Button>
          </>
        ) : (
          <>
            <p className="text-sm font-medium text-brand-ink">
              {count} archivo{count === 1 ? "" : "s"} listo
              {count === 1 ? "" : "s"}
            </p>
            <ul className="max-w-md space-y-0.5 text-xs text-brand-muted">
              {previewNames.map((name) => (
                <li key={name} className="truncate font-mono">
                  {name}
                </li>
              ))}
              {extra > 0 ? <li>+{extra} más</li> : null}
            </ul>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                openPicker();
              }}
            >
              Cambiar selección
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
