"use client";

import {
  ArrowLeft,
  CircleAlert,
  Code2,
  LayoutGrid,
  Monitor,
  Moon,
  PanelBottom,
  PanelLeft,
  PanelRight,
  Play,
  Save,
  Sun,
  Terminal,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { PanelImperativeHandle } from "react-resizable-panels";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useIsMobile } from "@/hooks/use-mobile";
import { saveProjectFile } from "./actions";
import FileExplorer from "./file-explorer";
import type { ProjectFileRecord } from "./file-types";

type PlaygroundProject = {
  id: string;
  name: string;
  template: string;
};

function PlaceholderMessage({
  icon: Icon,
  title,
  children,
}: {
  icon: typeof Code2;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-full min-h-52 flex-col items-center justify-center px-6 py-10 text-center">
      <span className="flex size-12 items-center justify-center rounded-xl border bg-background text-muted-foreground shadow-sm">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <p className="mt-4 text-sm font-semibold">{title}</p>
      <p className="mt-1 max-w-sm text-sm leading-6 text-muted-foreground">
        {children}
      </p>
      <span className="mt-4 rounded-full border bg-muted/50 px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
        Temporary placeholder
      </span>
    </div>
  );
}

export default function PlaygroundClient({
  project,
  initialFiles,
}: {
  project: PlaygroundProject;
  initialFiles: ProjectFileRecord[];
}) {
  const explorerRef = useRef<PanelImperativeHandle | null>(null);
  const previewRef = useRef<PanelImperativeHandle | null>(null);
  const terminalRef = useRef<PanelImperativeHandle | null>(null);
  const isMobile = useIsMobile();
  const [isDark, setIsDark] = useState(true);
  const [isExplorerOpen, setIsExplorerOpen] = useState(true);
  const [isPreviewOpen, setIsPreviewOpen] = useState(true);
  const [isTerminalOpen, setIsTerminalOpen] = useState(true);
  const [files, setFiles] = useState(initialFiles);
  const [openFileId, setOpenFileId] = useState<string | null>(null);
  const [draftContent, setDraftContent] = useState("");
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [pendingFile, setPendingFile] = useState<ProjectFileRecord | null>(
    null,
  );
  const activeFile = files.find((file) => file.id === openFileId) ?? null;
  const isDirty = activeFile !== null && activeFile.content !== draftContent;

  useEffect(() => {
    if (isMobile) {
      explorerRef.current?.collapse();
      previewRef.current?.collapse();
    } else {
      explorerRef.current?.expand();
      previewRef.current?.expand();
    }
  }, [isMobile]);

  function togglePanel(
    panelRef: React.RefObject<PanelImperativeHandle | null>,
    setOpen: React.Dispatch<React.SetStateAction<boolean>>,
  ) {
    const panel = panelRef.current;
    if (!panel) return;

    if (panel.isCollapsed()) {
      panel.expand();
      setOpen(true);
    } else {
      panel.collapse();
      setOpen(false);
    }
  }

  function getFilePath(file: ProjectFileRecord) {
    const parts = [file.name];
    let parentId = file.parentId;
    while (parentId) {
      const parent = files.find((item) => item.id === parentId);
      if (!parent) break;
      parts.unshift(parent.name);
      parentId = parent.parentId;
    }
    return parts.join("/");
  }

  function openFile(file: ProjectFileRecord) {
    if (activeFile && activeFile.id !== file.id && isDirty) {
      setPendingFile(file);
      return;
    }

    setOpenFileId(file.id);
    setDraftContent(file.content);
    setSaveError(null);
  }

  function openPendingFile() {
    if (!pendingFile) return;
    setOpenFileId(pendingFile.id);
    setDraftContent(pendingFile.content);
    setSaveError(null);
    setPendingFile(null);
  }

  function handleFilesDeleted(deletedIds: string[]) {
    if (openFileId && deletedIds.includes(openFileId)) {
      setOpenFileId(null);
      setDraftContent("");
      setSaveError(null);
    }
  }

  async function saveActiveFile(): Promise<boolean> {
    if (!activeFile || !isDirty) return true;
    setSaveError(null);
    setIsSaving(true);

    try {
      const result = await saveProjectFile(
        project.id,
        activeFile.id,
        draftContent,
      );
      if (!result.ok) {
        setSaveError(result.error);
        return false;
      }

      setFiles((current) =>
        current.map((file) =>
          file.id === result.value.file.id ? result.value.file : file,
        ),
      );
      setDraftContent(result.value.file.content);
      return true;
    } catch {
      setSaveError("The file could not be saved. Please try again.");
      return false;
    } finally {
      setIsSaving(false);
    }
  }

  async function saveAndOpenPendingFile() {
    const fileToOpen = pendingFile;
    const saved = await saveActiveFile();
    if (saved && fileToOpen) openPendingFile();
  }

  return (
    <div
      className={`flex h-screen min-h-[480px] flex-col overflow-hidden bg-background text-foreground ${
        isDark ? "dark" : ""
      }`}
    >
      <header className="z-10 flex min-h-14 shrink-0 items-center justify-between gap-3 border-b bg-background px-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <Button
            variant="ghost"
            size="icon-sm"
            className="shrink-0"
            asChild
          >
            <Link href="/dashboard" aria-label="Back to dashboard">
              <ArrowLeft aria-hidden="true" />
            </Link>
          </Button>
          <span className="h-5 w-px shrink-0 bg-border" aria-hidden="true" />
          <Code2 className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          <div className="min-w-0">
            <h1 className="truncate text-sm font-semibold">{project.name}</h1>
            <p className="hidden text-[11px] text-muted-foreground sm:block">
              {project.template} workspace
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <div className="hidden items-center gap-0.5 border-r pr-2 sm:flex">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={`${isExplorerOpen ? "Collapse" : "Expand"} file explorer`}
              aria-pressed={isExplorerOpen}
              title="Toggle file explorer"
              onClick={() => togglePanel(explorerRef, setIsExplorerOpen)}
            >
              <PanelLeft aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={`${isTerminalOpen ? "Collapse" : "Expand"} terminal`}
              aria-pressed={isTerminalOpen}
              title="Toggle terminal"
              onClick={() => togglePanel(terminalRef, setIsTerminalOpen)}
            >
              <PanelBottom aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={`${isPreviewOpen ? "Collapse" : "Expand"} live preview`}
              aria-pressed={isPreviewOpen}
              title="Toggle live preview"
              onClick={() => togglePanel(previewRef, setIsPreviewOpen)}
            >
              <PanelRight aria-hidden="true" />
            </Button>
          </div>
          <div className="sm:hidden">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Panel layout controls"
                >
                  <LayoutGrid aria-hidden="true" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem
                  onSelect={() => togglePanel(explorerRef, setIsExplorerOpen)}
                >
                  {isExplorerOpen ? "Collapse" : "Expand"} file explorer
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => togglePanel(terminalRef, setIsTerminalOpen)}
                >
                  {isTerminalOpen ? "Collapse" : "Expand"} terminal
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => togglePanel(previewRef, setIsPreviewOpen)}
                >
                  {isPreviewOpen ? "Collapse" : "Expand"} live preview
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Switch to ${isDark ? "light" : "dark"} theme`}
            title={`Switch to ${isDark ? "light" : "dark"} theme`}
            onClick={() => setIsDark((current) => !current)}
          >
            {isDark ? (
              <Sun aria-hidden="true" />
            ) : (
              <Moon aria-hidden="true" />
            )}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="hidden sm:inline-flex"
            disabled={!activeFile || !isDirty || isSaving}
            title={activeFile ? "Save the open file" : "Open a file to save it"}
            onClick={() => void saveActiveFile()}
          >
            <Save aria-hidden="true" />
            {isSaving ? "Saving..." : "Save"}
          </Button>
          <Button
            type="button"
            size="sm"
            className="hidden sm:inline-flex"
            disabled
            title="Running is unavailable while the editor is a placeholder."
          >
            <Play aria-hidden="true" />
            Run
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            className="sm:hidden"
            disabled={!activeFile || !isDirty || isSaving}
            aria-label="Save file"
            title={activeFile ? "Save the open file" : "Open a file to save it"}
            onClick={() => void saveActiveFile()}
          >
            <Save aria-hidden="true" />
          </Button>
          <Button
            type="button"
            size="icon-sm"
            className="sm:hidden"
            disabled
            aria-label="Run project unavailable"
            title="Running is unavailable while the editor is a placeholder."
          >
            <Play aria-hidden="true" />
          </Button>
        </div>
      </header>

      <main className="min-h-0 flex-1">
        <ResizablePanelGroup
          orientation="vertical"
          className="min-h-0"
          aria-label="Playground panels"
        >
          <ResizablePanel defaultSize={74} minSize={35}>
            <ResizablePanelGroup
              orientation="horizontal"
              className="min-h-0"
              aria-label="Workspace panels"
            >
              <ResizablePanel
                panelRef={explorerRef}
                defaultSize={19}
                minSize={12}
                collapsedSize={0}
                collapsible
                className="min-w-0"
                onResize={(size) => setIsExplorerOpen(size.asPercentage > 0)}
              >
                <FileExplorer
                  projectId={project.id}
                  files={files}
                  selectedFileId={openFileId}
                  disabled={isSaving}
                  onFilesChange={setFiles}
                  onFileOpen={openFile}
                  onFilesDeleted={handleFilesDeleted}
                />
              </ResizablePanel>

              <ResizableHandle withHandle />

              <ResizablePanel defaultSize={54} minSize={25}>
                <section className="flex h-full min-w-0 flex-col">
                  <div className="flex h-10 shrink-0 items-center justify-between border-b bg-muted/20 px-3">
                    <div className="flex min-w-0 items-center gap-2">
                      <Code2
                        className="size-3.5 shrink-0 text-muted-foreground"
                        aria-hidden="true"
                      />
                      <span className="truncate text-xs font-medium text-muted-foreground">
                        {activeFile ? getFilePath(activeFile) : "Editor"}
                      </span>
                    </div>
                    <div className="ml-2 flex shrink-0 items-center gap-2">
                      {saveError && (
                        <span
                          className="max-w-40 truncate text-[11px] text-destructive"
                          role="alert"
                        >
                          {saveError}
                        </span>
                      )}
                      <span className="text-[11px] text-muted-foreground">
                        {activeFile
                          ? isDirty
                            ? "Unsaved changes"
                            : "Saved"
                          : "No file open"}
                      </span>
                    </div>
                  </div>
                  {activeFile ? (
                    <Textarea
                      aria-label={`Edit ${getFilePath(activeFile)}`}
                      className="min-h-0 flex-1 resize-none rounded-none border-0 bg-transparent px-5 py-4 font-mono text-sm leading-6 shadow-none focus-visible:ring-0"
                      spellCheck={false}
                      disabled={isSaving}
                      value={draftContent}
                      onChange={(event) => setDraftContent(event.target.value)}
                      onKeyDown={(event) => {
                        if (
                          (event.ctrlKey || event.metaKey) &&
                          event.key.toLowerCase() === "s"
                        ) {
                          event.preventDefault();
                          void saveActiveFile();
                        }
                      }}
                    />
                  ) : (
                    <div className="min-h-0 flex-1">
                      <PlaceholderMessage
                        icon={Code2}
                        title="Open a file to edit"
                      >
                        Select a file in the explorer to view and edit its
                        contents.
                      </PlaceholderMessage>
                    </div>
                  )}
                </section>
              </ResizablePanel>

              <ResizableHandle withHandle />

              <ResizablePanel
                panelRef={previewRef}
                defaultSize={27}
                minSize={15}
                collapsedSize={0}
                collapsible
                className="min-w-0"
                onResize={(size) => setIsPreviewOpen(size.asPercentage > 0)}
              >
                <aside className="flex h-full min-w-0 flex-col border-l">
                  <div className="flex h-10 shrink-0 items-center justify-between border-b bg-muted/20 px-3">
                    <span className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                      <Monitor className="size-3.5" aria-hidden="true" />
                      Live Preview
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      aria-label="Collapse live preview"
                      onClick={() =>
                        togglePanel(previewRef, setIsPreviewOpen)
                      }
                    >
                      <PanelRight aria-hidden="true" />
                    </Button>
                  </div>
                  <div className="min-h-0 flex-1 bg-muted/10">
                    <PlaceholderMessage
                      icon={Monitor}
                      title="Live preview placeholder"
                    >
                      A live preview will be available when project execution
                      is connected.
                    </PlaceholderMessage>
                  </div>
                </aside>
              </ResizablePanel>
            </ResizablePanelGroup>
          </ResizablePanel>

          <ResizableHandle withHandle />

          <ResizablePanel
            panelRef={terminalRef}
            defaultSize={26}
            minSize={15}
            collapsedSize={0}
            collapsible
            className="min-h-0"
            onResize={(size) => setIsTerminalOpen(size.asPercentage > 0)}
          >
            <section className="flex h-full min-h-0 flex-col border-t">
              <Tabs
                defaultValue="terminal"
                className="flex min-h-0 flex-1 flex-col gap-0"
              >
                <div className="flex h-10 shrink-0 items-center justify-between border-b bg-muted/20 px-3">
                  <TabsList variant="line" className="h-full rounded-none p-0">
                    <TabsTrigger
                      value="terminal"
                      className="h-full gap-2 rounded-none px-2 text-xs"
                    >
                      <Terminal className="size-3.5" aria-hidden="true" />
                      Terminal
                    </TabsTrigger>
                    <TabsTrigger
                      value="problems"
                      className="h-full gap-2 rounded-none px-2 text-xs"
                    >
                      <CircleAlert className="size-3.5" aria-hidden="true" />
                      Problems
                    </TabsTrigger>
                  </TabsList>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    aria-label="Collapse terminal panel"
                    onClick={() => togglePanel(terminalRef, setIsTerminalOpen)}
                  >
                    <PanelBottom aria-hidden="true" />
                  </Button>
                </div>
                <TabsContent value="terminal" className="min-h-0 flex-1">
                  <PlaceholderMessage
                    icon={Terminal}
                    title="Terminal placeholder"
                  >
                    Terminal access is not connected yet. Commands will not run
                    from this panel.
                  </PlaceholderMessage>
                </TabsContent>
                <TabsContent value="problems" className="min-h-0 flex-1">
                  <PlaceholderMessage
                    icon={CircleAlert}
                    title="Problems placeholder"
                  >
                    Diagnostics will appear here when the editor is connected.
                  </PlaceholderMessage>
                </TabsContent>
              </Tabs>
            </section>
          </ResizablePanel>
        </ResizablePanelGroup>
      </main>
      <AlertDialog
        open={pendingFile !== null}
        onOpenChange={(open) => {
          if (!open && !isSaving) setPendingFile(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Unsaved changes</AlertDialogTitle>
            <AlertDialogDescription>
              Save your changes before opening another file?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSaving}>
              Keep editing
            </AlertDialogCancel>
            <Button
              type="button"
              variant="outline"
              disabled={isSaving}
              onClick={openPendingFile}
            >
              Discard changes
            </Button>
            <AlertDialogAction
              disabled={isSaving}
              onClick={(event) => {
                event.preventDefault();
                void saveAndOpenPendingFile();
              }}
            >
              {isSaving ? "Saving..." : "Save and open"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
