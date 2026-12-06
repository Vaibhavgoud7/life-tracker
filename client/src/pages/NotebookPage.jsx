import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bold,
  CheckSquare,
  Italic,
  List,
  Plus,
  Redo2,
  Trash2,
  Underline,
  Undo2,
} from 'lucide-react';
import Card from '../components/ui/Card';
import { notesApi } from '../services/api';
import { getTodayString } from '../utils/dateUtils';

export default function NotebookPage() {
  const [notes, setNotes] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [title, setTitle] = useState('');
  const [saveLabel, setSaveLabel] = useState('Saved');
  const editorRef = useRef(null);
  const saveTimerRef = useRef(null);

  const loadNotes = useCallback(async () => {
    try {
      const list = await notesApi.list();
      setNotes(list);
      if (list.length > 0 && !activeId) {
        setActiveId(list[0]._id);
      }
    } catch {
      // handled by SyncContext
    }
  }, [activeId]);

  useEffect(() => {
    loadNotes();
  }, [loadNotes]);

  const activeNote = notes.find((n) => n._id === activeId) || null;

  useEffect(() => {
    if (!activeNote) return;
    setTitle(activeNote.title);
    if (editorRef.current && editorRef.current.innerHTML !== activeNote.content) {
      editorRef.current.innerHTML = activeNote.content || '';
    }
  }, [activeNote?._id]);

  const scheduleAutoSave = (nextTitle, nextContent) => {
    if (!activeNote) return;
    setSaveLabel('Saving...');
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);

    const targetId = activeNote._id;
    saveTimerRef.current = setTimeout(async () => {
      try {
        const updated = await notesApi.update(targetId, {
          title: nextTitle,
          content: nextContent,
        });
        setNotes((prev) => prev.map((n) => (n._id === updated._id ? updated : n)));
        setSaveLabel('Saved');
      } catch {
        setSaveLabel('Error');
      }
    }, 550);
  };

  const handleTitleChange = (e) => {
    const val = e.target.value;
    setTitle(val);
    scheduleAutoSave(val, editorRef.current?.innerHTML || '');
  };

  const handleEditorInput = () => {
    scheduleAutoSave(title, editorRef.current?.innerHTML || '');
  };

  const execFormat = (cmd, value = null) => {
    editorRef.current?.focus();
    document.execCommand(cmd, false, value);
    handleEditorInput();
  };

  const insertChecklist = () => {
    editorRef.current?.focus();
    document.execCommand(
      'insertHTML',
      false,
      '<div><input type="checkbox" style="margin-right:8px; accent-color:#18181B;" /> <span>Checklist item</span></div>'
    );
    handleEditorInput();
  };

  const handleCreatePage = async () => {
    const created = await notesApi.create({
      title: 'Untitled page',
      content: '<p></p>',
      dateString: getTodayString(),
    });
    setNotes((prev) => [created, ...prev]);
    setActiveId(created._id);
  };

  const handleDeletePage = async (id, e) => {
    e.stopPropagation();
    await notesApi.remove(id);
    setNotes((prev) => {
      const next = prev.filter((n) => n._id !== id);
      if (activeId === id) {
        setActiveId(next[0]?._id || null);
      }
      return next;
    });
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Left Sidebar — Pages list */}
      <div className="lg:col-span-3 space-y-3">
        <div className="flex items-center justify-between px-1">
          <h1 className="text-base font-semibold text-[#18181B] dark:text-[#F5F2EB]">Pages</h1>
          <button
            type="button"
            onClick={handleCreatePage}
            aria-label="New notebook page"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#18181B] text-white transition hover:opacity-90 dark:bg-[#F5F2EB] dark:text-[#18181B]"
          >
            <Plus size={16} />
          </button>
        </div>

        <div className="space-y-2.5">
          {notes.map((note) => {
            const isSelected = note._id === activeId;
            return (
              <div
                key={note._id}
                onClick={() => setActiveId(note._id)}
                className={`group cursor-pointer rounded-2xl border p-4 transition-all ${
                  isSelected
                    ? 'border-[#18181B] bg-white shadow-paper dark:border-[#F5F2EB] dark:bg-[#1E1E1E]'
                    : 'border-transparent bg-transparent hover:border-[#E8E4DC] hover:bg-white/60 dark:hover:border-[#2E2E2E] dark:hover:bg-[#1E1E1E]/60'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="truncate text-sm font-semibold text-[#18181B] dark:text-[#F5F2EB]">
                    {note.title || 'Untitled page'}
                  </h3>
                  <button
                    type="button"
                    onClick={(e) => handleDeletePage(note._id, e)}
                    aria-label="Delete page"
                    className="opacity-0 transition group-hover:opacity-100 text-[#A1A1AA] hover:text-red-500"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
                <p className="mt-1 line-clamp-2 text-xs text-[#71717A] dark:text-[#A1A1AA]">
                  {note.plainPreview || 'Empty page'}
                </p>
                <p className="tabular-nums mt-2 text-[11px] text-[#A1A1AA]">{note.dateString}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right Editor Canvas */}
      <Card padding="p-0" className="lg:col-span-9 flex min-h-[620px] flex-col overflow-hidden">
        {!activeNote ? (
          <div className="flex flex-1 flex-col items-center justify-center p-10 text-center">
            <p className="text-sm text-[#71717A] dark:text-[#A1A1AA]">
              Select a page or create a new note to start writing.
            </p>
          </div>
        ) : (
          <>
            {/* Formatting Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E0D8] px-5 py-3 dark:border-[#2A2A2A]">
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={() => execFormat('formatBlock', 'p')}
                  className="rounded-lg px-2 py-1 text-xs font-medium text-[#52525B] hover:bg-[#F5F2EB] hover:text-[#18181B] dark:text-[#A1A1AA] dark:hover:bg-[#2A2A2A]"
                >
                  Type
                </button>
                <button
                  type="button"
                  onClick={() => execFormat('formatBlock', 'h1')}
                  className="rounded-lg px-2 py-1 text-xs font-semibold text-[#52525B] hover:bg-[#F5F2EB] hover:text-[#18181B] dark:text-[#A1A1AA] dark:hover:bg-[#2A2A2A]"
                >
                  H1
                </button>
                <button
                  type="button"
                  onClick={() => execFormat('formatBlock', 'h2')}
                  className="rounded-lg px-2 py-1 text-xs font-semibold text-[#52525B] hover:bg-[#F5F2EB] hover:text-[#18181B] dark:text-[#A1A1AA] dark:hover:bg-[#2A2A2A]"
                >
                  H2
                </button>

                <span className="mx-1 h-4 w-[1px] bg-[#E5E0D8] dark:bg-[#2E2E2E]" />

                <button
                  type="button"
                  onClick={() => execFormat('bold')}
                  title="Bold"
                  className="rounded-lg p-1.5 text-[#52525B] hover:bg-[#F5F2EB] hover:text-[#18181B] dark:text-[#A1A1AA] dark:hover:bg-[#2A2A2A]"
                >
                  <Bold size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => execFormat('italic')}
                  title="Italic"
                  className="rounded-lg p-1.5 text-[#52525B] hover:bg-[#F5F2EB] hover:text-[#18181B] dark:text-[#A1A1AA] dark:hover:bg-[#2A2A2A]"
                >
                  <Italic size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => execFormat('underline')}
                  title="Underline"
                  className="rounded-lg p-1.5 text-[#52525B] hover:bg-[#F5F2EB] hover:text-[#18181B] dark:text-[#A1A1AA] dark:hover:bg-[#2A2A2A]"
                >
                  <Underline size={15} />
                </button>

                <span className="mx-1 h-4 w-[1px] bg-[#E5E0D8] dark:bg-[#2E2E2E]" />

                <button
                  type="button"
                  onClick={() => execFormat('insertUnorderedList')}
                  title="Bullet list"
                  className="rounded-lg p-1.5 text-[#52525B] hover:bg-[#F5F2EB] hover:text-[#18181B] dark:text-[#A1A1AA] dark:hover:bg-[#2A2A2A]"
                >
                  <List size={15} />
                </button>
                <button
                  type="button"
                  onClick={insertChecklist}
                  title="Checklist"
                  className="rounded-lg p-1.5 text-[#52525B] hover:bg-[#F5F2EB] hover:text-[#18181B] dark:text-[#A1A1AA] dark:hover:bg-[#2A2A2A]"
                >
                  <CheckSquare size={15} />
                </button>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[11px] font-medium text-[#71717A] dark:text-[#A1A1AA]">
                  {saveLabel}
                </span>
                <button
                  type="button"
                  onClick={() => execFormat('undo')}
                  title="Undo"
                  className="rounded-lg p-1.5 text-[#52525B] hover:bg-[#F5F2EB] hover:text-[#18181B] dark:text-[#A1A1AA] dark:hover:bg-[#2A2A2A]"
                >
                  <Undo2 size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => execFormat('redo')}
                  title="Redo"
                  className="rounded-lg p-1.5 text-[#52525B] hover:bg-[#F5F2EB] hover:text-[#18181B] dark:text-[#A1A1AA] dark:hover:bg-[#2A2A2A]"
                >
                  <Redo2 size={15} />
                </button>
              </div>
            </div>

            {/* Title + Ruled Paper Canvas */}
            <div className="flex flex-1 flex-col px-7 pt-6 pb-8">
              <input
                type="text"
                value={title}
                onChange={handleTitleChange}
                placeholder="Page title"
                className="mb-3 w-full border-b border-[#E5E0D8] bg-transparent pb-3 text-2xl font-bold text-[#18181B] placeholder:text-[#A1A1AA] focus:outline-none dark:border-[#2A2A2A] dark:text-[#F5F2EB]"
              />
              <div
                ref={editorRef}
                contentEditable
                suppressContentEditableWarning
                onInput={handleEditorInput}
                className="ruled-paper min-h-[460px] flex-1 text-base text-[#18181B] dark:text-[#F5F2EB]"
              />
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
