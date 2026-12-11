import React from 'react';

/**
 * Renders simple markdown paragraphs, headings (## / ###), and bullet lists (- / *)
 * safely as native React elements—never using dangerouslySetInnerHTML.
 */
export function SafeMarkdown({ content }: { content: string }) {
  const blocks = content
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  return (
    <div className="space-y-4 text-[#10143a]/90 leading-relaxed">
      {blocks.map((block, idx) => {
        if (block.startsWith('### ')) {
          return (
            <h4 key={idx} className="font-display text-lg font-bold text-[#10143a]">
              {block.slice(4)}
            </h4>
          );
        }
        if (block.startsWith('## ')) {
          return (
            <h3 key={idx} className="font-display text-xl font-bold text-[#10143a]">
              {block.slice(3)}
            </h3>
          );
        }
        const lines = block.split('\n').map((l) => l.trim());
        if (lines.every((l) => l.startsWith('- ') || l.startsWith('* '))) {
          return (
            <ul key={idx} className="list-disc pl-5 space-y-1.5">
              {lines.map((line, i) => (
                <li key={i}>{line.slice(2)}</li>
              ))}
            </ul>
          );
        }
        return <p key={idx}>{block}</p>;
      })}
    </div>
  );
}
