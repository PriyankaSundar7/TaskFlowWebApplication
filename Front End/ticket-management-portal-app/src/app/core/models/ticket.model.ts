export type TicketStatus = 'OPEN' | 'IN_PROGRESS' | 'IN_REVIEW' | 'RESOLVED' | 'CLOSED';
export type TicketPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface ChecklistItem {
  text: string;
  done: boolean;
}

export interface Ticket {
  id: number;
  title: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  projectId: number;
  projectName?: string;
  assigneeId?: number;
  assigneeName?: string | null;
  reporterId?: number;
  reporterName?: string;
  tags?: string[];
  checklist?: ChecklistItem[];
  checklistItems?: ChecklistItem[];
  createdAt?: string;
  updatedAt?: string;
}

export interface TicketRequest {
  title: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  projectId: number;
  assigneeId?: number;
  tags?: string[];
  checklist?: ChecklistItem[];
  checklistItems?: ChecklistItem[];
}

export interface TicketQueryParams {
  page?: number;
  size?: number;
  sort?: string;
  status?: TicketStatus | '';
  priority?: TicketPriority | '';
  search?: string;
  projectId?: number;
}
