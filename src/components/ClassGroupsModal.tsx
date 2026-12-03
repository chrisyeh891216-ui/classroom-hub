import React, { useState } from 'react';
import {
  X,
  Users,
  Plus,
  Trash2,
  Edit2,
  Sparkles,
  Check,
  RotateCcw,
  Palette,
  Layers,
  ArrowRightLeft,
  UserCheck,
  Search,
} from 'lucide-react';
import { Student, StudentGroup } from '../types';

interface ClassGroupsModalProps {
  isOpen: boolean;
  onClose: () => void;
  groups: StudentGroup[];
  students: Student[];
  initialGroupId?: string;
  onAddGroup: (name: string, color?: string) => Promise<void>;
  onUpdateGroup: (groupId: string, updates: Partial<StudentGroup>) => Promise<void>;
  onDeleteGroup: (groupId: string) => Promise<void>;
  onAssignStudent: (studentId: string, groupId: string, groupName: string) => Promise<void>;
  onBatchAssignStudents: (
    assignments: { studentId: string; groupId: string; groupName: string }[]
  ) => Promise<void>;
  onQuickCreateDefaultGroups: (count?: number) => Promise<void>;
  onClearAllAssignments: () => Promise<void>;
}

const AVAILABLE_COLORS = [
  { key: 'indigo', label: '靛藍', bg: 'bg-indigo-500' },
  { key: 'emerald', label: '翡翠綠', bg: 'bg-emerald-500' },
  { key: 'amber', label: '琥珀黃', bg: 'bg-amber-500' },
  { key: 'rose', label: '玫瑰紅', bg: 'bg-rose-500' },
  { key: 'purple', label: '紫羅蘭', bg: 'bg-[#8a7a66]' },
  { key: 'cyan', label: '青空藍', bg: 'bg-cyan-500' },
  { key: 'teal', label: '松石綠', bg: 'bg-teal-500' },
  { key: 'blue', label: '天藍', bg: 'bg-blue-500' },
];

export const ClassGroupsModal: React.FC<ClassGroupsModalProps> = ({
  isOpen,
  onClose,
  groups,
  students,
  initialGroupId,
  onAddGroup,
  onUpdateGroup,
  onDeleteGroup,
  onAssignStudent,
  onBatchAssignStudents,
  onQuickCreateDefaultGroups,
  onClearAllAssignments,
}) => {
  const [activeTab, setActiveTab] = useState<'members' | 'groups'>('members');
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupColor, setNewGroupColor] = useState('indigo');
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [editingColor, setEditingColor] = useState('indigo');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [filterGroupId, setFilterGroupId] = useState<string>('all');
  const [isProcessing, setIsProcessing] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  if (!isOpen) return null;

  const safeGroups = groups || [];
  const safeStudents = [...(students || [])].sort((a, b) => a.seatNumber - b.seatNumber);

  const showToast = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(''), 3000);
  };

  // Handle Add Group
  const handleAddGroupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroupName.trim()) return;
    try {
      setIsProcessing(true);
      await onAddGroup(newGroupName.trim(), newGroupColor);
      setNewGroupName('');
      showToast('已成功建立小組！');
    } catch (err: any) {
      alert(err?.message || '建立失敗');
    } finally {
      setIsProcessing(false);
    }
  };

  // Handle Save Edit Group
  const handleSaveEditGroup = async (groupId: string) => {
    if (!editingName.trim()) return;
    try {
      setIsProcessing(true);
      await onUpdateGroup(groupId, {
        name: editingName.trim(),
        color: editingColor,
      });
      setEditingGroupId(null);
      showToast('已更新小組設定！');
    } catch (err: any) {
      alert(err?.message || '更新失敗');
    } finally {
      setIsProcessing(false);
    }
  };

  // Handle Delete Group
  const handleDeleteGroup = async (groupId: string, name: string) => {
    if (!window.confirm(`確定要刪除「${name}」嗎？\n原屬於本組的學生將變為「未分組」，所有個人積分與資料不受任何影響。`)) {
      return;
    }
    try {
      setIsProcessing(true);
      await onDeleteGroup(groupId);
      showToast(`已刪除「${name}」！`);
    } catch (err: any) {
      alert(err?.message || '刪除失敗');
    } finally {
      setIsProcessing(false);
    }
  };

  // Handle Single Student Assignment
  const handleStudentGroupChange = async (studentId: string, newGroupId: string) => {
    try {
      const targetGroup = safeGroups.find((g) => g.id === newGroupId);
      const groupName = targetGroup ? targetGroup.name : '';
      await onAssignStudent(studentId, newGroupId, groupName);
    } catch (err: any) {
      alert(err?.message || '指派組別失敗');
    }
  };

  // Handle Auto Distribute (依座號平均分配)
  const handleAutoDistribute = async (pattern: 'sequential' | 'snake' = 'sequential') => {
    if (safeGroups.length === 0) {
      alert('請先建立至少 1 個小組！');
      setActiveTab('groups');
      return;
    }
    if (safeStudents.length === 0) {
      alert('班級內目前沒有學生資料！');
      return;
    }
    if (!window.confirm(`確定要將全班 ${safeStudents.length} 位學生依座號平均分配至 ${safeGroups.length} 個小組中嗎？`)) {
      return;
    }

    try {
      setIsProcessing(true);
      const assignments: { studentId: string; groupId: string; groupName: string }[] = [];
      const numGroups = safeGroups.length;

      safeStudents.forEach((student, index) => {
        let groupIndex = 0;
        if (pattern === 'sequential') {
          groupIndex = index % numGroups;
        } else {
          // Snake pattern: 0,1,2,3, 3,2,1,0...
          const cycle = numGroups * 2;
          const pos = index % cycle;
          groupIndex = pos < numGroups ? pos : cycle - 1 - pos;
        }
        const assignedGroup = safeGroups[groupIndex];
        assignments.push({
          studentId: student.id,
          groupId: assignedGroup.id,
          groupName: assignedGroup.name,
        });
      });

      await onBatchAssignStudents(assignments);
      showToast(`已自動將 ${safeStudents.length} 位學生平均分配至各組！`);
    } catch (err: any) {
      alert(err?.message || '自動分配失敗');
    } finally {
      setIsProcessing(false);
    }
  };

  // Handle Clear All Assignments
  const handleClearAllAssignments = async () => {
    if (!window.confirm('確定要清除全班所有學生的分組設定嗎？\n學生將全部回到「未分組」狀態，所有積分與打勾紀錄完全不受影響。')) {
      return;
    }
    try {
      setIsProcessing(true);
      await onClearAllAssignments();
      showToast('已清除全班分組設定！');
    } catch (err: any) {
      alert(err?.message || '清除失敗');
    } finally {
      setIsProcessing(false);
    }
  };

  // Filter students
  const filteredStudents = safeStudents.filter((student) => {
    // Filter by group
    if (filterGroupId === 'unassigned') {
      if (student.groupId && safeGroups.some((g) => g.id === student.groupId)) return false;
    } else if (filterGroupId !== 'all') {
      if (student.groupId !== filterGroupId) return false;
    }

    // Filter by search keyword
    if (searchKeyword.trim()) {
      const kw = searchKeyword.trim().toLowerCase();
      const matchName = student.name.toLowerCase().includes(kw);
      const matchSeat = student.seatNumber.toString().includes(kw);
      const matchRole = (student.role || '').toLowerCase().includes(kw);
      if (!matchName && !matchSeat && !matchRole) return false;
    }

    return true;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-stone-50/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-slate-850 rounded-2xl max-w-3xl w-full flex flex-col max-h-[90vh] shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden animate-in fade-in zoom-in-95">
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-100 dark:border-slate-700/80 bg-slate-50/50 dark:bg-slate-800/40">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-600 text-stone-800 shadow-xs">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                班級小組與成員管理
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                自由調整學生所屬組別，支援一鍵平均分配與快速加分
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-stone-500 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-stone-300 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Success Toast */}
        {successMsg && (
          <div className="bg-emerald-500 text-stone-800 text-xs font-bold px-4 py-2 flex items-center justify-center gap-1.5 transition-all">
            <Check className="w-4 h-4" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Tab Selector */}
        <div className="flex border-b border-slate-200 dark:border-slate-700 bg-slate-100/60 dark:bg-slate-900/40 px-4 pt-2 gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('members')}
            className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-t-xl transition-colors cursor-pointer ${
              activeTab === 'members'
                ? 'bg-white dark:bg-slate-850 text-indigo-600 dark:text-indigo-400 border-t-2 border-indigo-600 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <UserCheck className="w-4 h-4" />
            <span>學生名冊分組 ({safeStudents.length}人)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('groups')}
            className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-t-xl transition-colors cursor-pointer ${
              activeTab === 'groups'
                ? 'bg-white dark:bg-slate-850 text-indigo-600 dark:text-indigo-400 border-t-2 border-indigo-600 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>小組清單與設定 ({safeGroups.length}組)</span>
          </button>
        </div>

        {/* Tab Content */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-4">
          {activeTab === 'members' ? (
            /* TAB 1: Student Group Assignment */
            <div className="space-y-4">
              {/* Quick Actions Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/50">
                <div className="flex items-center gap-1.5 text-xs text-indigo-900 dark:text-indigo-200 font-semibold">
                  <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  <span>批次自動分組工具：</span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleAutoDistribute('sequential')}
                    disabled={isProcessing || safeGroups.length === 0}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-stone-800 text-xs font-bold shadow-xs cursor-pointer disabled:opacity-50"
                  >
                    <ArrowRightLeft className="w-3.5 h-3.5" />
                    <span>依座號平均分配至各組</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleClearAllAssignments}
                    disabled={isProcessing}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-stone-300 text-slate-700 dark:text-slate-300 text-xs font-semibold border border-slate-200 dark:border-slate-700 cursor-pointer disabled:opacity-50"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>清除全部分組</span>
                  </button>
                </div>
              </div>

              {/* Filter & Search Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-500" />
                  <input
                    type="text"
                    placeholder="搜尋座號或學生姓名..."
                    value={searchKeyword}
                    onChange={(e) => setSearchKeyword(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500 dark:text-white"
                  />
                </div>

                {/* Group Filter Dropdown */}
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                    檢視組別：
                  </span>
                  <select
                    value={filterGroupId}
                    onChange={(e) => setFilterGroupId(e.target.value)}
                    className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500 dark:text-white font-medium cursor-pointer"
                  >
                    <option value="all">全部學生 ({safeStudents.length})</option>
                    <option value="unassigned">未分組學生</option>
                    {safeGroups.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Students Assignment Table / Grid */}
              {safeGroups.length === 0 ? (
                <div className="p-8 text-center rounded-xl border border-dashed border-slate-200 dark:border-slate-700 space-y-3">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    目前尚未建立任何小組。請先切換至「小組清單與設定」建立分組！
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('groups')}
                    className="px-4 py-2 rounded-xl bg-indigo-600 text-stone-800 text-xs font-bold cursor-pointer"
                  >
                    前往建立小組
                  </button>
                </div>
              ) : filteredStudents.length === 0 ? (
                <div className="p-8 text-center rounded-xl border border-dashed border-slate-200 dark:border-slate-700 text-xs text-stone-500">
                  沒有符合搜尋條件的學生
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {filteredStudents.map((student) => {
                    const assignedGroup = safeGroups.find((g) => g.id === student.groupId);
                    return (
                      <div
                        key={student.id}
                        className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors gap-2"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-mono font-bold text-xs flex items-center justify-center shrink-0">
                            {student.seatNumber}
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                              {student.name}
                            </p>
                            {student.role ? (
                              <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-medium">
                                {student.role}
                              </span>
                            ) : (
                              <span className="text-[10px] text-stone-500">
                                積分: {student.currentPoints || 0}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Group Selection Dropdown */}
                        <div className="shrink-0">
                          <select
                            value={student.groupId || ''}
                            onChange={(e) =>
                              handleStudentGroupChange(student.id, e.target.value)
                            }
                            className={`text-xs font-bold px-2.5 py-1.5 rounded-lg border focus:outline-hidden focus:ring-2 focus:ring-indigo-500 cursor-pointer ${
                              assignedGroup
                                ? 'bg-indigo-50 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800'
                                : 'bg-slate-50 dark:bg-slate-900 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            <option value="">(未分組)</option>
                            {safeGroups.map((g) => (
                              <option key={g.id} value={g.id}>
                                {g.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            /* TAB 2: Group Creation & Management */
            <div className="space-y-5">
              {/* Create New Group Card */}
              <form
                onSubmit={handleAddGroupSubmit}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40 space-y-3"
              >
                <div className="flex items-center gap-2 font-bold text-xs text-slate-900 dark:text-white">
                  <Plus className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  <span>新增小組</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                  <div className="sm:col-span-6">
                    <input
                      type="text"
                      placeholder="例如：第一組、雄鷹隊..."
                      value={newGroupName}
                      onChange={(e) => setNewGroupName(e.target.value)}
                      required
                      className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500 dark:text-white"
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <select
                      value={newGroupColor}
                      onChange={(e) => setNewGroupColor(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500 dark:text-white"
                    >
                      {AVAILABLE_COLORS.map((c) => (
                        <option key={c.key} value={c.key}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-3">
                    <button
                      type="submit"
                      disabled={isProcessing || !newGroupName.trim()}
                      className="w-full py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-stone-800 text-xs font-bold flex items-center justify-center gap-1 shadow-xs cursor-pointer disabled:opacity-50"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>新增小組</span>
                    </button>
                  </div>
                </div>

                {/* Quick Presets */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    一鍵建立預設組數：
                  </span>
                  {[4, 5, 6, 8].map((count) => (
                    <button
                      key={count}
                      type="button"
                      onClick={async () => {
                        if (
                          safeGroups.length > 0 &&
                          !window.confirm(
                            `目前已有 ${safeGroups.length} 個小組，確定要一鍵額外新增 1~${count} 組嗎？`
                          )
                        ) {
                          return;
                        }
                        try {
                          setIsProcessing(true);
                          await onQuickCreateDefaultGroups(count);
                          showToast(`已建立 1~${count} 組！`);
                        } catch (e: any) {
                          alert(e?.message || '建立失敗');
                        } finally {
                          setIsProcessing(false);
                        }
                      }}
                      className="text-[11px] font-bold px-2 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-slate-700 dark:text-slate-300 hover:text-indigo-600 transition-colors cursor-pointer"
                    >
                      {count} 個組別
                    </button>
                  ))}
                </div>
              </form>

              {/* Group List & Editor */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
                  <span>目前小組清單 ({safeGroups.length})</span>
                  <span className="text-[11px] text-stone-500 font-normal">
                    修改組名或顏色會即時同步至學生小組
                  </span>
                </div>

                {safeGroups.length === 0 ? (
                  <div className="p-6 text-center text-xs text-stone-500 rounded-xl border border-dashed border-slate-200 dark:border-slate-700">
                    尚未建立任何小組
                  </div>
                ) : (
                  <div className="space-y-2">
                    {safeGroups.map((group) => {
                      const isEditing = editingGroupId === group.id;
                      const membersCount = safeStudents.filter((s) => s.groupId === group.id).length;
                      const colorObj = AVAILABLE_COLORS.find((c) => c.key === group.color) || AVAILABLE_COLORS[0];

                      return (
                        <div
                          key={group.id}
                          className="flex flex-col sm:flex-row sm:items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 gap-3"
                        >
                          {isEditing ? (
                            <div className="flex-1 flex flex-wrap items-center gap-2">
                              <input
                                type="text"
                                value={editingName}
                                onChange={(e) => setEditingName(e.target.value)}
                                className="px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-indigo-500 dark:text-white font-bold"
                              />
                              <select
                                value={editingColor}
                                onChange={(e) => setEditingColor(e.target.value)}
                                className="px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg dark:text-white"
                              >
                                {AVAILABLE_COLORS.map((c) => (
                                  <option key={c.key} value={c.key}>
                                    {c.label}
                                  </option>
                                ))}
                              </select>
                              <button
                                type="button"
                                onClick={() => handleSaveEditGroup(group.id)}
                                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-stone-800 text-xs font-bold rounded-lg cursor-pointer"
                              >
                                儲存
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingGroupId(null)}
                                className="px-2.5 py-1.5 text-xs text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 cursor-pointer"
                              >
                                取消
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-3">
                              <span className={`w-3.5 h-3.5 rounded-full ${colorObj.bg} shrink-0`} />
                              <div>
                                <h4 className="text-xs font-black text-slate-900 dark:text-white">
                                  {group.name}
                                </h4>
                                <p className="text-[11px] text-stone-500 mt-0.5">
                                  目前組員：<strong>{membersCount}</strong> 位學生
                                </p>
                              </div>
                            </div>
                          )}

                          {!isEditing && (
                            <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingGroupId(group.id);
                                  setEditingName(group.name);
                                  setEditingColor(group.color || 'indigo');
                                }}
                                className="p-1.5 text-slate-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400 rounded-lg hover:bg-slate-100 dark:hover:bg-stone-300 cursor-pointer"
                                title="修改小組名稱與顏色"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteGroup(group.id, group.name)}
                                className="p-1.5 text-stone-500 hover:text-rose-600 dark:hover:text-rose-400 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                                title="刪除小組"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-700/80 bg-slate-50/50 dark:bg-slate-800/40 flex items-center justify-between">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            ⭐ 小組加分將直接發放至學生個人的「目前班級積分」與「累積總積分」
          </p>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-stone-800 text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
          >
            完成並返回
          </button>
        </div>
      </div>
    </div>
  );
};
