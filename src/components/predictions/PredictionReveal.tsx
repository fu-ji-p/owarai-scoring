import { useState } from 'react';
import {
  getPredictionSections,
  normalizeAnswer,
  predictionDb,
  type PredictionAnswer,
  type PredictionResult,
} from '../../lib/predictions';
import type { User } from '../../types/database';

interface PredictionRevealProps {
  year: number;
  userId: string;
  users: User[];
  answers: PredictionAnswer[];
  canJudge: boolean;
}

const rowStyle: Record<PredictionResult, string> = {
  pending: 'bg-bg-secondary border-white/10',
  correct: 'bg-success/10 border-success/50',
  wrong: 'bg-bg-secondary/40 border-white/5 text-text-secondary',
};

// 同じ答えは1行にまとめる（判定もまとめて付ける）
function groupAnswers(answers: PredictionAnswer[]): PredictionAnswer[][] {
  const groups = new Map<string, PredictionAnswer[]>();
  answers.forEach((a) => {
    const key = normalizeAnswer(a.text);
    groups.set(key, [...(groups.get(key) ?? []), a]);
  });
  return [...groups.values()];
}

export default function PredictionReveal({ year, userId, users, answers, canJudge }: PredictionRevealProps) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const judge = async (targets: PredictionAnswer[], result: PredictionResult) => {
    if (saving) return;
    setSaving(true);
    setError('');
    const ok = await predictionDb.judge(targets.map((a) => a.id), result, userId);
    setSaving(false);
    if (!ok) setError('判定を保存できませんでした。通信を確認してください');
  };

  return (
    <div className="space-y-4">
      {canJudge && (
        <p className="text-sm text-text-secondary">
          結果が分かったら ⭕ か ❌ を押してください。もう一度押すと元に戻ります。
        </p>
      )}
      {error && (
        <p role="alert" className="sticky top-2 z-10 p-3 rounded-xl bg-danger text-white text-sm">{error}</p>
      )}

      {getPredictionSections(year).map((section, i) => (
        <section key={section.title} className="p-4 rounded-2xl bg-bg-card border border-white/10">
          <h2 className="font-bold mb-3">
            {i + 1}. {section.emoji} {section.title}
          </h2>
          <div className="space-y-5">
            {section.questions.map((q) => {
              const mine = answers.filter((a) => a.question_key === q.key);
              const pending = mine.filter((a) => a.result === 'pending');
              return (
                <div key={q.key}>
                  {q.label && <h3 className="text-sm font-medium mb-1.5">{q.label}</h3>}
                  {mine.length === 0 && <p className="text-sm text-text-secondary">予想なし</p>}
                  <ul className="space-y-1.5">
                    {groupAnswers(mine).map((group) => {
                      const { id, text, result, judged_at } = group[0];
                      return (
                        <li
                          key={id}
                          className={`flex items-center gap-2 px-3 py-2 rounded-xl border ${rowStyle[result]}`}
                        >
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-medium break-words">{text}</div>
                            <div className="text-xs text-text-secondary mt-0.5">
                              {group
                                .map((a) => users.find((u) => u.id === a.user_id))
                                .map((u) => (u ? `${u.avatar_emoji} ${u.name}` : ''))
                                .join('　')}
                              {result === 'correct' && judged_at && (
                                <span className="ml-2 text-success">
                                  {new Date(judged_at).getMonth() + 1}/{new Date(judged_at).getDate()} 的中
                                </span>
                              )}
                            </div>
                          </div>
                          {canJudge
                            ? (['correct', 'wrong'] as const).map((r) => (
                                <button
                                  key={r}
                                  onClick={() => judge(group, result === r ? 'pending' : r)}
                                  disabled={saving}
                                  aria-pressed={result === r}
                                  aria-label={`「${text}」を${r === 'correct' ? '正解' : 'はずれ'}にする`}
                                  className={`w-10 h-10 shrink-0 rounded-lg border transition-all active:scale-90 ${
                                    result === r
                                      ? 'border-white/60 bg-white/15'
                                      : 'border-white/10 opacity-40 hover:opacity-100'
                                  }`}
                                >
                                  {r === 'correct' ? '⭕' : '❌'}
                                </button>
                              ))
                            : <span>{result === 'correct' ? '⭕' : result === 'wrong' ? '❌' : '−'}</span>}
                        </li>
                      );
                    })}
                  </ul>
                  {canJudge && pending.length > 0 && pending.length < mine.length && (
                    <button
                      onClick={() => judge(pending, 'wrong')}
                      disabled={saving}
                      className="mt-2 py-2 text-xs text-text-secondary underline hover:text-white"
                    >
                      残りをすべて ❌ にする
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
