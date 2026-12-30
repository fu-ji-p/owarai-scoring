import { useState } from 'react';
import {
  getPredictionSections,
  normalizeAnswer,
  predictionDb,
  type PredictionAnswer,
  type PredictionQuestion,
} from '../../lib/predictions';

interface AnswerEditorProps {
  year: number;
  userId: string;
  question: PredictionQuestion;
  title: string;
  answers: PredictionAnswer[]; // この問題への自分の答え
  onError: (message: string) => void;
}

function AnswerEditor({ year, userId, question, title, answers, onError }: AnswerEditorProps) {
  const [text, setText] = useState('');
  const [saving, setSaving] = useState(false);
  const isFull = question.max !== null && answers.length >= question.max;

  const handleAdd = async () => {
    const value = text.trim();
    if (!value || saving) return;
    if (answers.some((a) => normalizeAnswer(a.text) === normalizeAnswer(value))) {
      onError(`「${value}」はもう入力されています`);
      return;
    }
    setSaving(true);
    onError('');
    const ok = await predictionDb.addAnswer(year, userId, question, value);
    setSaving(false);
    if (ok) setText('');
    else onError('保存できませんでした。通信を確認して、もう一度「追加」を押してください');
  };

  const handleDelete = async (id: string) => {
    if (saving) return;
    setSaving(true);
    onError('');
    const ok = await predictionDb.deleteAnswer(id);
    setSaving(false);
    if (!ok) onError('削除できませんでした。通信を確認してください');
  };

  return (
    <div>
      {question.label && <div className="text-sm font-medium mb-1.5">{question.label}</div>}

      {answers.length > 0 && (
        <ul className="space-y-1.5 mb-2">
          {answers.map((a) => (
            <li
              key={a.id}
              className="flex items-center gap-2 pl-4 pr-1 py-1 rounded-xl bg-gold/10 border border-gold/40"
            >
              <span className="flex-1 min-w-0 break-words text-sm font-medium">{a.text}</span>
              <button
                onClick={() => handleDelete(a.id)}
                disabled={saving}
                aria-label={`「${a.text}」を消す`}
                className="w-10 h-10 shrink-0 text-text-secondary hover:text-danger disabled:opacity-40"
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}

      {!isFull && (
        <div className="flex gap-2">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing || e.keyCode === 229) return;
              if (e.key === 'Enter') handleAdd();
            }}
            maxLength={question.maxLength}
            placeholder={question.placeholder}
            aria-label={question.label || title}
            className="flex-1 min-w-0 px-4 py-3 rounded-xl bg-bg-secondary border border-white/10 focus:border-gold focus:outline-none text-base"
          />
          <button
            onClick={handleAdd}
            disabled={!text.trim() || saving}
            className="px-4 shrink-0 rounded-xl bg-gold text-black font-bold text-sm hover:bg-gold-dark active:scale-95 transition-all disabled:bg-white/10 disabled:text-text-secondary"
          >
            {saving ? '保存中' : '追加'}
          </button>
        </div>
      )}
    </div>
  );
}

interface PredictionInputProps {
  year: number;
  userId: string;
  answers: PredictionAnswer[]; // 自分の答えだけ
}

export default function PredictionInput({ year, userId, answers }: PredictionInputProps) {
  // エラーは入力した欄のすぐ近くに出す
  const [error, setError] = useState<{ section: string; message: string } | null>(null);

  return (
    <div className="space-y-4">
      {getPredictionSections(year).map((section, i) => (
        <section key={section.title} className="p-4 rounded-2xl bg-bg-card border border-white/10">
          <h2 className="font-bold mb-3">
            {i + 1}. {section.emoji} {section.title}
            {section.questions[0].max === null && (
              <span className="ml-1 text-xs font-normal text-text-secondary">（複数回答可）</span>
            )}
          </h2>
          <div className="space-y-4">
            {section.questions.map((q) => (
              <AnswerEditor
                key={q.key}
                year={year}
                userId={userId}
                question={q}
                title={section.title}
                answers={answers.filter((a) => a.question_key === q.key)}
                onError={(message) => setError(message ? { section: section.title, message } : null)}
              />
            ))}
          </div>
          {error?.section === section.title && (
            <p role="alert" className="mt-3 text-sm text-danger">{error.message}</p>
          )}
        </section>
      ))}
    </div>
  );
}
