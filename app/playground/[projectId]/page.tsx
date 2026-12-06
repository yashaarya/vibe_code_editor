import { auth } from "@/auth";
import { db } from "@/lib/db";
import { notFound, redirect } from "next/navigation";
import PlaygroundClient from "./playground-client";

export default async function PlaygroundPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  const session = await auth();

  if (!session?.user) {
    redirect(
      `/auth/sign-in?callbackUrl=${encodeURIComponent(`/playground/${projectId}`)}`,
    );
  }

  const project = await db.project.findFirst({
    where: { id: projectId, ownerId: session.user.id },
    select: {
      id: true,
      name: true,
      template: true,
      files: {
        select: {
          id: true,
          projectId: true,
          parentId: true,
          name: true,
          isDirectory: true,
          content: true,
        },
        orderBy: [{ parentId: "asc" }, { name: "asc" }],
      },
    },
  });

  if (!project) notFound();

  const { files, ...projectDetails } = project;

  return (
    <PlaygroundClient
      key={projectDetails.id}
      project={projectDetails}
      initialFiles={files}
    />
  );
}
