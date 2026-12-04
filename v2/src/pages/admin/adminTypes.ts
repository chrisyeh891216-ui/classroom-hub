import type { ClassInfo, Student } from '../../types';

export interface AdminProps {
  classId: string;
  info: ClassInfo;
  students: Student[];
  show: (msg: string) => void;
  run: (fn: () => Promise<unknown>, ok?: string) => Promise<void>;
}
