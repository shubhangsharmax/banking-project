import { useEffect } from 'react';

export function useDocumentTitle(title) {
  useEffect(() => {
    const previous = document.title;
    document.title = title ? `${title} · Bankers` : 'Bankers — Modern Banking';
    return () => {
      document.title = previous;
    };
  }, [title]);
}
