import React, { useState, useEffect, useRef } from 'react';
import { Curriculum, LearningState, Question } from '../types';
import { gradeWrittenAnswer } from '../services/geminiService';
import { CheckCircle2, XCircle, ChevronRight, Eye, Info, BrainCircuit, BookOpen, PenTool, Loader2 } from 'lucide-react';

interface LearningSessionProps {
  curriculum: Curriculum;
  apiKey: string;
  initialState?: LearningState;
  onComplete: (finalState: LearningState) => void;
  onProgress: (currentState: LearningState) => void;
}

const LearningSession: React.FC<LearningSessionProps> = ({ curriculum, apiKey, initialState, onComplete, onProgress }) => {
  const [currentIndex, setCurrentIndex] = useState(initialState?.currentQuestionIndex || 0);
  const [answers, setAnswers] = useState<Record<string, string | number>>(initialState?.answers || {});
  const [results, setResults] = useState<Record<string, boolean>>(initialState?.results || {});
  const [times, setTimes] = useState<Record<string, number>>(initialState?.times || {});
  
  // UI State
  const [showInstruction, setShowInstruction] = useState(false);
  const [textInput, setTextInput] = useState("");
  const [isGrading, setIsGrading] = useState(false);
  const [feedbackData, setFeedbackData] = useState<{correct: boolean, feedback: string} | null>(null);

  // Time tracking ref
  const startTimeRef = useRef<number>(Date.now());

  const question = curriculum.questions[currentIndex];
  // Safe access to concept
  const concept = question ? curriculum.concepts.find(c => c.id === question.conceptId) : undefined;
  
  const totalQuestions = curriculum.questions.length;
  const progressPercent = ((currentIndex) / totalQuestions) * 100;
  const isLastQuestion = currentIndex === totalQuestions - 1;

  // Reset timer and UI on question change
  useEffect(() => {
    if (question) {
      startTimeRef.current = Date.now(); // Reset timer for new question
      
      if (question.type === 'short_answer') {
        const saved = answers[question.id];
        if (typeof saved === 'string') setTextInput(saved);
        else setTextInput("");
      }
      setFeedbackData(null);
      setShowInstruction(false);
    }
  }, [currentIndex, question]);

  // Auto-save effect
  useEffect(() => {
    const score = Object.values(results).filter(Boolean).length;
    onProgress({
      currentQuestionIndex: currentIndex,
      answers,
      results,
      times,
      score
    });
  }, [currentIndex, answers, results, times]);

  const recordTime = () => {
    // Only record time if not already recorded
    if (times[question.id] === undefined) {
      const duration = Date.now() - startTimeRef.current;
      setTimes(prev => ({ ...prev, [question.id]: duration }));
    }
  };

  const handleMultipleChoice = (optionIndex: number) => {
    if (results[question.id] !== undefined) return; // Already answered
    
    recordTime();
    const isCorrect = optionIndex === question.correctOptionIndex;
    setAnswers(prev => ({ ...prev, [question.id]: optionIndex }));
    setResults(prev => ({ ...prev, [question.id]: isCorrect }));
  };

  const handleWrittenSubmit = async () => {
    if (!textInput.trim() || isGrading || results[question.id] !== undefined) return;

    setIsGrading(true);
    recordTime();
    
    try {
      const grade = await gradeWrittenAnswer(apiKey, textInput, question);
      setAnswers(prev => ({ ...prev, [question.id]: textInput }));
      setResults(prev => ({ ...prev, [question.id]: grade.correct }));
      setFeedbackData(grade);
    } catch (e) {
      alert("Error grading answer. Please try again.");
    } finally {
      setIsGrading(false);
    }
  };

  const handleNext = () => {
    if (!isLastQuestion) {
      setCurrentIndex(prev => prev + 1);
    } else {
      const score = Object.values(results).filter(Boolean).length;
      onComplete({
        currentQuestionIndex: currentIndex,
        answers,
        results,
        times,
        score
      });
    }
  };

  // Guard clause against empty curriculum or invalid index
  if (!question || !concept) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center">
        <Info className="w-12 h-12 text-slate-400 mb-4" />
        <h3 className="text-xl font-bold text-slate-700">No Content Available</h3>
        <p className="text-slate-500 mt-2">The session content could not be loaded.</p>
        <button 
           onClick={() => window.location.reload()} 
           className="mt-6 text-indigo-600 font-medium hover:underline"
        >
          Reload Application
        </button>
      </div>
    );
  }

  const isAnswered = results[question.id] !== undefined;
  const isCorrect = results[question.id] === true;
  
  // Use feedback from AI for written, or static explanation for MC
  const feedbackText = feedbackData?.feedback || question.explanation;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      
      {/* Header */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-lg ${curriculum.phase === 'learning' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'}`}>
            {curriculum.phase === 'learning' ? <BookOpen className="w-5 h-5" /> : <BrainCircuit className="w-5 h-5" />}
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-900 uppercase tracking-wide">
              {curriculum.phase === 'learning' ? 'Phase 1: Learning' : 'Phase 2: Adaptive Study'}
            </h2>
            <p className="text-xs text-slate-500">{concept.title}</p>
          </div>
        </div>
        <div className="text-right">
          <span className="text-sm font-bold text-slate-700">{currentIndex + 1} / {totalQuestions}</span>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-slate-200 rounded-full h-2.5 overflow-hidden">
        <div 
          className={`h-2.5 rounded-full transition-all duration-500 ${curriculum.phase === 'learning' ? 'bg-blue-600' : 'bg-purple-600'}`} 
          style={{ width: `${progressPercent}%` }}
        ></div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Question Area */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white p-8 rounded-2xl shadow-lg border border-slate-100">
            <h3 className="text-xl font-medium text-slate-800 mb-6 leading-relaxed">
              {question.text}
            </h3>

            {/* Multiple Choice Options */}
            {question.type === 'multiple_choice' && question.options && (
              <div className="space-y-3">
                {question.options.map((option, idx) => {
                  let btnClass = "w-full p-4 text-left rounded-xl border-2 transition-all duration-200 flex justify-between items-center ";
                  const selectedIdx = answers[question.id] as number;
                  
                  if (isAnswered) {
                    if (idx === question.correctOptionIndex) {
                      btnClass += "bg-emerald-50 border-emerald-500 text-emerald-800";
                    } else if (selectedIdx === idx) {
                      btnClass += "bg-red-50 border-red-500 text-red-800";
                    } else {
                      btnClass += "bg-slate-50 border-slate-100 text-slate-400 opacity-60";
                    }
                  } else {
                    btnClass += "bg-white border-slate-200 hover:border-indigo-400 hover:bg-slate-50 text-slate-700";
                  }

                  return (
                    <button
                      key={idx}
                      onClick={() => handleMultipleChoice(idx)}
                      disabled={isAnswered}
                      className={btnClass}
                    >
                      <span className="font-medium">{option}</span>
                      {isAnswered && idx === question.correctOptionIndex && <CheckCircle2 className="w-5 h-5 text-emerald-600" />}
                      {isAnswered && idx !== question.correctOptionIndex && selectedIdx === idx && <XCircle className="w-5 h-5 text-red-600" />}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Written Answer Input */}
            {question.type === 'short_answer' && (
              <div className="space-y-4">
                <textarea
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  disabled={isAnswered || isGrading}
                  placeholder="Type your answer here..."
                  className="w-full p-4 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-slate-800 bg-white"
                  rows={4}
                />
                {!isAnswered && (
                  <button
                    onClick={handleWrittenSubmit}
                    disabled={!textInput.trim() || isGrading}
                    className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-semibold py-3 rounded-xl transition flex items-center justify-center gap-2"
                  >
                    {isGrading ? <Loader2 className="w-5 h-5 animate-spin" /> : <PenTool className="w-5 h-5" />}
                    {isGrading ? "Grading..." : "Submit Answer"}
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Feedback Section */}
          {isAnswered && (
            <div className={`p-6 rounded-xl border ${isCorrect ? 'bg-emerald-50 border-emerald-200' : 'bg-amber-50 border-amber-200'} animate-in fade-in slide-in-from-bottom-4 duration-300`}>
              <div className="flex items-start gap-3">
                <div className="mt-1">
                  {isCorrect ? <CheckCircle2 className="w-6 h-6 text-emerald-600" /> : <Info className="w-6 h-6 text-amber-600" />}
                </div>
                <div>
                  <h4 className={`font-bold ${isCorrect ? 'text-emerald-800' : 'text-amber-800'}`}>
                    {isCorrect ? "Correct!" : "Needs Improvement"}
                  </h4>
                  <p className={`mt-1 text-sm ${isCorrect ? 'text-emerald-700' : 'text-amber-800'} leading-relaxed`}>
                    {feedbackText}
                  </p>
                </div>
              </div>
              <div className="mt-4 flex justify-end">
                <button
                  onClick={handleNext}
                  className="bg-slate-900 hover:bg-slate-800 text-white px-6 py-2.5 rounded-lg font-semibold flex items-center gap-2 transition"
                >
                  {isLastQuestion ? (curriculum.phase === 'learning' ? 'Start Study Phase' : 'View Summary') : 'Next Question'} 
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Sidebar Info */}
        <div className="space-y-4">
          <div className="bg-white rounded-xl shadow-md border border-slate-100 overflow-hidden">
            <button
              onClick={() => setShowInstruction(!showInstruction)}
              className="w-full flex items-center justify-between p-4 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition"
            >
              <span className="font-semibold flex items-center gap-2">
                <BookOpen className="w-4 h-4" /> Concept Guide
              </span>
              <Eye className={`w-4 h-4 transition-transform ${showInstruction ? 'rotate-180' : ''}`} />
            </button>
            
            {showInstruction && (
              <div className="p-5 text-sm text-slate-600 bg-white leading-relaxed border-t border-indigo-100">
                <div className="font-medium text-slate-900 mb-2">{concept.title}</div>
                <div className="whitespace-pre-line">{concept.instruction}</div>
              </div>
            )}
            {!showInstruction && (
              <div className="p-4 text-xs text-slate-400 text-center italic">
                Need help? View the concept guide.
              </div>
            )}
          </div>
          
          <div className="bg-slate-900 text-slate-300 p-4 rounded-xl text-xs space-y-2">
             <p className="text-white font-semibold">Current Focus:</p>
             <p>{concept.summary}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LearningSession;
