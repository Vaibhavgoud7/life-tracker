import { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus } from 'lucide-react';
import Card from '../components/ui/Card';
import Modal from '../components/ui/Modal';
import PillButton from '../components/ui/PillButton';
import { lifestyleApi } from '../services/api';

export default function RulesPage() {
  const [rules, setRules] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState(null);
  const [form, setForm] = useState({ category: 'MORNING', title: '', description: '' });

  const loadRules = useCallback(async () => {
    try {
      const list = await lifestyleApi.getRules();
      setRules(list);
    } catch {
      // handled by SyncContext
    }
  }, []);

  useEffect(() => {
    loadRules();
  }, [loadRules]);

  const openAdd = () => {
    setEditingRule(null);
    setForm({ category: 'FOCUS', title: '', description: '' });
    setModalOpen(true);
  };

  const openEdit = (rule) => {
    setEditingRule(rule);
    setForm({
      category: rule.category,
      title: rule.title,
      description: rule.description,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.description.trim()) return;
    if (editingRule) {
      const updated = await lifestyleApi.updateRule(editingRule._id, form);
      setRules((prev) => prev.map((r) => (r._id === updated._id ? updated : r)));
    } else {
      const created = await lifestyleApi.createRule(form);
      setRules((prev) => [...prev, created]);
    }
    setModalOpen(false);
  };

  const handleRemove = async (id) => {
    await lifestyleApi.deleteRule(id);
    setRules((prev) => prev.filter((r) => r._id !== id));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-widest text-[#71717A] dark:text-[#A1A1AA]">
            PERSONAL PRINCIPLES
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#18181B] dark:text-[#F5F2EB]">
            Rules
          </h1>
        </div>

        <PillButton variant="solid" onClick={openAdd} className="px-4 py-2 text-xs">
          <Plus size={14} /> Add rule
        </PillButton>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {rules.map((rule) => (
          <Card key={rule._id} className="flex flex-col justify-between p-6">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-widest text-[#71717A] dark:text-[#A1A1AA]">
                  {rule.category}
                </span>
                <button
                  type="button"
                  onClick={() => openEdit(rule)}
                  aria-label={`Edit ${rule.title}`}
                  className="rounded-full p-1.5 text-[#71717A] transition hover:bg-[#F5F2EB] hover:text-[#18181B] dark:text-[#A1A1AA] dark:hover:bg-[#2A2A2A]"
                >
                  <Pencil size={13} />
                </button>
              </div>
              <h2 className="mt-2 text-lg font-semibold text-[#18181B] dark:text-[#F5F2EB]">
                {rule.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#52525B] dark:text-[#A1A1AA]">
                {rule.description}
              </p>
            </div>

            <div className="mt-5">
              <button
                type="button"
                onClick={() => handleRemove(rule._id)}
                className="text-xs font-semibold text-[#C2410C] transition hover:underline dark:text-[#FB923C]"
              >
                Remove
              </button>
            </div>
          </Card>
        ))}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingRule ? 'Edit personal rule' : 'Add personal rule'}
      >
        <form onSubmit={handleSave} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#71717A]">Category</label>
            <input
              type="text"
              placeholder="MORNING / ENERGY / FOCUS"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full rounded-xl border border-[#E8E4DC] bg-[#FAF8F4] px-3 py-2 text-sm uppercase text-[#18181B] focus:border-[#18181B] focus:outline-none dark:border-[#2E2E2E] dark:bg-[#262626] dark:text-[#F5F2EB]"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#71717A]">Principle</label>
            <input
              type="text"
              placeholder="Protect the first hour"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full rounded-xl border border-[#E8E4DC] bg-[#FAF8F4] px-3 py-2 text-sm text-[#18181B] focus:border-[#18181B] focus:outline-none dark:border-[#2E2E2E] dark:bg-[#262626] dark:text-[#F5F2EB]"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#71717A]">Description</label>
            <textarea
              rows={3}
              placeholder="Why this rule matters and how you practice it..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-xl border border-[#E8E4DC] bg-[#FAF8F4] px-3 py-2 text-sm text-[#18181B] focus:border-[#18181B] focus:outline-none dark:border-[#2E2E2E] dark:bg-[#262626] dark:text-[#F5F2EB]"
              required
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <PillButton onClick={() => setModalOpen(false)} className="px-4 py-1.5 text-xs">
              Cancel
            </PillButton>
            <PillButton type="submit" variant="solid" className="px-4 py-1.5 text-xs">
              {editingRule ? 'Save rule' : 'Add rule'}
            </PillButton>
          </div>
        </form>
      </Modal>
    </div>
  );
}
