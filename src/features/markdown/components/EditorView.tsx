import { LineNumberedTextarea } from "../../../components/ui/line-numbered-textarea";

export interface EditorViewProps {
  value: string;
  onChange: (next: string) => void;
  placeholder: string;
  scrollRef?: React.RefObject<HTMLTextAreaElement | null>;
  onScroll?: (ev: React.UIEvent<HTMLTextAreaElement>) => void;
}

export function EditorView({ value, onChange, placeholder, scrollRef, onScroll }: EditorViewProps) {
  const showLineNumbers = value.length < 512 * 1024 && value.split("\n").length <= 5000;

  return (
    <LineNumberedTextarea
      ref={scrollRef}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onScroll={onScroll}
      placeholder={placeholder}
      showLineNumbers={showLineNumbers}
      autoGrow
      spellCheck={false}
      className="min-h-[50vh]"
    />
  );
}
