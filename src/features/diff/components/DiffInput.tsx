import { useRef, useId, type ChangeEvent, type DragEvent } from "react";
import { useTranslations } from "use-intl";
import { Braces, Upload } from "lucide-react";
import { LineNumberedTextarea } from "../../../components/ui/line-numbered-textarea";
import { MicroButton, PaneFrame } from "../../../components/workbench";
import { showToast } from "../../../libs/toast";
import { isBinaryFile } from "../../../libs/file/binary-sniff";
import { exceedsTextByteLimit, MAX_FILE_BYTES } from "../../../libs/file/limits";
import { formatJson } from "../../../libs/diff/json-format";

export interface DiffInputProps {
  value: string;
  onChange: (next: string) => void;
  label: string;
  placeholder: string;
  accent?: "cyan" | "purple";
  containerHeight?: string;
}

export function DiffInput({
  value,
  onChange,
  label,
  placeholder,
  containerHeight = "35vh",
}: DiffInputProps) {
  const t = useTranslations("diff");
  const tc = useTranslations("common");
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const dropRef = useRef<HTMLDivElement | null>(null);
  const inputId = useId();
  const textareaId = `${inputId}-textarea`;

  function changeText(text: string) {
    if (exceedsTextByteLimit(text, MAX_FILE_BYTES)) {
      showToast(
        tc("textTooLarge", { limit: MAX_FILE_BYTES / (1024 * 1024) }),
        "danger",
        3000,
      );
      return;
    }
    onChange(text);
  }

  async function handleFile(file: File) {
    if (file.size > MAX_FILE_BYTES) {
      showToast(t("tooLarge"), "danger", 3000);
      return;
    }
    const binary = await isBinaryFile(file);
    if (binary) {
      showToast(t("binaryRejected"), "danger", 3000);
      return;
    }
    const text = await file.text();
    changeText(text);
  }

  function onPick(ev: ChangeEvent<HTMLInputElement>) {
    const file = ev.target.files?.[0];
    ev.target.value = "";
    if (file) void handleFile(file);
  }

  function onDrop(ev: DragEvent<HTMLDivElement>) {
    ev.preventDefault();
    const file = ev.dataTransfer.files?.[0];
    if (file) void handleFile(file);
  }

  function onDragOver(ev: DragEvent<HTMLDivElement>) {
    ev.preventDefault();
  }

  function onFormatJson() {
    const result = formatJson(value);
    if (!result.ok) {
      showToast(
        t("formatJsonInvalid", { message: result.message }),
        "danger",
        4000,
      );
      return;
    }
    changeText(result.text);
  }

  const showLineNumbers =
    value.length < 512 * 1024 && value.split("\n").length <= 5000;

  return (
    <PaneFrame
      label={label}
      htmlFor={textareaId}
      variant="input"
      actions={
        <>
          <MicroButton onClick={() => fileInputRef.current?.click()}>
            <Upload size={13} aria-hidden="true" />
            {t("uploadFile")}
          </MicroButton>
          <input
            ref={fileInputRef}
            id={`${inputId}-file`}
            type="file"
            className="hidden"
            onChange={onPick}
            aria-label={t("uploadFile")}
          />
          <MicroButton onClick={onFormatJson} disabled={!value}>
            <Braces size={13} aria-hidden="true" />
            {t("formatJson")}
          </MicroButton>
          <MicroButton
            danger
            disabled={!value}
            onClick={() => {
              onChange("");
              showToast(tc("cleared"), "danger", 2000);
            }}
          >
            {tc("clear")}
          </MicroButton>
        </>
      }
    >
      {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions -- drag-and-drop zone */}
      <div
        ref={dropRef}
        onDrop={onDrop}
        onDragOver={onDragOver}
        className="relative p-2"
        style={{ height: containerHeight }}
      >
        <LineNumberedTextarea
          id={textareaId}
          placeholder={placeholder}
          rows={12}
          value={value}
          onChange={(e) => changeText(e.target.value)}
          className="h-full font-mono text-[0.875rem]"
          showLineNumbers={showLineNumbers}
        />
      </div>
    </PaneFrame>
  );
}
