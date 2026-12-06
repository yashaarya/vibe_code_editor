"use client";

import {
  ChevronDown,
  ChevronRight,
  FilePlus2,
  FileText,
  Folder,
  FolderOpen,
  FolderPlus,
  MoreHorizontal,
  Pencil,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  createProjectFile,
  deleteProjectFile,
  renameProjectFile,
} from "./actions";
import type { ProjectFileRecord } from "./file-types";

type DialogMode = "file" | "folder" | "rename" | null;

export default function FileExplorer({
  projectId,
  files,
  selectedFileId,
  disabled = false,
  onFilesChange,
  onFileOpen,
  onFilesDeleted,
}: {
  projectId: string;
  files: ProjectFileRecord[];
  selectedFileId: string | null;
  disabled?: boolean;
  onFilesChange: (files: ProjectFileRecord[]) => void;
  onFileOpen: (file: ProjectFileRecord) => void;
  onFilesDeleted: (deletedIds: string[]) => void;
}) {
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(
    () => new Set(),
  );
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(null);
  const [dialogMode, setDialogMode] = useState<DialogMode>(null);
  const [dialogName, setDialogName] = useState("");
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [editingEntry, setEditingEntry] = useState<ProjectFileRecord | null>(
    null,
  );
  const [deleteTarget, setDeleteTarget] = useState<ProjectFileRecord | null>(
    null,
  );
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const entriesByParent = useMemo(() => {
    const groups = new Map<string, ProjectFileRecord[]>();
    for (const file of files) {
      const key = file.parentId ?? "";
      const siblings = groups.get(key) ?? [];
      siblings.push(file);
      groups.set(key, siblings);
    }
    for (const siblings of groups.values()) {
      siblings.sort((left, right) =>
        left.name.localeCompare(right.name, undefined, {
          sensitivity: "base",
        }),
      );
    }
    return groups;
  }, [files]);

  const currentFolder = files.find(
    (file) => file.id === currentFolderId && file.isDirectory,
  );

  function getEntryPath(entry: ProjectFileRecord) {
    const parts = [entry.name];
    const visited = new Set([entry.id]);
    let parentId = entry.parentId;

    while (parentId && !visited.has(parentId)) {
      visited.add(parentId);
      const parent = files.find((file) => file.id === parentId);
      if (!parent) break;
      parts.unshift(parent.name);
      parentId = parent.parentId;
    }

    return parts.join("/");
  }

  function toggleExpanded(folderId: string) {
    setExpandedFolders((current) => {
      const next = new Set(current);
      if (next.has(folderId)) next.delete(folderId);
      else next.add(folderId);
      return next;
    });
  }

  function startCreate(mode: "file" | "folder") {
    setDialogMode(mode);
    setEditingEntry(null);
    setDialogName("");
    setDialogError(null);
  }

  function startRename(entry: ProjectFileRecord) {
    setDialogMode("rename");
    setEditingEntry(entry);
    setDialogName(entry.name);
    setDialogError(null);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setDialogError(null);
    setIsSubmitting(true);

    try {
      if (dialogMode === "rename" && editingEntry) {
        const result = await renameProjectFile(
          projectId,
          editingEntry.id,
          dialogName,
        );
        if (!result.ok) {
          setDialogError(result.error);
          return;
        }

        onFilesChange(
          files.map((file) =>
            file.id === result.value.file.id ? result.value.file : file,
          ),
        );
      } else if (dialogMode === "file" || dialogMode === "folder") {
        const parentId = currentFolder?.id ?? null;
        const result = await createProjectFile(
          projectId,
          parentId,
          dialogName,
          dialogMode === "folder",
        );
        if (!result.ok) {
          setDialogError(result.error);
          return;
        }

        const createdFile = result.value.file;
        onFilesChange([...files, createdFile]);
        if (createdFile.isDirectory) {
          setExpandedFolders((current) =>
            new Set(current).add(createdFile.id),
          );
        } else {
          onFileOpen(createdFile);
        }
      }

      setDialogMode(null);
    } catch {
      setDialogError("The change could not be saved. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleteError(null);
    setIsDeleting(true);

    try {
      const result = await deleteProjectFile(projectId, deleteTarget.id);
      if (!result.ok) {
        setDeleteError(result.error);
        return;
      }

      const removedIds = new Set(result.value.deletedIds);
      onFilesChange(files.filter((file) => !removedIds.has(file.id)));
      onFilesDeleted(result.value.deletedIds);
      setExpandedFolders((current) => {
        const next = new Set(current);
        for (const id of removedIds) next.delete(id);
        return next;
      });
      if (currentFolderId && removedIds.has(currentFolderId)) {
        setCurrentFolderId(deleteTarget.parentId);
      }
      setDeleteTarget(null);
    } catch {
      setDeleteError("The file or folder could not be deleted. Please retry.");
    } finally {
      setIsDeleting(false);
    }
  }

  function renderEntry(entry: ProjectFileRecord, depth = 0) {
    const isExpanded = expandedFolders.has(entry.id);
    const children = entriesByParent.get(entry.id) ?? [];

    return (
      <div key={entry.id}>
        <div className="group flex min-w-0 items-center pr-1">
          <button
            type="button"
            className={`flex h-7 min-w-0 flex-1 items-center gap-1.5 rounded px-1 text-left text-xs transition-colors hover:bg-accent ${
              selectedFileId === entry.id
                ? "bg-accent text-accent-foreground"
                : "text-muted-foreground"
            }`}
            style={{ paddingLeft: `${depth * 12 + 6}px` }}
            aria-label={
              entry.isDirectory
                ? `${isExpanded ? "Collapse" : "Expand"} folder ${entry.name}`
                : `Open file ${entry.name}`
            }
            aria-expanded={entry.isDirectory ? isExpanded : undefined}
            aria-current={
              selectedFileId === entry.id ? "page" : undefined
            }
            disabled={disabled}
            title={getEntryPath(entry)}
            onClick={() => {
              if (entry.isDirectory) {
                setCurrentFolderId(entry.id);
                toggleExpanded(entry.id);
              } else {
                setCurrentFolderId(entry.parentId);
                onFileOpen(entry);
              }
            }}
          >
            {entry.isDirectory ? (
              isExpanded ? (
                <ChevronDown className="size-3 shrink-0" aria-hidden="true" />
              ) : (
                <ChevronRight className="size-3 shrink-0" aria-hidden="true" />
              )
            ) : (
              <span className="size-3 shrink-0" aria-hidden="true" />
            )}
            {entry.isDirectory ? (
              isExpanded ? (
                <FolderOpen className="size-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <Folder className="size-3.5 shrink-0" aria-hidden="true" />
              )
            ) : (
              <FileText className="size-3.5 shrink-0" aria-hidden="true" />
            )}
            <span className="truncate">{entry.name}</span>
          </button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                className="size-6 shrink-0 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100"
                aria-label={`Actions for ${entry.name}`}
                disabled={disabled}
              >
                <MoreHorizontal aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                disabled={disabled}
                onSelect={() => startRename(entry)}
              >
                <Pencil aria-hidden="true" />
                Rename
              </DropdownMenuItem>
              <DropdownMenuItem
                variant="destructive"
                disabled={disabled}
                onSelect={() => {
                  setDeleteError(null);
                  setDeleteTarget(entry);
                }}
              >
                <Trash2 aria-hidden="true" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        {entry.isDirectory &&
          isExpanded &&
          children.map((child) => renderEntry(child, depth + 1))}
      </div>
    );
  }

  const dialogTitle =
    dialogMode === "rename"
      ? `Rename ${editingEntry?.isDirectory ? "folder" : "file"}`
      : dialogMode === "folder"
        ? "Create folder"
        : "Create file";

  return (
    <>
      <aside className="flex h-full min-w-0 flex-col border-r bg-muted/20">
        <div className="flex h-10 shrink-0 items-center justify-between gap-1 border-b px-2">
          <span className="truncate pl-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            File Explorer
          </span>
          <div className="flex shrink-0 items-center">
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              disabled={disabled}
              aria-label={`Create file in ${currentFolder ? getEntryPath(currentFolder) : "project root"}`}
              title="New file"
              onClick={() => startCreate("file")}
            >
              <FilePlus2 aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              disabled={disabled}
              aria-label={`Create folder in ${currentFolder ? getEntryPath(currentFolder) : "project root"}`}
              title="New folder"
              onClick={() => startCreate("folder")}
            >
              <FolderPlus aria-hidden="true" />
            </Button>
          </div>
        </div>
        {currentFolder && (
          <div className="flex h-8 shrink-0 items-center gap-1 overflow-hidden border-b px-2 text-[11px]">
            <button
              type="button"
              className="shrink-0 text-muted-foreground hover:text-foreground"
              onClick={() => setCurrentFolderId(null)}
            >
              Project
            </button>
            <ChevronRight
              className="size-3 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
            <span className="truncate font-medium" title={getEntryPath(currentFolder)}>
              {getEntryPath(currentFolder)}
            </span>
          </div>
        )}
        <div className="min-h-0 flex-1 overflow-auto p-1">
          {files.length === 0 ? (
            <div className="px-3 py-8 text-center">
              <FolderOpen
                className="mx-auto size-5 text-muted-foreground"
                aria-hidden="true"
              />
              <p className="mt-2 text-xs font-medium">No files or folders</p>
              <p className="mt-1 text-[11px] leading-5 text-muted-foreground">
                Use the buttons above to add project files.
              </p>
            </div>
          ) : (entriesByParent.get("") ?? []).length === 0 ? (
            <p className="px-3 py-4 text-xs text-muted-foreground">
              This project has no items in its root folder.
            </p>
          ) : (
            (entriesByParent.get("") ?? []).map((entry) => renderEntry(entry))
          )}
        </div>
      </aside>

      <Dialog
        open={dialogMode !== null}
        onOpenChange={(open) => {
          if (!open && !isSubmitting) setDialogMode(null);
        }}
      >
        <DialogContent>
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle>{dialogTitle}</DialogTitle>
              <DialogDescription>
                {dialogMode === "rename"
                  ? `Rename “${editingEntry?.name ?? ""}”.`
                  : `This item will be created inside ${
                      currentFolder
                        ? getEntryPath(currentFolder)
                        : "the project root"
                    }.`}
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <label
                htmlFor="project-file-name"
                className="mb-2 block text-sm font-medium"
              >
                Name
              </label>
              <Input
                id="project-file-name"
                autoFocus
                autoComplete="off"
                maxLength={255}
                value={dialogName}
                onChange={(event) => setDialogName(event.target.value)}
                placeholder={dialogMode === "folder" ? "src" : "index.ts"}
                aria-invalid={Boolean(dialogError)}
                aria-describedby={dialogError ? "file-name-error" : undefined}
              />
              {dialogError && (
                <p
                  id="file-name-error"
                  className="mt-2 text-sm text-destructive"
                  role="alert"
                >
                  {dialogError}
                </p>
              )}
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={isSubmitting}
                onClick={() => setDialogMode(null)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting || !dialogName.trim()}
              >
                {isSubmitting
                  ? "Saving..."
                  : dialogMode === "rename"
                    ? "Rename"
                    : "Create"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open && !isDeleting) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete {deleteTarget?.isDirectory ? "folder" : "file"}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget?.isDirectory
                ? `“${deleteTarget.name}” and all files and folders inside it will be permanently deleted.`
                : `“${deleteTarget?.name ?? ""}” will be permanently deleted.`}
            </AlertDialogDescription>
            {deleteError && (
              <p className="text-sm text-destructive" role="alert">
                {deleteError}
              </p>
            )}
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isDeleting}
              onClick={(event) => {
                event.preventDefault();
                void handleDelete();
              }}
            >
              {isDeleting ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
