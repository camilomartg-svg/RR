import React, { useCallback, useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Lock, XCircle } from 'lucide-react';
import { DrivePhoto, TriviaQuestionCount } from '../../types';
import { soundEngine } from '../../services/sound';
import { drawNextTriviaQuestion, TRIVIA_BANK, TriviaQuestion } from '../../data/triviaBank';
import { DrumState, RevolverShutterDrum } from './RevolverShutterDrum';

interface GeneralTriviaGameProps {
  photo: DrivePhoto;
  imageUrl: string;
  defaultTargetStreak?: TriviaQuestionCount;
  lockedMode?: boolean;
  onChangeDefaultTargetStreak?: (nextTarget: TriviaQuestionCount) => void;
  onRevealComplete: (metric: string) => void;
  onScoreDelta?: (delta: number, reason: string) => void;
}

const LETTERS = ['A', 'B', 'C', 'D'];

export const GeneralTriviaGame: React.FC<GeneralTriviaGameProps> = ({
  photo,
  imageUrl,
  defaultTargetStreak = 1,
  lockedMode = false,
  onChangeDefaultTargetStreak,
  onRevealComplete,
  onScoreDelta,
}) => {
  const [targetStreak, setTargetStreak] = useState<TriviaQuestionCount>(defaultTargetStreak);
  const [question, setQuestion] = useState<TriviaQuestion>(() => drawNextTriviaQuestion());
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [attemptsCount, setAttemptsCount] = useState(0);
  const [solved, setSolved] = useState(false);
  const [showFlash, setShowFlash] = useState(false);
  const [drumRotation, setDrumRotation] = useState(0);
  const [activeChamber, setActiveChamber] = useState(0);
  const [drumState, setDrumState] = useState<DrumState>('idle');

  const spinDrumVisual = useCallback((steps = 2) => {
    setDrumRotation((prev) => prev + steps * 60 + 180);
    setActiveChamber((prev) => (prev + steps) % 6);
  }, []);

  const resetGame = useCallback(
    (nextTarget: TriviaQuestionCount = targetStreak) => {
      setTargetStreak(nextTarget);
      setQuestion((prev) => drawNextTriviaQuestion(prev?.id));
      setSelectedIdx(null);
      setCorrectCount(0);
      setAttemptsCount(0);
      setSolved(false);
      setShowFlash(false);
      setDrumState('idle');
      spinDrumVisual(2);
    },
    [targetStreak, spinDrumVisual]
  );

  useEffect(() => {
    if (targetStreak !== defaultTargetStreak) {
      resetGame(defaultTargetStreak);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defaultTargetStreak]);

  useEffect(() => {
    resetGame(defaultTargetStreak);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photo.id]);

  const loadAnotherQuestion = useCallback(() => {
    soundEngine.playDrumSpin();
    spinDrumVisual(3);
    setDrumState('spinning');
    setQuestion((prev) => drawNextTriviaQuestion(prev?.id));
    setSelectedIdx(null);
    window.setTimeout(() => {
      setDrumState((curr) => (curr === 'spinning' ? 'idle' : curr));
    }, 460);
  }, [spinDrumVisual]);

  const handleSelectOption = useCallback(
    (idx: number) => {
      if (solved || selectedIdx !== null) return;
      setSelectedIdx(idx);
      const nextAttempts = attemptsCount + 1;
      setAttemptsCount(nextAttempts);

      if (idx === question.answerIndex) {
        const nextCorrect = correctCount + 1;
        setCorrectCount(nextCorrect);
        onScoreDelta?.(1, 'Respuesta correcta');
        spinDrumVisual(1);

        if (nextCorrect >= targetStreak) {
          setSolved(true);
          setDrumState('revealed');
          setShowFlash(true);
          soundEngine.playShutterReveal();
          onRevealComplete(
            targetStreak === 1
              ? `Acertada (${question.category})`
              : `${nextCorrect}/${targetStreak} aciertos (${nextAttempts} preguntas)`
          );
        } else {
          setDrumState('correct');
          soundEngine.playMatch();
        }
      } else {
        setDrumState('wrong');
        spinDrumVisual(2);
        soundEngine.playError();
        onScoreDelta?.(-2, 'Respuesta incorrecta');
      }
    },
    [
      attemptsCount,
      correctCount,
      onRevealComplete,
      onScoreDelta,
      question.answerIndex,
      question.category,
      selectedIdx,
      solved,
      spinDrumVisual,
      targetStreak,
    ]
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (solved) return;
      if (selectedIdx === null) {
        const keyMap: Record<string, number> = {
          '1': 0,
          '2': 1,
          '3': 2,
          '4': 3,
          a: 0,
          b: 1,
          c: 2,
          d: 3,
        };
        const mapped = keyMap[e.key.toLowerCase()];
        if (mapped !== undefined && mapped < question.options.length) {
          handleSelectOption(mapped);
        }
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        loadAnotherQuestion();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleSelectOption, loadAnotherQuestion, question.options.length, selectedIdx, solved]);

  const isAnswered = selectedIdx !== null;
  const isCorrect = isAnswered && selectedIdx === question.answerIndex;
  const progressRatio = targetStreak > 0 ? correctCount / targetStreak : 0;

  return (
    <div className="flex flex-col lg:flex-row items-stretch gap-6">
      {/* Left Column: Clean Solid Ruxa-Red Vault & Two-Tone Drum */}
      <div className="w-full lg:w-[400px] xl:w-[430px] shrink-0">
        <div className="relative h-full min-h-[400px] rounded-2xl overflow-hidden bg-[#ED1B3E] text-[#FFFFFF] shadow-sm flex flex-col justify-between">
          {solved ? (
            <div className="relative w-full h-full min-h-[400px] bg-[#18181B] flex items-center justify-center p-3">
              <img
                src={imageUrl}
                alt={photo.name}
                referrerPolicy="no-referrer"
                draggable={false}
                onContextMenu={(e) => e.preventDefault()}
                className="w-full h-auto max-h-[65vh] object-contain rounded-xl select-none animate-[fadeIn_280ms_ease-out]"
              />
            </div>
          ) : (
            <>
              {/* Subtle top bar */}
              <div className="relative z-10 flex items-center justify-between gap-2 px-5 py-3.5 border-b border-white/15">
                <span className="text-xs font-semibold tracking-wider uppercase text-white/90">
                  Foto oculta
                </span>
                <span className="font-mono text-xs text-white/85 tabular-nums">
                  {targetStreak === 1
                    ? '1 acierto'
                    : `${correctCount}/${targetStreak} aciertos`}
                </span>
              </div>

              {/* Centerpiece: Pure White & Red Revolver Drum */}
              <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 py-8 text-center">
                <RevolverShutterDrum
                  rotationDeg={drumRotation}
                  drumState={drumState}
                  progressRatio={progressRatio}
                  activeChamberIndex={activeChamber}
                  disabled
                />

                <div className="mt-6 space-y-1.5 max-w-xs">
                  <p className="text-lg font-bold tracking-tight text-[#FFFFFF]">
                    {drumState === 'wrong'
                      ? 'Fallo (-2 puntos)'
                      : drumState === 'correct'
                      ? `Acierto ${correctCount} de ${targetStreak}`
                      : 'ruleta ruxa'}
                  </p>
                  <p className="text-xs text-white/80 leading-relaxed">
                    {drumState === 'wrong'
                      ? 'Intenta con la siguiente pregunta para revelar la foto.'
                      : targetStreak === 1
                      ? 'Acierta la pregunta para revelar la fotografía.'
                      : `Acierta ${targetStreak} preguntas para revelar la fotografía.`}
                  </p>
                </div>
              </div>
            </>
          )}

          {showFlash && (
            <div className="pointer-events-none absolute inset-0 bg-white animate-shutter-flash z-20" />
          )}
        </div>
      </div>

      {/* Right Column: Minimalist White Trivia Card */}
      <div className="w-full lg:flex-1 flex flex-col">
        <div className="flex-1 rounded-2xl border border-[#E6E6EC] bg-[#FFFFFF] shadow-xs p-5 sm:p-7 flex flex-col justify-between gap-6">
          <div className="space-y-6">
            {/* Unboxed Metadata + Locked/Unlocked Streak Info */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFEFF4] pb-4">
              <div className="flex items-center gap-2 text-xs text-[#636370] tabular-nums">
                <span className="font-semibold text-[#ED1B3E]">{question.category}</span>
                <span aria-hidden="true">·</span>
                <span>{TRIVIA_BANK.length.toLocaleString('es-ES')} preguntas</span>
              </div>

              {lockedMode ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#636370] tabular-nums">
                  <Lock className="w-3.5 h-3.5 text-[#ED1B3E]" />
                  <span>
                    {targetStreak === 1 ? '1 pregunta por foto' : '3 preguntas por foto'}
                  </span>
                </span>
              ) : (
                <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F4F4F6]">
                  {([1, 3] as TriviaQuestionCount[]).map((count) => (
                    <button
                      key={count}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        onChangeDefaultTargetStreak?.(count);
                        resetGame(count);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold tabular-nums transition-colors cursor-pointer whitespace-nowrap ${
                        targetStreak === count
                          ? 'bg-[#ED1B3E] text-[#FFFFFF] shadow-2xs'
                          : 'text-[#636370] hover:text-[#18181B]'
                      }`}
                    >
                      {count === 1 ? '1 pregunta' : '3 preguntas'}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Clean Table-Readable Question */}
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-[#18181B] leading-snug text-balance">
                {question.question}
              </h2>
            </div>

            {/* 4 Clean High-Contrast Options */}
            <div className="grid grid-cols-1 gap-3">
              {question.options.map((opt, idx) => {
                const isChosen = selectedIdx === idx;
                const isAnswer = idx === question.answerIndex;

                let buttonStyle =
                  'border-[#E6E6EC] bg-[#FFFFFF] text-[#18181B] hover:border-[#ED1B3E]/45 hover:bg-[#FFF5F7]';
                if (isAnswered) {
                  if (isAnswer) {
                    buttonStyle = 'border-[#16A34A] bg-[#F0FDF4] text-[#14532D]';
                  } else if (isChosen) {
                    buttonStyle = 'border-[#ED1B3E] bg-[#FFF1F3] text-[#9F1239]';
                  } else {
                    buttonStyle = 'border-[#EFEFF4] bg-[#FAFAFB] text-[#9494A0]';
                  }
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={isAnswered || solved}
                    onClick={() => handleSelectOption(idx)}
                    className={`w-full min-h-[54px] text-left px-4 py-3.5 rounded-xl border flex items-center justify-between gap-3 transition-colors duration-150 cursor-pointer disabled:cursor-default focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ED1B3E]/40 ${buttonStyle}`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span
                        className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-mono font-semibold shrink-0 ${
                          isAnswered && isAnswer
                            ? 'bg-[#16A34A] text-[#FFFFFF]'
                            : isAnswered && isChosen && !isAnswer
                            ? 'bg-[#ED1B3E] text-[#FFFFFF]'
                            : 'bg-[#F4F4F6] text-[#636370]'
                        }`}
                      >
                        {LETTERS[idx]}
                      </span>
                      <span className="text-[15px] sm:text-base font-medium leading-snug">
                        {opt}
                      </span>
                    </div>

                    {isAnswered && isAnswer && (
                      <CheckCircle2 className="w-5 h-5 text-[#16A34A] shrink-0" />
                    )}
                    {isAnswered && isChosen && !isAnswer && (
                      <XCircle className="w-5 h-5 text-[#ED1B3E] shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Feedback & Controls */}
          {!solved && (
            <div className="pt-4 border-t border-[#EFEFF4] flex flex-wrap items-center justify-between gap-3">
              {isAnswered ? (
                <>
                  <p
                    className={`text-sm font-medium ${
                      isCorrect ? 'text-[#15803D]' : 'text-[#ED1B3E]'
                    }`}
                  >
                    {isCorrect
                      ? `Correcto (+1 pto · ${correctCount}/${targetStreak}).`
                      : `Incorrecto (-2 pts). Respuesta: ${question.options[question.answerIndex]}.`}
                  </p>
                  <button
                    type="button"
                    onClick={loadAnotherQuestion}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#ED1B3E] text-xs font-semibold text-[#FFFFFF] hover:bg-[#D41434] transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    <span>Siguiente pregunta</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </>
              ) : (
                <span className="text-xs text-[#636370]">
                  Responde la pregunta para continuar · Elige una opción o pulsa A–D / 1–4
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
