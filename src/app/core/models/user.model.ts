import { Role } from './role.model';
export interface User {
  id: number;
  userName: string;
  role: Role;
}
