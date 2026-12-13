function formatInline(text: string) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, index) => (
    part.startsWith('**') && part.endsWith('**')
      ? <strong key={index} className="font-semibold">{part.slice(2, -2)}</strong>
      : part
  ));
}

export function ChatMessageText({ text }: { text: string }) {
  return (
    <div className="space-y-2 text-sm leading-relaxed wrap-anywhere">
      {text.split('\n').map((line, index) => {
        if (!line.trim()) return <div key={index} className="h-1" aria-hidden="true" />;
        if (line.startsWith('### ')) {
          return <p key={index} className="mt-2 font-bold text-foreground">{formatInline(line.slice(4))}</p>;
        }
        if (line.startsWith('- ') || line.startsWith('* ')) {
          return (
            <p key={index} className="flex items-start gap-2">
              <span aria-hidden="true" className="shrink-0 text-primary">•</span>
              <span>{formatInline(line.slice(2))}</span>
            </p>
          );
        }
        return <p key={index}>{formatInline(line)}</p>;
      })}
    </div>
  );
}
