import { useTauriInit } from "./hooks/useTauriInit";
import { useAppStore } from "./store/useAppStore";
import { WelcomeScreen } from "./components/WelcomeScreen";
import "./index.css";

function App() {
  useTauriInit();
  const workspacePath = useAppStore((s) => s.config.workspace_path);

  if (!workspacePath) {
    return <WelcomeScreen />;
  }

  return (
    <div className="flex flex-col h-screen bg-white text-gray-900 overflow-hidden">
      {/* Toolbar placeholder */}
      <div className="border-b border-gray-200 bg-gray-50 flex items-center px-3 py-1 text-sm text-gray-500 gap-2">
        <span className="font-semibold text-gray-700">N-PAD</span>
        <span className="text-gray-300">|</span>
        <span>Toolbar — em breve</span>
      </div>
      {/* Main area */}
      <div className="flex flex-1 overflow-hidden">
        <div
          className="border-r border-gray-200 bg-gray-50 text-sm text-gray-500 p-2 overflow-y-auto"
          style={{ width: "var(--sidebar-width)" }}
        >
          Sidebar — em breve
        </div>
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* TabBar placeholder */}
          <div className="border-b border-gray-200 bg-gray-50 h-9 flex items-center px-2 text-xs text-gray-400">
            Abas — em breve
          </div>
          {/* Editor area */}
          <div className="flex-1 flex items-center justify-center text-gray-400 text-sm">
            Abra uma nota na sidebar
          </div>
        </div>
      </div>
      {/* StatusBar placeholder */}
      <div className="border-t border-gray-200 bg-gray-100 h-6 flex items-center px-3 text-xs text-gray-500">
        Status bar — em breve
      </div>
    </div>
  );
}

export default App;
