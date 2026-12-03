import React from 'react';
import {
  Student,
  Reward,
  DrawHistoryItem,
  SubjectItem,
  SubjectWeeklyEvaluation,
  StudentGroup,
  ClassDoc,
} from '../types';
import { CreateClassModal } from './CreateClassModal';
import { ClassSettingsModal } from './ClassSettingsModal';
import { AddStudentModal } from './AddStudentModal';
import { EditStudentModal } from './EditStudentModal';
import { ClassBonusModal } from './ClassBonusModal';
import { ClassGroupsModal } from './ClassGroupsModal';
import { WeeklySettlementModal } from './WeeklySettlementModal';
import { RewardPoolModal } from './RewardPoolModal';
import { DrawHistoryModal } from './DrawHistoryModal';
import { ParentShareModal } from './ParentShareModal';
import { ClearDataModal } from './ClearDataModal';
import { PersonalDrawConfirmModal, ClassDrawConfirmModal } from './DrawConfirmModals';
import { DrawCelebrationModal } from './DrawCelebrationModal';

interface TeacherModalsProps {
  activeClassId?: string;
  currentClass: ClassDoc | null;
  teacherClasses: ClassDoc[];
  currentTeacherEmail?: string | null;
  students: Student[];
  groups?: StudentGroup[];
  subjects: SubjectItem[];
  weeklyEvaluations: Record<string, SubjectWeeklyEvaluation>;
  rewards: Reward[];
  drawHistory: DrawHistoryItem[];

  // Modal visibility states
  isCreateClassOpen: boolean;
  setIsCreateClassOpen: (open: boolean) => void;
  isSettingsOpen: boolean;
  setIsSettingsOpen: (open: boolean) => void;
  isAddStudentOpen: boolean;
  setIsAddStudentOpen: (open: boolean) => void;
  editingStudent: Student | null;
  setEditingStudent: (student: Student | null) => void;
  editingStudentTab?: 'front' | 'back';
  isGroupModalOpen?: boolean;
  setIsGroupModalOpen?: (open: boolean) => void;
  focusGroupId?: string;
  isClassBonusOpen: boolean;
  setIsClassBonusOpen: (open: boolean) => void;
  isWeeklySettlementOpen: boolean;
  setIsWeeklySettlementOpen: (open: boolean) => void;
  isRewardPoolOpen: boolean;
  setIsRewardPoolOpen: (open: boolean) => void;
  isDrawHistoryOpen: boolean;
  setIsDrawHistoryOpen: (open: boolean) => void;
  isParentShareOpen: boolean;
  setIsParentShareOpen: (open: boolean) => void;
  isClearDataOpen: boolean;
  setIsClearDataOpen: (open: boolean) => void;

  // Draw states
  personalDrawTarget: Student | null;
  setPersonalDrawTarget: (student: Student | null) => void;
  isClassDrawConfirmOpen: boolean;
  setIsClassDrawConfirmOpen: (open: boolean) => void;
  isDrawing: boolean;
  drawError: string;
  setDrawError: (err: string) => void;
  celebrationResult: {
    reward: Reward;
    rarity: any;
    targetType: 'personal' | 'class';
    studentName?: string;
  } | null;
  setCelebrationResult: (result: any) => void;

  // Actions
  handleCreateClassSubmit: (
    teacherName: string,
    academicYear: string,
    classNumber: string,
    customClassName?: string
  ) => Promise<void>;
  handleLogout: () => Promise<void>;
  navigateTo: (mode: any, code?: string) => void;
  handleStartPersonalDraw: () => Promise<void>;
  handleStartClassDraw: () => Promise<void>;

  // Service helper callbacks
  onUpdateClass: (updates: Partial<ClassDoc>) => Promise<void>;
  onAddStudent: (seat: number, name: string) => Promise<void>;
  onUpdateStudent: (studentId: string, updates: Partial<Student>) => Promise<void>;
  onDeleteStudent: (studentId: string) => Promise<void>;
  onApplyBonus: (amount: number, reason: string) => Promise<void>;
  onAddSubject: (name: string) => Promise<void>;
  onDeleteSubject: (id: string) => Promise<void>;
  onSubmitSubjectEval: (
    subjectId: string,
    subjectName: string,
    yearWeek: string,
    politeness: boolean,
    enthusiasm: boolean,
    attitude: boolean
  ) => Promise<void>;
  onPayoutSalary: () => Promise<void>;
  onAddReward: (data: any) => Promise<void>;
  onUpdateReward: (rewardId: string, data: any) => Promise<void>;
  onDeleteReward: (rewardId: string) => Promise<void>;
  onResetDefaultRewards?: () => Promise<number | void>;
  onClearTodayTasks: () => Promise<{ affectedStudents: number }>;
  onResetCurrentPoints: () => Promise<{ affectedStudents: number }>;
  onResetAllPoints: () => Promise<{ affectedStudents: number }>;
  onClearDrawHistory: () => Promise<{ count: number }>;
  onClearAllStudents: () => Promise<{ count: number }>;

  // Groups handlers
  onAddGroup?: (name: string, color?: string) => Promise<void>;
  onUpdateGroup?: (groupId: string, updates: Partial<StudentGroup>) => Promise<void>;
  onDeleteGroup?: (groupId: string) => Promise<void>;
  onAssignStudentGroup?: (studentId: string, groupId: string, groupName: string) => Promise<void>;
  onBatchAssignStudentsGroup?: (
    assignments: { studentId: string; groupId: string; groupName: string }[]
  ) => Promise<void>;
  onQuickCreateDefaultGroups?: (count?: number) => Promise<void>;
  onClearAllGroupAssignments?: () => Promise<void>;
  onSyncAllHistory?: () => Promise<{ totalSynced: number; studentsAffected: number; classRewardsSynced: number }>;
}

export const TeacherModals: React.FC<TeacherModalsProps> = ({
  activeClassId,
  currentClass,
  teacherClasses,
  currentTeacherEmail,
  students,
  groups = [],
  subjects,
  weeklyEvaluations,
  rewards,
  drawHistory,
  isCreateClassOpen,
  setIsCreateClassOpen,
  isSettingsOpen,
  setIsSettingsOpen,
  isAddStudentOpen,
  setIsAddStudentOpen,
  editingStudent,
  setEditingStudent,
  editingStudentTab = 'front',
  isGroupModalOpen = false,
  setIsGroupModalOpen,
  focusGroupId,
  isClassBonusOpen,
  setIsClassBonusOpen,
  isWeeklySettlementOpen,
  setIsWeeklySettlementOpen,
  isRewardPoolOpen,
  setIsRewardPoolOpen,
  isDrawHistoryOpen,
  setIsDrawHistoryOpen,
  isParentShareOpen,
  setIsParentShareOpen,
  isClearDataOpen,
  setIsClearDataOpen,
  personalDrawTarget,
  setPersonalDrawTarget,
  isClassDrawConfirmOpen,
  setIsClassDrawConfirmOpen,
  isDrawing,
  drawError,
  setDrawError,
  celebrationResult,
  setCelebrationResult,
  handleCreateClassSubmit,
  handleLogout,
  navigateTo,
  handleStartPersonalDraw,
  handleStartClassDraw,
  onUpdateClass,
  onAddStudent,
  onUpdateStudent,
  onDeleteStudent,
  onApplyBonus,
  onAddSubject,
  onDeleteSubject,
  onSubmitSubjectEval,
  onPayoutSalary,
  onAddReward,
  onUpdateReward,
  onDeleteReward,
  onResetDefaultRewards,
  onClearTodayTasks,
  onResetCurrentPoints,
  onResetAllPoints,
  onClearDrawHistory,
  onClearAllStudents,
  onAddGroup,
  onUpdateGroup,
  onDeleteGroup,
  onAssignStudentGroup,
  onBatchAssignStudentsGroup,
  onQuickCreateDefaultGroups,
  onClearAllGroupAssignments,
  onSyncAllHistory,
}) => {
  const nextSeatNumber =
    students.length > 0 ? Math.max(...students.map((s) => s.seatNumber)) + 1 : 1;

  return (
    <>
      <CreateClassModal
        isOpen={isCreateClassOpen}
        teacherEmail={currentTeacherEmail || ''}
        defaultTeacherName={currentClass?.teacherName || ''}
        onCreateClass={handleCreateClassSubmit}
        onClose={() => setIsCreateClassOpen(false)}
        onLogout={handleLogout}
        canCancel={teacherClasses.length > 0}
      />

      <ClassSettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        classDoc={currentClass}
        onUpdateClass={onUpdateClass}
      />

      <AddStudentModal
        isOpen={isAddStudentOpen}
        onClose={() => setIsAddStudentOpen(false)}
        suggestedSeatNumber={nextSeatNumber}
        onAdd={onAddStudent}
      />

      {editingStudent && (
        <EditStudentModal
          isOpen={true}
          onClose={() => setEditingStudent(null)}
          student={editingStudent}
          groups={groups}
          rewards={rewards}
          classId={activeClassId}
          initialTab={editingStudentTab || 'front'}
          onUpdate={onUpdateStudent}
          onDelete={onDeleteStudent}
        />
      )}

      {setIsGroupModalOpen && onAddGroup && onUpdateGroup && onDeleteGroup && onAssignStudentGroup && onBatchAssignStudentsGroup && onQuickCreateDefaultGroups && onClearAllGroupAssignments && (
        <ClassGroupsModal
          isOpen={isGroupModalOpen}
          onClose={() => setIsGroupModalOpen(false)}
          groups={groups}
          students={students}
          initialGroupId={focusGroupId}
          onAddGroup={onAddGroup}
          onUpdateGroup={onUpdateGroup}
          onDeleteGroup={onDeleteGroup}
          onAssignStudent={onAssignStudentGroup}
          onBatchAssignStudents={onBatchAssignStudentsGroup}
          onQuickCreateDefaultGroups={onQuickCreateDefaultGroups}
          onClearAllAssignments={onClearAllGroupAssignments}
        />
      )}

      <ClassBonusModal
        isOpen={isClassBonusOpen}
        onClose={() => setIsClassBonusOpen(false)}
        onApplyBonus={onApplyBonus}
      />

      <WeeklySettlementModal
        isOpen={isWeeklySettlementOpen}
        onClose={() => setIsWeeklySettlementOpen(false)}
        classId={activeClassId}
        students={students}
        subjects={subjects}
        weeklyEvaluations={weeklyEvaluations}
        onAddSubject={onAddSubject}
        onDeleteSubject={onDeleteSubject}
        onSubmitSubjectEval={onSubmitSubjectEval}
        onPayoutSalary={onPayoutSalary}
      />

      <RewardPoolModal
        isOpen={isRewardPoolOpen}
        onClose={() => setIsRewardPoolOpen(false)}
        rewards={rewards}
        onAddReward={onAddReward}
        onUpdateReward={onUpdateReward}
        onDeleteReward={onDeleteReward}
        onResetDefaultRewards={onResetDefaultRewards}
      />

      <DrawHistoryModal
        isOpen={isDrawHistoryOpen}
        onClose={() => setIsDrawHistoryOpen(false)}
        history={drawHistory}
        classId={activeClassId}
        onSyncAllHistory={onSyncAllHistory}
      />

      <ParentShareModal
        isOpen={isParentShareOpen}
        onClose={() => setIsParentShareOpen(false)}
        onPreviewParentView={() => navigateTo('parent')}
        classDoc={currentClass}
      />

      <ClearDataModal
        isOpen={isClearDataOpen}
        onClose={() => setIsClearDataOpen(false)}
        classDoc={currentClass}
        studentsCount={students.length}
        onClearTodayTasks={onClearTodayTasks}
        onResetCurrentPoints={onResetCurrentPoints}
        onResetAllPoints={onResetAllPoints}
        onClearDrawHistory={onClearDrawHistory}
        onClearAllStudents={onClearAllStudents}
      />

      {personalDrawTarget && (
        <PersonalDrawConfirmModal
          isOpen={true}
          onClose={() => {
            setPersonalDrawTarget(null);
            setDrawError('');
          }}
          student={personalDrawTarget}
          onConfirm={handleStartPersonalDraw}
          isDrawing={isDrawing}
          drawError={drawError}
        />
      )}

      <ClassDrawConfirmModal
        isOpen={isClassDrawConfirmOpen}
        onClose={() => {
          setIsClassDrawConfirmOpen(false);
          setDrawError('');
        }}
        students={students}
        onConfirm={handleStartClassDraw}
        isDrawing={isDrawing}
        drawError={drawError}
      />

      {celebrationResult && (
        <DrawCelebrationModal
          isOpen={true}
          onClose={() => setCelebrationResult(null)}
          reward={celebrationResult.reward}
          rarity={celebrationResult.rarity}
          targetType={celebrationResult.targetType}
          studentName={celebrationResult.studentName}
        />
      )}
    </>
  );
};
