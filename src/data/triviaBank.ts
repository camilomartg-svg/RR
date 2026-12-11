import {
  buildStructuredTriviaItems,
  RawTriviaItem,
  TriviaQuestion,
} from './trivia/triviaFacts';
import { CURATED_TRIVIA } from './trivia/triviaCurated';
import { generateExtendedStructuredTrivia } from './trivia/triviaFactsExtended';
import { GENERAL_TRIVIA_1 } from './trivia/triviaGeneral1';
import { GENERAL_TRIVIA_2 } from './trivia/triviaGeneral2';
import { GENERAL_TRIVIA_3 } from './trivia/triviaGeneral3';
import { GENERAL_TRIVIA_4 } from './trivia/triviaGeneral4';

export type { TriviaQuestion };

const TRIVIA_DECK_KEY = 'ruxa_trivia_deck_v3';

function stableHash(input: string): number {
  let h = 5381;
  for (let i = 0; i < input.length; i++) {
    h = (h * 33) ^ input.charCodeAt(i);
  }
  return Math.abs(h);
}

function normalizeRawItems(rawItems: RawTriviaItem[]): TriviaQuestion[] {
  const result: TriviaQuestion[] = [];
  for (const item of rawItems) {
    const uniqueOpts = Array.from(new Set([item.answer, ...item.distractors]));
    if (uniqueOpts.length !== 4) continue;
    const seed = stableHash(item.question + item.answer);
    const ordered = [...uniqueOpts];
    for (let i = ordered.length - 1; i > 0; i--) {
      const j = (seed + i * 7) % (i + 1);
      [ordered[i], ordered[j]] = [ordered[j], ordered[i]];
    }
    const answerIndex = ordered.indexOf(item.answer);
    if (answerIndex < 0) continue;
    result.push({
      id: `raw-${result.length + 1}`,
      category: item.category,
      question: item.question,
      options: ordered,
      answerIndex,
    });
  }
  return result;
}

function combineAndDeduplicate(groups: TriviaQuestion[][]): TriviaQuestion[] {
  const seen = new Set<string>();
  const combined: TriviaQuestion[] = [];

  for (const group of groups) {
    for (const q of group) {
      const key = q.question.trim().toLowerCase();
      if (!key || seen.has(key)) continue;
      if (!Array.isArray(q.options) || q.options.length !== 4) continue;
      if (q.answerIndex < 0 || q.answerIndex >= q.options.length) continue;
      seen.add(key);
      combined.push({
        ...q,
        id: `q-${combined.length + 1}`,
      });
    }
  }

  return combined;
}

export const TRIVIA_BANK: TriviaQuestion[] = combineAndDeduplicate([
  GENERAL_TRIVIA_1,
  GENERAL_TRIVIA_2,
  GENERAL_TRIVIA_3,
  GENERAL_TRIVIA_4,
  generateExtendedStructuredTrivia(),
  normalizeRawItems(CURATED_TRIVIA),
  normalizeRawItems(buildStructuredTriviaItems()),
]);

function shuffleIds(ids: string[]): string[] {
  const arr = [...ids];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

let inMemoryDeck: string[] | null = null;

function loadDeck(): string[] {
  if (inMemoryDeck && inMemoryDeck.length > 0) return inMemoryDeck;
  try {
    const raw = localStorage.getItem(TRIVIA_DECK_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as string[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        inMemoryDeck = parsed;
        return inMemoryDeck;
      }
    }
  } catch {
    // ignore storage errors
  }
  inMemoryDeck = shuffleIds(TRIVIA_BANK.map((q) => q.id));
  return inMemoryDeck;
}

function saveDeck(deck: string[]): void {
  inMemoryDeck = deck;
  try {
    localStorage.setItem(TRIVIA_DECK_KEY, JSON.stringify(deck));
  } catch {
    // ignore storage errors
  }
}

export function drawNextTriviaQuestion(excludeId?: string): TriviaQuestion {
  let deck = loadDeck();
  if (deck.length === 0) {
    deck = shuffleIds(TRIVIA_BANK.map((q) => q.id));
  }

  let nextId = deck[0];
  let rest = deck.slice(1);

  if (excludeId && nextId === excludeId && rest.length > 0) {
    nextId = rest[0];
    rest = [...rest.slice(1), excludeId];
  }

  saveDeck(rest);
  return TRIVIA_BANK.find((q) => q.id === nextId) ?? TRIVIA_BANK[0];
}
