import { describe, it, expect, beforeEach } from "vitest";
import { useAppStore } from "./useAppStore";

beforeEach(() => {
  useAppStore.setState({
    tabs: [],
    activeTabId: null,
    splitTabId: null,
    isSplitView: false,
  });
});

describe("tabs", () => {
  it("opens a new tab", () => {
    useAppStore.getState().openTab({
      id: "1",
      path: "/notes/test.md",
      title: "test.md",
      content: "# Hello",
    });
    expect(useAppStore.getState().tabs).toHaveLength(1);
    expect(useAppStore.getState().activeTabId).toBe("1");
  });

  it("does not duplicate open tab with same path", () => {
    const open = useAppStore.getState().openTab;
    open({ id: "1", path: "/notes/test.md", title: "test.md", content: "" });
    open({ id: "2", path: "/notes/test.md", title: "test.md", content: "" });
    expect(useAppStore.getState().tabs).toHaveLength(1);
  });

  it("closes a tab and updates active", () => {
    useAppStore.getState().openTab({ id: "1", path: "/a.md", title: "a.md", content: "" });
    useAppStore.getState().openTab({ id: "2", path: "/b.md", title: "b.md", content: "" });
    useAppStore.getState().closeTab("2");
    expect(useAppStore.getState().tabs).toHaveLength(1);
    expect(useAppStore.getState().activeTabId).toBe("1");
  });

  it("marks tab as dirty on updateTabContent", () => {
    useAppStore.getState().openTab({ id: "1", path: "/a.md", title: "a.md", content: "" });
    useAppStore.getState().updateTabContent("1", "new content");
    expect(useAppStore.getState().tabs[0].isDirty).toBe(true);
  });

  it("markDirty sets isDirty to false", () => {
    useAppStore.getState().openTab({ id: "1", path: "/a.md", title: "a.md", content: "" });
    useAppStore.getState().updateTabContent("1", "content");
    useAppStore.getState().markDirty("1", false);
    expect(useAppStore.getState().tabs[0].isDirty).toBe(false);
  });

  it("updateTabPath updates path and title", () => {
    useAppStore.getState().openTab({ id: "1", path: "/old.md", title: "old.md", content: "" });
    useAppStore.getState().updateTabPath("1", "/new/path/new.md");
    const tab = useAppStore.getState().tabs[0];
    expect(tab.path).toBe("/new/path/new.md");
    expect(tab.title).toBe("new.md");
  });

  it("reorderTabs moves a tab from earlier to later index", () => {
    const { openTab, reorderTabs } = useAppStore.getState();
    openTab({ id: "1", path: "/a.md", title: "a.md", content: "" });
    openTab({ id: "2", path: "/b.md", title: "b.md", content: "" });
    openTab({ id: "3", path: "/c.md", title: "c.md", content: "" });
    reorderTabs(0, 2);
    const ids = useAppStore.getState().tabs.map((t) => t.id);
    expect(ids).toEqual(["2", "3", "1"]);
  });

  it("reorderTabs moves a tab from later to earlier index", () => {
    const { openTab, reorderTabs } = useAppStore.getState();
    openTab({ id: "1", path: "/a.md", title: "a.md", content: "" });
    openTab({ id: "2", path: "/b.md", title: "b.md", content: "" });
    openTab({ id: "3", path: "/c.md", title: "c.md", content: "" });
    reorderTabs(2, 0);
    const ids = useAppStore.getState().tabs.map((t) => t.id);
    expect(ids).toEqual(["3", "1", "2"]);
  });

  it("openBlankTab creates a new untitled tab with empty path", () => {
    const { openBlankTab } = useAppStore.getState();
    openBlankTab();
    const { tabs, activeTabId } = useAppStore.getState();
    const blank = tabs.find((t) => t.id === activeTabId);
    expect(blank).toBeDefined();
    expect(blank!.path).toBe("");
    expect(blank!.title).toBe("Sem título");
    expect(blank!.isDirty).toBe(false);
  });

  it("openBlankTab allows multiple blank tabs", () => {
    const { openBlankTab } = useAppStore.getState();
    openBlankTab();
    openBlankTab();
    const blanks = useAppStore.getState().tabs.filter((t) => t.path === "");
    expect(blanks.length).toBe(2);
  });
});

describe("UI state", () => {
  it("toggleSidebar flips isSidebarVisible", () => {
    const initialVisible = useAppStore.getState().isSidebarVisible;
    useAppStore.getState().toggleSidebar();
    expect(useAppStore.getState().isSidebarVisible).toBe(!initialVisible);
  });

  it("toggleSplitView sets isSplitView and clears splitTabId", () => {
    useAppStore.setState({ splitTabId: "someTab", isSplitView: true });
    useAppStore.getState().toggleSplitView();
    expect(useAppStore.getState().isSplitView).toBe(false);
    expect(useAppStore.getState().splitTabId).toBeNull();
  });

  it("toggleSettings flips isSettingsOpen", () => {
    const store = useAppStore.getState();
    expect(store.isSettingsOpen).toBe(false);
    store.toggleSettings();
    expect(useAppStore.getState().isSettingsOpen).toBe(true);
    store.toggleSettings();
    expect(useAppStore.getState().isSettingsOpen).toBe(false);
  });

  it("updateConfig merges partial config", () => {
    const store = useAppStore.getState();
    store.updateConfig({ editor_padding: 40, line_spacing: "relaxed" });
    const updated = useAppStore.getState().config;
    expect(updated.editor_padding).toBe(40);
    expect(updated.line_spacing).toBe("relaxed");
  });
});
