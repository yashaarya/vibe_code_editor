"use server";

import { ProjectTemplate } from "@prisma/client";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import type { ProjectData } from "./project-types";

type ActionResult =
  | { ok: true; project: ProjectData }
  | { ok: false; error: string };

const templates = Object.values(ProjectTemplate);

function parseProjectName(name: unknown): string | null {
  if (typeof name !== "string") return null;
  const normalized = name.trim();
  return normalized.length > 0 && normalized.length <= 80
    ? normalized
    : null;
}

function parseTemplate(template: unknown): ProjectTemplate | null {
  return typeof template === "string" &&
    templates.includes(template as ProjectTemplate)
    ? (template as ProjectTemplate)
    : null;
}

async function getOwnerId() {
  const session = await auth();
  return session?.user?.id ?? null;
}

function serializeProject(project: {
  id: string;
  name: string;
  template: ProjectTemplate;
  createdAt: Date;
  updatedAt: Date;
}): ProjectData {
  return {
    ...project,
    createdAt: project.createdAt.toISOString(),
    updatedAt: project.updatedAt.toISOString(),
  };
}

export async function createProject(
  name: string,
  template: string,
): Promise<ActionResult> {
  const ownerId = await getOwnerId();
  if (!ownerId) return { ok: false, error: "Please sign in to create a project." };

  const normalizedName = parseProjectName(name);
  if (!normalizedName) {
    return {
      ok: false,
      error: "Enter a project name between 1 and 80 characters.",
    };
  }

  const parsedTemplate = parseTemplate(template);
  if (!parsedTemplate) {
    return { ok: false, error: "Choose a supported project template." };
  }

  const project = await db.project.create({
    data: { name: normalizedName, template: parsedTemplate, ownerId },
    select: {
      id: true,
      name: true,
      template: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  return { ok: true, project: serializeProject(project) };
}

export async function renameProject(
  id: string,
  name: string,
): Promise<ActionResult> {
  const ownerId = await getOwnerId();
  if (!ownerId) return { ok: false, error: "Please sign in to edit projects." };

  const normalizedName = parseProjectName(name);
  if (!normalizedName) {
    return {
      ok: false,
      error: "Enter a project name between 1 and 80 characters.",
    };
  }
  if (typeof id !== "string" || !id) {
    return { ok: false, error: "This project could not be found." };
  }

  const result = await db.project.updateMany({
    where: { id, ownerId },
    data: { name: normalizedName },
  });
  if (result.count === 0) {
    return { ok: false, error: "This project could not be found." };
  }

  const project = await db.project.findFirst({
    where: { id, ownerId },
    select: {
      id: true,
      name: true,
      template: true,
      createdAt: true,
      updatedAt: true,
    },
  });
  if (!project) {
    return { ok: false, error: "This project could not be found." };
  }

  return { ok: true, project: serializeProject(project) };
}

export async function deleteProject(id: string): Promise<
  | { ok: true }
  | { ok: false; error: string }
> {
  const ownerId = await getOwnerId();
  if (!ownerId) return { ok: false, error: "Please sign in to delete projects." };
  if (typeof id !== "string" || !id) {
    return { ok: false, error: "This project could not be found." };
  }

  const result = await db.project.deleteMany({ where: { id, ownerId } });
  if (result.count === 0) {
    return { ok: false, error: "This project could not be found." };
  }

  return { ok: true };
}
