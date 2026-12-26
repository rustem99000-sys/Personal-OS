import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { dataErrorMessage } from '../../lib/errors';
import * as repo from './educationRepository';
import * as examRepo from './examRepository';
import type { EducationGoals, ExamInput, ExamItem, ExamResult, SessionInput, StudySession, Subject, SubjectInput, Topic, TopicInput } from './types';

export function useEducation() {
  const { user } = useAuth();
  const userId = user?.id;
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [exams, setExams] = useState<ExamResult[]>([]);
  const [examItems, setExamItems] = useState<ExamItem[]>([]);
  const [goals, setGoals] = useState<EducationGoals>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [s, t, ss, ex, items, g] = await Promise.all([
        repo.listSubjects(),
        repo.listTopics(),
        repo.listSessions(),
        examRepo.listExams(),
        examRepo.listExamItems(),
        examRepo.getGoals(userId),
      ]);
      setSubjects(s);
      setTopics(t);
      setSessions(ss);
      setExams(ex);
      setExamItems(items);
      setGoals(g);
    } catch (e) {
      setError(dataErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void load();
  }, [load]);

  function requireUser(): string {
    if (!userId) throw new Error('Oturum yok.');
    return userId;
  }

  // Konunun "son çalışma" tarihi veritabanında tetikleyiciyle güncellenir; oturum değişince konuları yeniden okuruz.
  const refreshTopics = useCallback(async () => {
    try {
      setTopics(await repo.listTopics());
    } catch {
      /* konular bir sonraki yüklemede güncellenir */
    }
  }, []);

  const addSubjects = useCallback(
    async (inputs: SubjectInput[]) => {
      const created = await repo.createSubjects(requireUser(), inputs);
      setSubjects((prev) => [...prev, ...created]);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [userId],
  );

  const editSubject = useCallback(async (id: string, input: SubjectInput) => {
    const updated = await repo.updateSubject(id, input);
    setSubjects((prev) => prev.map((s) => (s.id === id ? updated : s)));
  }, []);

  const removeSubject = useCallback(async (id: string) => {
    await repo.deleteSubject(id);
    setSubjects((prev) => prev.filter((s) => s.id !== id));
    setTopics((prev) => prev.filter((t) => t.subject_id !== id));
    setSessions((prev) => prev.filter((s) => s.subject_id !== id));
    setExamItems((prev) => prev.filter((i) => i.subject_id !== id));
  }, []);

  const addTopic = useCallback(
    async (input: TopicInput) => {
      const created = await repo.createTopic(requireUser(), input);
      setTopics((prev) => [...prev, created]);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [userId],
  );

  const editTopic = useCallback(async (id: string, input: Partial<TopicInput>) => {
    const updated = await repo.updateTopic(id, input);
    setTopics((prev) => prev.map((t) => (t.id === id ? updated : t)));
  }, []);

  const removeTopic = useCallback(async (id: string) => {
    await repo.deleteTopic(id);
    setTopics((prev) => prev.filter((t) => t.id !== id));
    setSessions((prev) => prev.map((s) => (s.topic_id === id ? { ...s, topic_id: null } : s)));
  }, []);

  const addSession = useCallback(
    async (input: SessionInput) => {
      const created = await repo.createSession(requireUser(), input);
      setSessions((prev) => [created, ...prev].sort((a, b) => b.started_at.localeCompare(a.started_at)));
      await refreshTopics();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [userId, refreshTopics],
  );

  const editSession = useCallback(
    async (id: string, input: SessionInput) => {
      const updated = await repo.updateSession(id, input);
      setSessions((prev) => prev.map((s) => (s.id === id ? updated : s)).sort((a, b) => b.started_at.localeCompare(a.started_at)));
      await refreshTopics();
    },
    [refreshTopics],
  );

  const removeSession = useCallback(
    async (id: string) => {
      await repo.deleteSession(id);
      setSessions((prev) => prev.filter((s) => s.id !== id));
      await refreshTopics();
    },
    [refreshTopics],
  );

  const saveExam = useCallback(async (input: ExamInput) => {
    await examRepo.saveExam(input);
    const [ex, items] = await Promise.all([examRepo.listExams(), examRepo.listExamItems()]);
    setExams(ex);
    setExamItems(items);
  }, []);

  const removeExam = useCallback(async (id: string) => {
    await examRepo.deleteExam(id);
    setExams((prev) => prev.filter((e) => e.id !== id));
    setExamItems((prev) => prev.filter((i) => i.exam_id !== id));
  }, []);

  const updateGoals = useCallback(
    async (next: EducationGoals) => {
      await examRepo.saveGoals(requireUser(), next);
      setGoals(next);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [userId],
  );

  return {
    subjects, topics, sessions, exams, examItems, goals, loading, error, reload: load,
    addSubjects, editSubject, removeSubject, addTopic, editTopic, removeTopic, addSession, editSession, removeSession,
    saveExam, removeExam, updateGoals,
  };
}
export type EducationApi = ReturnType<typeof useEducation>;
