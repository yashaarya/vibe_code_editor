"use client";

import type { ProjectTemplate } from "@prisma/client";
import {
  ArrowUpRight,
  CalendarDays,
  Clock3,
  Code2,
  FolderCode,
  FolderOpen,
  LayoutDashboard,
  MoreHorizontal,
  Plus,
  Search,
  Settings,
  Trash2,
  Pencil,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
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
import SignOutButton from "./sign-out-button";
import { createProject, deleteProject, renameProject } from "./actions";
import type { ProjectData } from "./project-types";

const templateOptions: { value: ProjectTemplate; label: string }[] = [
  { value: "REACT", label: "React" },
  { value: "NEXTJS", label: "Next.js" },
  { value: "VUE", label: "Vue" },
  { value: "ANGULAR", label: "Angular" },
  { value: "EXPRESS", label: "Express" },
  { value: "HONO", label: "Hono" },
];

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(value));
}

function getInitials(name: string | null, email: string | null) {
  const displayName = name?.trim();
  if (displayName) {
    return displayName
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase();
  }
  return email?.[0]?.toUpperCase() ?? "U";
}

function NavigationLink({
  href,
  icon: Icon,
  children,
}: {
  href: string;
  icon: typeof LayoutDashboard;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
    >
      <Icon className="size-4" aria-hidden="true" />
      {children}
    </a>
  );
}

export default function DashboardClient({
  user,
  projects: initialProjects,
}: {
  user: { name: string | null; email: string | null };
  projects: ProjectData[];
}) {
  const [projects, setProjects] = useState(initialProjects);
  const [query, setQuery] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectData | null>(null);
  const [projectName, setProjectName] = useState("");
  const [template, setTemplate] = useState<ProjectTemplate>("REACT");
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProjectData | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [isDeleting, startDeleteTransition] = useTransition();

  const filteredProjects = useMemo(() => {
    const search = query.trim().toLocaleLowerCase();
    if (!search) return projects;
    return projects.filter((project) => {
      const templateName =
        templateOptions.find((option) => option.value === project.template)
          ?.label ?? project.template;
      return `${project.name} ${templateName}`
        .toLocaleLowerCase()
        .includes(search);
    });
  }, [projects, query]);

  function openCreateDialog() {
    setEditingProject(null);
    setProjectName("");
    setTemplate("REACT");
    setFormError(null);
    setDialogOpen(true);
  }

  function openRenameDialog(project: ProjectData) {
    setEditingProject(project);
    setProjectName(project.name);
    setTemplate(project.template);
    setFormError(null);
    setDialogOpen(true);
  }

  function handleProjectSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    startTransition(async () => {
      try {
        const result = editingProject
          ? await renameProject(editingProject.id, projectName)
          : await createProject(projectName, template);

        if (!result.ok) {
          setFormError(result.error);
          return;
        }

        setProjects((current) =>
          editingProject
            ? current.map((project) =>
                project.id === result.project.id ? result.project : project,
              )
            : [result.project, ...current],
        );
        setDialogOpen(false);
      } catch {
        setFormError(
          "We couldn’t save this project. Check your connection and try again.",
        );
      }
    });
  }

  function handleProjectDelete() {
    if (!deleteTarget) return;
    setDeleteError(null);
    startDeleteTransition(async () => {
      try {
        const result = await deleteProject(deleteTarget.id);
        if (!result.ok) {
          setDeleteError(result.error);
          return;
        }
        setProjects((current) =>
          current.filter((project) => project.id !== deleteTarget.id),
        );
        setDeleteTarget(null);
      } catch {
        setDeleteError(
          "We couldn’t delete this project. Check your connection and try again.",
        );
      }
    });
  }

  const firstName = user.name?.trim().split(/\s+/)[0] || "there";

  return (
    <div className="min-h-screen bg-muted/30">
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b bg-background px-4 sm:px-6 lg:px-8">
        <a
          href="#overview"
          className="flex items-center gap-2.5 font-semibold tracking-tight"
          aria-label="Vibe Code Editor dashboard"
        >
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Code2 className="size-4" aria-hidden="true" />
          </span>
          <span>Vibe Code Editor</span>
        </a>
        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-2.5 sm:flex">
            <div className="flex size-8 items-center justify-center rounded-full bg-muted text-xs font-semibold">
              {getInitials(user.name, user.email)}
            </div>
            <div className="hidden text-right md:block">
              <p className="max-w-40 truncate text-sm font-medium">
                {user.name || "Your account"}
              </p>
              <p className="max-w-40 truncate text-xs text-muted-foreground">
                {user.email}
              </p>
            </div>
          </div>
          <SignOutButton />
        </div>
      </header>

      <div className="mx-auto flex max-w-[1600px]">
        <aside className="hidden w-60 shrink-0 border-r bg-background md:flex md:flex-col">
          <nav aria-label="Main navigation" className="space-y-1 p-4">
            <NavigationLink href="#overview" icon={LayoutDashboard}>
              Dashboard
            </NavigationLink>
            <NavigationLink href="#projects" icon={FolderCode}>
              My Projects
            </NavigationLink>
            <NavigationLink href="#settings" icon={Settings}>
              Settings
            </NavigationLink>
          </nav>
          <div className="mt-auto border-t p-4">
            <p className="truncate text-xs text-muted-foreground">
              Signed in as
            </p>
            <p className="mt-1 truncate text-sm font-medium">
              {user.email || user.name || "Your account"}
            </p>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <nav
            aria-label="Main navigation"
            className="flex gap-1 overflow-x-auto border-b bg-background px-4 py-2 md:hidden"
          >
            <NavigationLink href="#overview" icon={LayoutDashboard}>
              Dashboard
            </NavigationLink>
            <NavigationLink href="#projects" icon={FolderCode}>
              My Projects
            </NavigationLink>
            <NavigationLink href="#settings" icon={Settings}>
              Settings
            </NavigationLink>
          </nav>

          <main className="px-5 py-8 sm:px-8 sm:py-10 lg:px-12">
            <section id="overview" className="scroll-mt-24">
              <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">
                    Your workspace
                  </p>
                  <h1 className="mt-2 text-3xl font-semibold tracking-tight">
                    Welcome back, {firstName}
                  </h1>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Pick up where you left off or start something new.
                  </p>
                </div>
                <Button onClick={openCreateDialog} className="sm:mb-0.5">
                  <Plus aria-hidden="true" />
                  Create New Project
                </Button>
              </div>
            </section>

            <section id="projects" className="mt-10 scroll-mt-24">
              <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-lg font-semibold tracking-tight">
                    My Projects
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Your projects, all in one place.
                  </p>
                </div>
                <div className="relative w-full sm:max-w-xs">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search projects..."
                    aria-label="Search projects"
                    className="h-9 pl-9"
                  />
                </div>
              </div>

              {projects.length === 0 ? (
                <div className="flex min-h-72 flex-col items-center justify-center rounded-xl border border-dashed bg-background px-6 py-12 text-center">
                  <div className="flex size-12 items-center justify-center rounded-xl bg-muted">
                    <FolderOpen
                      className="size-5 text-muted-foreground"
                      aria-hidden="true"
                    />
                  </div>
                  <h3 className="mt-4 font-semibold">No projects yet</h3>
                  <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                    Create a project to get started. Your work will be saved to
                    your account.
                  </p>
                  <Button className="mt-5" onClick={openCreateDialog}>
                    <Plus aria-hidden="true" />
                    Create your first project
                  </Button>
                </div>
              ) : filteredProjects.length === 0 ? (
                <div className="rounded-xl border bg-background px-6 py-16 text-center">
                  <Search
                    className="mx-auto size-5 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <h3 className="mt-3 font-medium">No matching projects</h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Try another project name or template.
                  </p>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {filteredProjects.map((project) => {
                    const templateName =
                      templateOptions.find(
                        (option) => option.value === project.template,
                      )?.label ?? project.template;

                    return (
                      <article
                        key={project.id}
                        className="group rounded-xl border bg-background p-5 shadow-sm transition-colors hover:border-foreground/20"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-center gap-3">
                            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border bg-muted/50">
                              <Code2
                                className="size-5 text-foreground"
                                aria-hidden="true"
                              />
                            </span>
                            <div className="min-w-0">
                              <h3
                                className="truncate font-semibold"
                                title={project.name}
                              >
                                {project.name}
                              </h3>
                              <span className="mt-1 inline-flex items-center rounded-md border bg-muted/40 px-2 py-0.5 text-xs text-muted-foreground">
                                {templateName}
                              </span>
                            </div>
                          </div>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                aria-label={`Actions for ${project.name}`}
                              >
                                <MoreHorizontal aria-hidden="true" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem
                                onSelect={() => openRenameDialog(project)}
                              >
                                <Pencil aria-hidden="true" />
                                Rename
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                variant="destructive"
                                onSelect={() => {
                                  setDeleteError(null);
                                  setDeleteTarget(project);
                                }}
                              >
                                <Trash2 aria-hidden="true" />
                                Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                        <div className="mt-5 grid grid-cols-2 gap-3 border-t pt-4 text-xs text-muted-foreground">
                          <div>
                            <p className="flex items-center gap-1.5">
                              <CalendarDays
                                className="size-3.5"
                                aria-hidden="true"
                              />
                              Created
                            </p>
                            <p className="mt-1.5 font-medium text-foreground">
                              {formatDate(project.createdAt)}
                            </p>
                          </div>
                          <div>
                            <p className="flex items-center gap-1.5">
                              <Clock3
                                className="size-3.5"
                                aria-hidden="true"
                              />
                              Modified
                            </p>
                            <p className="mt-1.5 font-medium text-foreground">
                              {formatDate(project.updatedAt)}
                            </p>
                          </div>
                        </div>
                        <div className="mt-4 flex justify-end border-t pt-3">
                          <Link
                            href={`/playground/${project.id}`}
                            className="inline-flex items-center gap-1 text-sm font-medium text-foreground transition-colors hover:text-muted-foreground"
                            aria-label={`Open ${project.name} in Playground`}
                          >
                            Open project
                            <ArrowUpRight
                              className="size-4"
                              aria-hidden="true"
                            />
                          </Link>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            <section
              id="settings"
              className="mt-12 scroll-mt-24 border-t pt-8"
            >
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-lg font-semibold tracking-tight">
                    Account settings
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Your workspace is connected to this account.
                  </p>
                </div>
                <div className="flex items-center gap-3 rounded-lg border bg-background px-4 py-3">
                  <div className="flex size-9 items-center justify-center rounded-full bg-muted text-xs font-semibold">
                    {getInitials(user.name, user.email)}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {user.name || "Your account"}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {user.email || "Email unavailable"}
                    </p>
                  </div>
                </div>
              </div>
            </section>
          </main>
        </div>
      </div>

      <Dialog
        open={dialogOpen}
        onOpenChange={(open) => {
          if (!isPending) setDialogOpen(open);
        }}
      >
        <DialogContent>
          <form onSubmit={handleProjectSubmit}>
            <DialogHeader>
              <DialogTitle>
                {editingProject ? "Rename project" : "Create a project"}
              </DialogTitle>
              <DialogDescription>
                {editingProject
                  ? "Choose a new name for this project."
                  : "Choose a name and starter template for your workspace."}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <label className="block space-y-2 text-sm font-medium">
                Project name
                <Input
                  autoFocus
                  value={projectName}
                  onChange={(event) => setProjectName(event.target.value)}
                  placeholder="my-awesome-project"
                  maxLength={80}
                  required
                />
              </label>
              {!editingProject && (
                <label className="block space-y-2 text-sm font-medium">
                  Template
                  <select
                    value={template}
                    onChange={(event) => {
                      const option = templateOptions.find(
                        (candidate) => candidate.value === event.target.value,
                      );
                      if (option) setTemplate(option.value);
                    }}
                    className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    {templateOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {formError && (
                <p role="alert" className="text-sm text-destructive">
                  {formError}
                </p>
              )}
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
                disabled={isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending
                  ? "Saving..."
                  : editingProject
                    ? "Save changes"
                    : "Create project"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!isDeleting && !open) setDeleteTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete project?</DialogTitle>
            <DialogDescription>
              This will permanently delete{" "}
              <span className="font-medium text-foreground">
                {deleteTarget?.name}
              </span>
              . This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          {deleteError && (
            <p role="alert" className="text-sm text-destructive">
              {deleteError}
            </p>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleProjectDelete}
              disabled={isDeleting}
            >
              {isDeleting ? "Deleting..." : "Delete project"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
