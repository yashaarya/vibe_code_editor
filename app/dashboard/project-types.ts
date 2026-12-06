import type { ProjectTemplate } from "@prisma/client";

export type ProjectData = {
  id: string;
  name: string;
  template: ProjectTemplate;
  createdAt: string;
  updatedAt: string;
};
