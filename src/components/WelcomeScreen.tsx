import { invoke } from "@tauri-apps/api/core";
import { useAppStore } from "../store/useAppStore";

export function WelcomeScreen() {
  const { setWorkspacePath } = useAppStore();

  async function handleChooseWorkspace() {
    const path = await invoke<string | null>("pick_directory");
    if (path) {
      await invoke("set_workspace", { path });
      setWorkspacePath(path);
    }
  }

  return (
    <div className="flex flex-col items-center justify-center h-screen bg-gray-50 dark:bg-[#1e1e1e] gap-6">
      <div className="text-center">
        <h1 className="text-5xl font-bold text-gray-800 dark:text-gray-100 mb-3 tracking-tight">N-PAD</h1>
        <p className="text-gray-500 dark:text-gray-400 text-lg">Bloco de notas moderno e poderoso</p>
      </div>
      <button
        onClick={handleChooseWorkspace}
        className="px-8 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 active:bg-blue-800 transition-colors font-medium text-base shadow-sm"
      >
        Escolher pasta de trabalho
      </button>
      <p className="text-sm text-gray-400 dark:text-gray-500">
        Todas as suas notas ficam salvas como arquivos .md
      </p>
    </div>
  );
}
