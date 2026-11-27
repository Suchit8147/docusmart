import { useCallback, useState } from 'react';
import type { EditorDocumentSnapshot } from '../types';

interface HistoryState {
  past: EditorDocumentSnapshot[];
  present: EditorDocumentSnapshot;
  future: EditorDocumentSnapshot[];
}

const EMPTY_SNAPSHOT: EditorDocumentSnapshot = {
  textBlocks: [],
  elements: [],
  pageOrder: [],
};

const MAX_HISTORY = 40;

export function useEditorHistory() {
  const [state, setState] = useState<HistoryState>({
    past: [],
    present: EMPTY_SNAPSHOT,
    future: [],
  });

  const reset = useCallback((initial: EditorDocumentSnapshot) => {
    setState({
      past: [],
      present: initial,
      future: [],
    });
  }, []);

  const commit = useCallback(
    (updater: (prev: EditorDocumentSnapshot) => EditorDocumentSnapshot) => {
      setState((curr) => {
        const nextPresent = updater(curr.present);
        if (nextPresent === curr.present) return curr;
        const nextPast = [...curr.past, curr.present].slice(-MAX_HISTORY);
        return {
          past: nextPast,
          present: nextPresent,
          future: [],
        };
      });
    },
    []
  );

  const undo = useCallback(() => {
    setState((curr) => {
      if (curr.past.length === 0) return curr;
      const previous = curr.past[curr.past.length - 1];
      return {
        past: curr.past.slice(0, -1),
        present: previous,
        future: [curr.present, ...curr.future].slice(0, MAX_HISTORY),
      };
    });
  }, []);

  const redo = useCallback(() => {
    setState((curr) => {
      if (curr.future.length === 0) return curr;
      const next = curr.future[0];
      return {
        past: [...curr.past, curr.present].slice(-MAX_HISTORY),
        present: next,
        future: curr.future.slice(1),
      };
    });
  }, []);

  return {
    snapshot: state.present,
    canUndo: state.past.length > 0,
    canRedo: state.future.length > 0,
    reset,
    commit,
    undo,
    redo,
  };
}
