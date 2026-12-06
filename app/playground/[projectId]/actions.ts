"use server";

import { Prisma } from "@prisma/client";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import type { ProjectFileRecord } from "./file-types";

type ActionResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: string };

type AuthorizedProject =
  | { ok: true; id: string }
  | { ok: false; error: string };

async function authorizeProject(projectId: unknown): Promise<AuthorizedProject> {
  if (typeof projectId !== "string" || projectId.length === 0) {
    return { ok: false, error: "This project could not be found." };
  }

  const session = await auth();
  const ownerId = session?.user?.id;
  if (!ownerId) {
    return { ok: false, error: "Please sign in to manage project files." };
  }

  const project = await db.project.findFirst({
    where: { id: projectId, ownerId },
    select: { id: true },
  });
  if (!project) {
    return { ok: false, error: "This project could not be found." };
  }

  return { ok: true, id: project.id };
}

function normalizeFileName(value: unknown): string | null {
  if (typeof value !== "string") return null;

  const name = value.trim().normalize("NFC");
  if (
    name.length === 0 ||
    name.length > 255 ||
    name === "." ||
    name === ".." ||
    /[<>:"/\\|?*\u0000-\u001f\u007f]/.test(name) ||
    /[. ]$/.test(name) ||
    /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\..*)?$/i.test(name)
  ) {
    return null;
  }

  return name;
}

function getFileNameKey(name: string) {
  return name.toLowerCase();
}

async function parentDirectoryExists(
  projectId: string,
  parentId: unknown,
): Promise<boolean> {
  if (parentId === null) return true;
  if (typeof parentId !== "string" || parentId.length === 0) return false;

  const parent = await db.projectFile.findFirst({
    where: { id: parentId, projectId, isDirectory: true },
    select: { id: true },
  });

  return parent !== null;
}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}

export async function createProjectFile(
  projectId: string,
  parentId: string | null,
  name: string,
  isDirectory: boolean,
): Promise<ActionResult<{ file: ProjectFileRecord }>> {
  const project = await authorizeProject(projectId);
  if (!project.ok) return project;

  const normalizedName = normalizeFileName(name);
  if (!normalizedName) {
    return { ok: false, error: "Enter a valid file or folder name." };
  }
  if (typeof isDirectory !== "boolean") {
    return { ok: false, error: "Choose whether to create a file or folder." };
  }
  if (!(await parentDirectoryExists(project.id, parentId))) {
    return { ok: false, error: "The selected parent folder could not be found." };
  }

  const existing = await db.projectFile.findFirst({
    where: {
      projectId: project.id,
      parentId,
      nameKey: getFileNameKey(normalizedName),
    },
    select: { id: true },
  });
  if (existing) {
    return { ok: false, error: "A file or folder with that name already exists here." };
  }

  try {
    const file = await db.projectFile.create({
      data: {
        projectId: project.id,
        parentId,
        name: normalizedName,
        nameKey: getFileNameKey(normalizedName),
        isDirectory,
      },
      select: {
        id: true,
        projectId: true,
        parentId: true,
        name: true,
        isDirectory: true,
        content: true,
      },
    });

    return { ok: true, value: { file } };
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return {
        ok: false,
        error: "A file or folder with that name already exists here.",
      };
    }
    throw error;
  }
}

export async function renameProjectFile(
  projectId: string,
  fileId: string,
  name: string,
): Promise<ActionResult<{ file: ProjectFileRecord }>> {
  const project = await authorizeProject(projectId);
  if (!project.ok) return project;

  if (typeof fileId !== "string" || fileId.length === 0) {
    return { ok: false, error: "This file or folder could not be found." };
  }

  const normalizedName = normalizeFileName(name);
  if (!normalizedName) {
    return { ok: false, error: "Enter a valid file or folder name." };
  }

  const existingFile = await db.projectFile.findFirst({
    where: { id: fileId, projectId: project.id },
    select: { id: true, parentId: true },
  });
  if (!existingFile) {
    return { ok: false, error: "This file or folder could not be found." };
  }
  if (!(await parentDirectoryExists(project.id, existingFile.parentId))) {
    return { ok: false, error: "The parent folder could not be found." };
  }

  const sibling = await db.projectFile.findFirst({
    where: {
      projectId: project.id,
      parentId: existingFile.parentId,
      nameKey: getFileNameKey(normalizedName),
      id: { not: existingFile.id },
    },
    select: { id: true },
  });
  if (sibling) {
    return { ok: false, error: "A file or folder with that name already exists here." };
  }

  try {
    await db.projectFile.update({
      where: { id: existingFile.id },
      data: {
        name: normalizedName,
        nameKey: getFileNameKey(normalizedName),
      },
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return {
        ok: false,
        error: "A file or folder with that name already exists here.",
      };
    }
    throw error;
  }

  const file = await db.projectFile.findFirst({
    where: { id: existingFile.id, projectId: project.id },
    select: {
      id: true,
      projectId: true,
      parentId: true,
      name: true,
      isDirectory: true,
      content: true,
    },
  });
  if (!file) {
    return { ok: false, error: "This file or folder could not be found." };
  }

  return { ok: true, value: { file } };
}

export async function saveProjectFile(
  projectId: string,
  fileId: string,
  content: string,
): Promise<ActionResult<{ file: ProjectFileRecord }>> {
  const project = await authorizeProject(projectId);
  if (!project.ok) return project;

  if (typeof fileId !== "string" || fileId.length === 0) {
    return { ok: false, error: "This file could not be found." };
  }
  if (typeof content !== "string") {
    return { ok: false, error: "File contents must be text." };
  }

  const existingFile = await db.projectFile.findFirst({
    where: { id: fileId, projectId: project.id },
    select: { id: true, isDirectory: true },
  });
  if (!existingFile || existingFile.isDirectory) {
    return { ok: false, error: "This file could not be found." };
  }

  const file = await db.projectFile.update({
    where: { id: existingFile.id },
    data: { content },
    select: {
      id: true,
      projectId: true,
      parentId: true,
      name: true,
      isDirectory: true,
      content: true,
    },
  });

  return { ok: true, value: { file } };
}

export async function deleteProjectFile(
  projectId: string,
  fileId: string,
): Promise<ActionResult<{ deletedIds: string[] }>> {
  const project = await authorizeProject(projectId);
  if (!project.ok) return project;

  if (typeof fileId !== "string" || fileId.length === 0) {
    return { ok: false, error: "This file or folder could not be found." };
  }

  const target = await db.projectFile.findFirst({
    where: { id: fileId, projectId: project.id },
    select: { id: true, isDirectory: true },
  });
  if (!target) {
    return { ok: false, error: "This file or folder could not be found." };
  }

  const deletedIds = [target.id];
  if (target.isDirectory) {
    const files = await db.projectFile.findMany({
      where: { projectId: project.id },
      select: { id: true, parentId: true, isDirectory: true },
    });
    const childrenByParent = new Map<string, typeof files>();
    for (const file of files) {
      if (!file.parentId) continue;
      const children = childrenByParent.get(file.parentId) ?? [];
      children.push(file);
      childrenByParent.set(file.parentId, children);
    }

    const folders = [target.id];
    while (folders.length > 0) {
      const folderId = folders.pop();
      if (!folderId) continue;

      for (const child of childrenByParent.get(folderId) ?? []) {
        deletedIds.push(child.id);
        if (child.isDirectory) folders.push(child.id);
      }
    }
  }

  await db.projectFile.deleteMany({
    where: { projectId: project.id, id: { in: deletedIds } },
  });

  return { ok: true, value: { deletedIds } };
}
