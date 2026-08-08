import React, { useEffect, useRef } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";

interface Props {
  math: string;
  block?: boolean;
  className?: string;
  key?: React.Key;
}

export default function MathFormula({ math, block = false, className = "" }: Props) {
  const containerRef = useRef<HTMLSpanElement | HTMLDivElement>(null);

  useEffect(() => {
    if (containerRef.current) {
      try {
        katex.render(math, containerRef.current, {
          displayMode: block,
          throwOnError: false,
        });
      } catch (err) {
        console.error("Failed to render math math:", math, err);
      }
    }
  }, [math, block]);

  if (block) {
    return <div ref={containerRef as React.RefObject<HTMLDivElement>} className={`math-block overflow-x-auto overflow-y-hidden py-1 ${className}`} />;
  }
  return <span ref={containerRef as React.RefObject<HTMLSpanElement>} className={`math-inline ${className}`} />;
}

export function MathText({ text, className = "" }: { text: string; className?: string }) {
  if (!text) return null;
  // Splits by $...$ inline math groups
  const parts = text.split(/(\$[^\$]+\$)/g);
  return (
    <span className={className}>
      {parts.map((part, index) => {
        if (part.startsWith("$") && part.endsWith("$")) {
          const mathString = part.slice(1, -1);
          return <MathFormula key={index} math={mathString} />;
        }
        return <span key={index}>{part}</span>;
      })}
    </span>
  );
}
