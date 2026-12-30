import { useState } from 'react';
import { getPredictionSections, type PredictionAnswer } from '../../lib/predictions';
import type { User } from '../../types/database';

interface PredictionRankingProps {
  year: number;
  users: User[];
  answers: PredictionAnswer[];
}

const mark = { correct: '⭕', wrong: '❌', pending: '−' } as const;

export default function PredictionRanking({ year, users, answers }: PredictionRankingProps) {
  const [openUserId, setOpenUserId] = useState<string | null>(null);

  const rows = users
    .map((user) => {
      const mine = answers.filter((a) => a.user_id === user.id);
      return {
        user,
        mine,
        correct: mine.filter((a) => a.result === 'correct').length,
        pending: mine.filter((a) => a.result === 'pending').length,
      };
    })
    .filter(({ mine }) => mine.length > 0) // その年に参加していない人は出さない
    .sort((a, b) => b.correct - a.correct);

  return (
    <ol className="space-y-2">
      {rows.map(({ user, mine, correct, pending }) => {
        const rank = rows.findIndex((r) => r.correct === correct) + 1;
        const isOpen = openUserId === user.id;
        return (
          <li key={user.id} className="rounded-2xl bg-bg-card border border-white/10">
            <button
              onClick={() => setOpenUserId(isOpen ? null : user.id)}
              aria-expanded={isOpen}
              className="w-full flex items-center gap-3 p-4 text-left"
            >
              <span className="w-8 shrink-0 text-sm text-text-secondary tabular-nums">{rank}位</span>
              <span className="text-2xl">{user.avatar_emoji}</span>
              <span className="flex-1 min-w-0">
                <span className="block font-bold">{user.name}</span>
                <span className="block text-xs text-text-secondary">
                  予想 {mine.length}件・結果待ち {pending}件
                </span>
              </span>
              <span className="text-2xl font-black text-gold tabular-nums">
                {correct}
                <span className="text-xs font-normal text-text-secondary ml-1">正解</span>
              </span>
              <span className={`text-xs text-text-secondary transition-transform ${isOpen ? 'rotate-90' : ''}`}>▶</span>
            </button>
            {isOpen && (
              <div className="px-4 pb-4 space-y-3 text-sm">
                {mine.length === 0 && <p className="text-text-secondary">予想なし</p>}
                {getPredictionSections(year).map((section) => {
                  const list = section.questions.flatMap((q) =>
                    mine.filter((a) => a.question_key === q.key).map((a) => ({ a, label: q.label }))
                  );
                  if (list.length === 0) return null;
                  return (
                    <div key={section.title}>
                      <h3 className="text-xs text-text-secondary mb-1">{section.emoji} {section.title}</h3>
                      <ul className="space-y-1">
                        {list.map(({ a, label }) => (
                          <li key={a.id} className="flex gap-2">
                            <span className="w-5 shrink-0 text-center">{mark[a.result]}</span>
                            <span className="min-w-0 break-words">
                              {label && <span className="text-text-secondary">{label}: </span>}
                              {a.text}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
