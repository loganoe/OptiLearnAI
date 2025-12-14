import React from 'react';
import { Curriculum, LearningState } from '../types';
import { Trophy, RefreshCw, BarChart3, CheckCircle } from 'lucide-react';

interface SummaryProps {
  curriculum: Curriculum;
  results: LearningState;
  onRestart: () => void;
}

const Summary: React.FC<SummaryProps> = ({ curriculum, results, onRestart }) => {
  const percentage = Math.round((results.score / curriculum.questions.length) * 100);
  
  // Analyze per concept
  const conceptStats = curriculum.concepts.map(concept => {
    const questions = curriculum.questions.filter(q => q.conceptId === concept.id);
    // Fix: Use the boolean result stored in results.results instead of comparing answers manually
    const correct = questions.filter(q => results.results[q.id] === true).length;
    return {
      ...concept,
      total: questions.length,
      correct,
      pct: questions.length > 0 ? Math.round((correct / questions.length) * 100) : 0
    };
  });

  return (
    <div className="max-w-2xl mx-auto space-y-8 animate-in fade-in duration-700">
      <div className="text-center space-y-4">
        <div className="inline-flex items-center justify-center w-24 h-24 bg-gradient-to-br from-yellow-100 to-amber-200 rounded-full shadow-lg mb-4">
          <Trophy className="w-12 h-12 text-amber-600" />
        </div>
        <h1 className="text-4xl font-bold text-slate-900">Session Complete!</h1>
        <p className="text-slate-500 text-lg">You've finished "{curriculum.title}"</p>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 text-center">
          <div className="text-sm text-slate-400 font-medium mb-1">Score</div>
          <div className="text-3xl font-bold text-indigo-600">{percentage}%</div>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 text-center">
          <div className="text-sm text-slate-400 font-medium mb-1">Correct</div>
          <div className="text-3xl font-bold text-emerald-600">{results.score}</div>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 text-center">
          <div className="text-sm text-slate-400 font-medium mb-1">Questions</div>
          <div className="text-3xl font-bold text-slate-700">{curriculum.questions.length}</div>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="p-4 bg-slate-50 border-b border-slate-100 flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-slate-500" />
          <h3 className="font-semibold text-slate-700">Concept Breakdown</h3>
        </div>
        <div className="divide-y divide-slate-100">
          {conceptStats.map((stat) => (
            <div key={stat.id} className="p-4 flex items-center justify-between">
              <div>
                <p className="font-medium text-slate-800">{stat.title}</p>
                <p className="text-xs text-slate-400">{stat.summary}</p>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <span className={`font-bold ${stat.pct >= 80 ? 'text-emerald-600' : stat.pct >= 50 ? 'text-amber-600' : 'text-red-500'}`}>
                    {stat.pct}%
                  </span>
                  <p className="text-xs text-slate-400">{stat.correct}/{stat.total}</p>
                </div>
                {stat.pct >= 80 && <CheckCircle className="w-5 h-5 text-emerald-500" />}
              </div>
            </div>
          ))}
        </div>
      </div>

      <button
        onClick={onRestart}
        className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-4 rounded-xl shadow-lg transition flex items-center justify-center gap-2"
      >
        <RefreshCw className="w-5 h-5" /> Start New Session
      </button>
    </div>
  );
};

export default Summary;