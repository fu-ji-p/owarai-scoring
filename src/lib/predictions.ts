/**
 * 「正解は一年後クイズ」のデータ層
 * お笑い採点（demoData.ts）とは別の表・別の保存キーを使う
 */
import { useEffect, useSyncExternalStore } from 'react';
import { getSupabase } from './supabase';

export type PredictionStatus = 'input' | 'open' | 'closed';
export type PredictionResult = 'pending' | 'correct' | 'wrong';

export interface PredictionYear {
  year: number;
  status: PredictionStatus;
  created_at: string;
}

export interface PredictionAnswer {
  id: string;
  year: number;
  user_id: string;
  question_key: string;
  text: string;
  result: PredictionResult;
  judged_by: string | null;
  judged_at: string | null;
  created_at: string;
}

// ===== 問題 =====
export interface PredictionQuestion {
  key: string;
  label: string;
  max: number | null; // null = 複数回答可
  placeholder: string;
  maxLength: number;
}

export interface PredictionSection {
  title: string;
  emoji: string;
  questions: PredictionQuestion[];
}

const single = (key: string, label: string, placeholder: string): PredictionQuestion => ({
  key,
  label,
  max: 1,
  placeholder,
  maxLength: 40,
});
const winner = (key: string, label: string) => single(key, label, '優勝者を予想');

// 見出しと同じ内容の問題が1つだけのセクション
const section = (
  key: string,
  emoji: string,
  title: string,
  { max = null, placeholder = '芸能人の名前', maxLength = 40 }: Partial<PredictionQuestion> = {}
): PredictionSection => ({ title, emoji, questions: [{ key, label: '', max, placeholder, maxLength }] });

// 出題する賞レースは年によって違う
const winners = (year: number): PredictionSection => ({
  title: 'お笑い賞レースの優勝者',
  emoji: '🏆',
  questions: [
    winner('winner_m1', 'M-1グランプリ'),
    winner('winner_koc', 'キングオブコント'),
    winner('winner_r1', 'R-1グランプリ'),
    ...(year <= 2026 ? [winner('winner_w', 'THE W')] : []),
    ...(year >= 2023 ? [winner('winner_second', 'THE SECOND')] : []),
    ...(year >= 2026 ? [winner('winner_double', 'ダブルインパクト')] : []),
  ],
});

const baseball: PredictionSection = {
  title: 'プロ野球の優勝チーム',
  emoji: '⚾',
  questions: [
    single('baseball_central', 'セ・リーグ', 'チーム名'),
    single('baseball_pacific', 'パ・リーグ', 'チーム名'),
    single('baseball_japan', '日本シリーズはセ・パどっち？', 'セ or パ'),
  ],
};

const one = (placeholder: string): Partial<PredictionQuestion> => ({ max: 1, placeholder });
const marathon = section('marathon', '🏃', '24時間テレビのマラソンランナー', { max: 1 });

// その年だけの問題（旬チームのあと、紅白の前に出す）
const yearOnlySections: Record<number, PredictionSection[]> = {
  2019: [
    section('era_name', '📜', '新元号は何か？', one('元号')),
    section('diaper', '👶', '帆のオムツが外れるのは何月か？', one('○月')),
    section('write_name', '✏️', '帆が自分の名前を書けるようになるのは何月か？', one('○月')),
    section('aruaru', '😂', '2019年あるある', { placeholder: 'あるある', maxLength: 100 }),
  ],
  2020: [
    section('diaper_night', '🌙', '帆のオムツが夜も完全に外れるのは何月か？', one('○月')),
    section('bus_cry', '🚌', '帆はバス登園初日、泣く？泣かない？', one('泣く or 泣かない')),
    marathon,
    section('olympic_gold', '🥇', '東京オリンピックの金メダル枚数、競技は？', { max: 1, placeholder: '○枚', maxLength: 100 }),
  ],
  2021: [section('olympic_held', '🏟️', '東京オリンピックやる？やらない？', one('やる or やらない'))],
};

// 項目は年ごとに違うので、その年に出題した順に並べる
export const getPredictionSections = (year: number): PredictionSection[] => [
  section('marriage', '💍', '今年結婚する芸能人'),
  section('divorce', '💔', '今年離婚する芸能人'),
  ...(year <= 2025 ? [section('affair', '🤫', '今年不倫する芸能人')] : []),
  winners(year),
  ...(year <= 2024 ? [baseball] : []),
  section('shun_team', '📺', `${year}年末オンエアの『正解は一年後』今が旬チームのメンバー`, { placeholder: 'メンバーの名前' }),
  ...(yearOnlySections[year] ?? []),
  ...(year >= 2020 && year <= 2025 ? [section('kohaku_host', '🎤', '紅白の司会')] : []),
  ...(year === 2020 ? [section('arashi_song', '🎶', '嵐が紅白で歌う歌', { placeholder: '曲名' })] : []),
  section('other', '🔮', 'その他何でも予言', { placeholder: '例: ○○が紅白に初出場', maxLength: 100 }),
  ...(year === 2019 ? [marathon] : []),
];

// 表記ゆれ（全角半角・空白・大文字小文字・カップルの順番）をそろえて、同じ答えかどうかを比べる
export const normalizeAnswer = (text: string) =>
  text
    .normalize('NFKC')
    .replace(/[\s\uFE0F]+/g, '')
    .toLowerCase()
    .split(/[&×❤💔]/u)
    .sort()
    .join('&');

// ===== 状態 =====
interface PredictionState {
  loaded: boolean;
  error: 'not-ready' | 'network' | null; // not-ready = Supabase に表がまだない
  years: PredictionYear[];
  answers: PredictionAnswer[];
}

const STORAGE_KEY = 'owarai-predictions-data';
const PAGE_SIZE = 1000; // Supabase が1回に返す上限

let state: PredictionState = { loaded: false, error: null, years: [], answers: [] };
const listeners = new Set<() => void>();
let started = false;
let loadSeq = 0;

function setState(updates: Partial<PredictionState>) {
  state = { ...state, ...updates };
  listeners.forEach((l) => l());
}

const sortYears = (years: PredictionYear[]) => [...years].sort((a, b) => b.year - a.year);

const isMissingTable = (code?: string) => code === 'PGRST205' || code === '42P01';

async function load(): Promise<void> {
  const seq = ++loadSeq;
  const sb = getSupabase();
  if (!sb) {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const data = raw ? JSON.parse(raw) : {};
      setState({ loaded: true, years: sortYears(data.years ?? []), answers: data.answers ?? [] });
    } catch {
      setState({ loaded: true });
    }
    return;
  }

  const years = await sb.from('prediction_years').select('*');
  let error = years.error;
  const answers: PredictionAnswer[] = [];
  while (!error) {
    const page = await sb
      .from('prediction_answers')
      .select('*')
      .order('created_at')
      .order('id')
      .range(answers.length, answers.length + PAGE_SIZE - 1);
    error = page.error;
    if (!page.data) break;
    answers.push(...page.data);
    if (page.data.length < PAGE_SIZE) break;
  }

  if (seq !== loadSeq) return; // 後から始まった読み込みを優先
  if (error) {
    setState({ loaded: true, error: isMissingTable(error.code) ? 'not-ready' : 'network' });
    return;
  }
  setState({ loaded: true, error: null, years: sortYears(years.data ?? []), answers });
}

function saveLocal(years: PredictionYear[], answers: PredictionAnswer[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ years, answers }));
}

function start() {
  if (started) return;
  started = true;
  load();
  window.addEventListener('focus', () => load());
  getSupabase()
    ?.channel('prediction-changes')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'prediction_years' }, () => load())
    .on('postgres_changes', { event: '*', schema: 'public', table: 'prediction_answers' }, () => load())
    .subscribe();
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export function usePredictions(): PredictionState {
  useEffect(start, []);
  return useSyncExternalStore(subscribe, () => state);
}

// ===== 操作（保存できたときだけ true を返す） =====
type DbResult = PromiseLike<{ error: unknown }>;

async function mutate(
  remote: (sb: NonNullable<ReturnType<typeof getSupabase>>) => DbResult,
  local: () => { years?: PredictionYear[]; answers?: PredictionAnswer[] }
): Promise<boolean> {
  const sb = getSupabase();
  if (sb) {
    const { error } = await remote(sb);
    await load();
    return !error;
  }
  const next = { years: state.years, answers: state.answers, ...local() };
  saveLocal(next.years, next.answers);
  setState({ ...next, years: sortYears(next.years) });
  return true;
}

export const predictionDb = {
  reload: load,

  createYear: (year: number) => {
    const row: PredictionYear = { year, status: 'input', created_at: new Date().toISOString() };
    return mutate(
      (sb) => sb.from('prediction_years').insert(row),
      () => ({ years: [...state.years, row] })
    );
  },

  updateStatus: (year: number, status: PredictionStatus) =>
    mutate(
      (sb) => sb.from('prediction_years').update({ status }).eq('year', year),
      () => ({ years: state.years.map((y) => (y.year === year ? { ...y, status } : y)) })
    ),

  addAnswer: (year: number, userId: string, question: PredictionQuestion, text: string) => {
    const row: PredictionAnswer = {
      // 1つしか答えられない問題は id を固定して、二重に登録されないようにする
      id:
        question.max === 1
          ? `pred-${year}-${userId}-${question.key}`
          : `pred-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      year,
      user_id: userId,
      question_key: question.key,
      text,
      result: 'pending',
      judged_by: null,
      judged_at: null,
      created_at: new Date().toISOString(),
    };
    return mutate(
      (sb) => sb.from('prediction_answers').insert(row),
      () => ({ answers: [...state.answers, row] })
    );
  },

  deleteAnswer: (id: string) =>
    mutate(
      (sb) => sb.from('prediction_answers').delete().eq('id', id),
      () => ({ answers: state.answers.filter((a) => a.id !== id) })
    ),

  judge: (ids: string[], result: PredictionResult, userId: string) => {
    const updates = {
      result,
      judged_by: result === 'pending' ? null : userId,
      judged_at: result === 'pending' ? null : new Date().toISOString(),
    };
    return mutate(
      (sb) => sb.from('prediction_answers').update(updates).in('id', ids),
      () => ({ answers: state.answers.map((a) => (ids.includes(a.id) ? { ...a, ...updates } : a)) })
    );
  },
};
