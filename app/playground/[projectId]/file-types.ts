export type ProjectFileRecord = {
  id: string;
  projectId: string;
  parentId: string | null;
  name: string;
  isDirectory: boolean;
  content: string;
};
