import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
} from "react";
import { Editor } from "@tiptap/react";

interface EditorContextValue {
  getEditor: () => Editor | null;
  registerEditor: (editor: Editor | null) => void;
}

const EditorContext = createContext<EditorContextValue>({
  getEditor: () => null,
  registerEditor: () => {},
});

export function EditorProvider({ children }: { children: React.ReactNode }) {
  const editorRef = useRef<Editor | null>(null);
  // Use a state counter to trigger re-renders when editor changes
  const [, setVersion] = useState(0);

  const registerEditor = useCallback((editor: Editor | null) => {
    editorRef.current = editor;
    setVersion((v) => v + 1);
  }, []);

  const getEditor = useCallback(() => editorRef.current, []);

  return (
    <EditorContext.Provider value={{ getEditor, registerEditor }}>
      {children}
    </EditorContext.Provider>
  );
}

export function useEditorContext() {
  return useContext(EditorContext);
}
