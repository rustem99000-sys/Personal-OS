import { useState } from 'react';
import { dataErrorMessage } from '../../lib/errors';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { EmptyState } from '../../ui/EmptyState';
import { useToast } from '../../ui/Toast';
import { CategoryForm } from './FinanceForms';
import { DEFAULT_CATEGORIES, KIND_LABELS } from './types';
import type { CategoryInput, FinCategory, TxKind } from './types';
import type { FinanceApi } from './useFinance';

export function CategoriesTab({ fin }: { fin: FinanceApi }) {
  const toast = useToast();
  const { categories, transactions, budgets } = fin;
  const [form, setForm] = useState<FinCategory | 'new' | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function guarded(id: string, action: () => Promise<void>, fail: string) {
    setBusyId(id);
    try {
      await action();
    } catch (err) {
      toast.push('error', `${fail} ${dataErrorMessage(err)}`);
    } finally {
      setBusyId(null);
    }
  }

  async function save(input: CategoryInput) {
    if (form === 'new') {
      await fin.addCategories([input]);
      toast.push('success', 'Kategori eklendi.');
    } else if (form) {
      await fin.editCategory(form.id, input);
      toast.push('success', 'Kategori güncellendi.');
    }
    setForm(null);
  }

  function remove(c: FinCategory) {
    const txCount = transactions.filter((t) => t.category_id === c.id).length;
    const budgetCount = budgets.filter((b) => b.category_id === c.id).length;
    const msg = `"${c.name}" kategorisi silinecek. ${txCount} işlem kategorisiz kalacak, ${budgetCount} bütçe silinecek. Devam edilsin mi?`;
    if (!window.confirm(msg)) return;
    void guarded(c.id, async () => {
      await fin.removeCategory(c.id);
      toast.push('success', 'Kategori silindi.');
    }, 'Kategori silinemedi.');
  }

  function addDefaults() {
    void guarded('defaults', async () => {
      await fin.addCategories(DEFAULT_CATEGORIES);
      toast.push('success', 'Varsayılan kategoriler eklendi.');
    }, 'Kategoriler eklenemedi.');
  }

  if (categories.length === 0 && !form) {
    return (
      <Card>
        <EmptyState
          title="Henüz kategori yok"
          description="Gelir ve giderlerini gruplamak için kategori ekleyebilirsin. İstersen yaygın kategorileri tek tıkla ekleyebilirsin."
          action={
            <div className="form-actions" style={{ justifyContent: 'center' }}>
              <Button onClick={addDefaults} loading={busyId === 'defaults'}>Varsayılan kategorileri ekle</Button>
              <Button variant="secondary" onClick={() => setForm('new')}>Kendi kategorimi ekle</Button>
            </div>
          }
        />
      </Card>
    );
  }

  const section = (kind: TxKind) => (
    <Card title={KIND_LABELS[kind]}>
      <ul className="topic-list">
        {categories.filter((c) => c.kind === kind).map((c) => (
          <li key={c.id} className="topic">
            <div className="topic-main"><strong>{c.name}</strong></div>
            <div className="task-actions">
              <Button variant="secondary" onClick={() => setForm(c)} disabled={busyId === c.id}>Düzenle</Button>
              <Button variant="secondary" onClick={() => remove(c)} disabled={busyId === c.id}>Sil</Button>
            </div>
          </li>
        ))}
      </ul>
      {categories.every((c) => c.kind !== kind) && <p className="muted">Bu türde kategori yok.</p>}
    </Card>
  );

  return (
    <>
      <div className="page-head">
        <h2>Kategoriler</h2>
        <Button variant="secondary" onClick={() => setForm('new')}>Kategori ekle</Button>
      </div>
      {form && (
        <Card title={form === 'new' ? 'Yeni kategori' : 'Kategoriyi düzenle'}>
          <CategoryForm key={form === 'new' ? 'new' : form.id} initial={form === 'new' ? undefined : form} onSubmit={save} onCancel={() => setForm(null)} />
        </Card>
      )}
      {section('expense')}
      {section('income')}
    </>
  );
}
