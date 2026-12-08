export type ProjectStatus = 'ACTIVE' | 'ARCHIVED' | 'COMPLETED';

export interface Project {
  id: number;
  name: string;
  description: string;
  status: ProjectStatus;
  ownerId?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProjectRequest {
  name: string;
  description: string;
  status: ProjectStatus;
}
