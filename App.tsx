import React, { useState } from 'react';
import { AppStatus, AppConfig, Curriculum, LearningState } from './types';
import { ConceptPerformance } from './services/geminiService';
import SetupForm from './components/SetupForm';
import LearningSession from './components/LearningSession';
import Summary from './components/Summary';
import { generateLearningCurriculum, generateStudyCurriculum } from './services/geminiService';
import { Loader2, Sparkles, BookOpen, BrainCircuit } from 'lucide-react';

const App: React.FC = () => {
  const [status, setStatus] = useState<AppStatus>('setup');
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [curriculum, setCurriculum] = useState<Curriculum | null>(null);
  
  // Phase 1 Results
  const [phase1Results, setPhase1Results] = useState<Record<string, boolean>>({});
  const [phase1Times, setPhase1Times] = useState<Record<string, number>>({});
  
  // Current Phase State
  const [learningState, setLearningState] = useState<LearningState | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleStart = async (newConfig: AppConfig) => {
    setConfig(newConfig);
    setStatus('generating_learning');
    setErrorMsg(null);
    try {
      const data = await generateLearningCurriculum(newConfig);
      setCurriculum(data);
      setStatus('learning_phase');
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "Something went wrong.");
      setStatus('error');
    }
  };

  const handleProgress = (currentState: LearningState) => {
    setLearningState(currentState);
  };

  const handlePhaseComplete = async (finalState: LearningState) => {
    if (status === 'learning_phase') {
      // Transition to Study Phase Generation
      setPhase1Results(finalState.results);
      setPhase1Times(finalState.times);
      setStatus('generating_study');
      
      try {
        if (!config || !curriculum) throw new Error("State missing");

        // Prepare Performance Stats
        const conceptStats: Record<string, { correct: number; total: number; totalTime: number }> = {};
        
        curriculum.questions.forEach(q => {
          if (!conceptStats[q.conceptId]) {
            conceptStats[q.conceptId] = { correct: 0, total: 0, totalTime: 0 };
          }
          
          conceptStats[q.conceptId].total++;
          if (finalState.results[q.id]) {
            conceptStats[q.conceptId].correct++;
          }
          // Add time (milliseconds -> seconds)
          const time = finalState.times[q.id] || 0;
          conceptStats[q.conceptId].totalTime += (time / 1000);
        });
        
        // Normalize for AI
        const normalizedPerf: Record<string, ConceptPerformance> = {};
        Object.keys(conceptStats).forEach(cId => {
          const stat = conceptStats[cId];
          normalizedPerf[cId] = {
            accuracy: stat.total > 0 ? stat.correct / stat.total : 0,
            avgTime: stat.total > 0 ? stat.totalTime / stat.total : 0
          };
        });

        const studyCurriculum = await generateStudyCurriculum(config, curriculum.concepts, normalizedPerf);
        setCurriculum(studyCurriculum);
        setLearningState(null); // Reset for new phase
        setStatus('study_phase');
      } catch (err: any) {
        console.error("Study Generation Error:", err);
        setErrorMsg("Failed to generate study plan. Please try again.");
        setStatus('error');
      }

    } else {
      // Finished Study Phase -> Summary
      setLearningState(finalState);
      setStatus('summary');
    }
  };

  const handleRestart = () => {
    setCurriculum(null);
    setLearningState(null);
    setPhase1Results({});
    setPhase1Times({});
    setStatus('setup');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-indigo-100">
      {/* Navbar */}
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center gap-2 cursor-pointer" onClick={handleRestart}>
              <div className="bg-indigo-600 p-1.5 rounded-lg">
                <Sparkles className="h-6 w-6 text-white" />
              </div>
              <span className="font-bold text-xl tracking-tight text-slate-800">OptiLearn AI</span>
            </div>
            <div className="flex items-center gap-3">
              {status === 'learning_phase' && (
                <span className="text-xs font-bold px-3 py-1 bg-blue-100 text-blue-700 rounded-full flex items-center gap-1">
                  <BookOpen className="w-3 h-3" /> Phase 1: Learning
                </span>
              )}
              {status === 'study_phase' && (
                <span className="text-xs font-bold px-3 py-1 bg-purple-100 text-purple-700 rounded-full flex items-center gap-1">
                  <BrainCircuit className="w-3 h-3" /> Phase 2: Study Drill
                </span>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {status === 'setup' && (
          <div className="animate-in fade-in duration-500">
            <SetupForm onStart={handleStart} />
          </div>
        )}

        {(status === 'generating_learning' || status === 'generating_study') && (
          <div className="flex flex-col items-center justify-center py-20 animate-in fade-in duration-500">
            <div className="relative">
              <div className={`absolute inset-0 rounded-full blur-xl opacity-50 animate-pulse ${status === 'generating_learning' ? 'bg-blue-200' : 'bg-purple-200'}`}></div>
              <Loader2 className={`w-16 h-16 animate-spin relative z-10 ${status === 'generating_learning' ? 'text-blue-600' : 'text-purple-600'}`} />
            </div>
            <h2 className="mt-8 text-2xl font-semibold text-slate-800">
              {status === 'generating_learning' ? "Building Learning Phase..." : "Analyzing & Building Study Plan..."}
            </h2>
            <p className="text-slate-500 mt-2 text-center max-w-md">
              {status === 'generating_learning' 
                ? "Structuring core concepts and introductory questions." 
                : "Identifying weak points (accuracy) and hesitation (speed) to create a targeted drill."}
            </p>
          </div>
        )}

        {status === 'error' && (
          <div className="max-w-md mx-auto text-center py-12">
            <div className="bg-red-50 text-red-700 p-6 rounded-xl border border-red-200">
              <h3 className="font-bold text-lg mb-2">Generation Failed</h3>
              <p className="mb-4">{errorMsg}</p>
              <button 
                onClick={() => setStatus('setup')}
                className="bg-white border border-red-300 text-red-700 px-4 py-2 rounded-lg hover:bg-red-50 transition"
              >
                Try Again
              </button>
            </div>
          </div>
        )}

        {(status === 'learning_phase' || status === 'study_phase') && curriculum && (
          <LearningSession 
            key={curriculum.phase} // Force remount on phase change
            curriculum={curriculum} 
            apiKey={config.apiKey}
            initialState={learningState || undefined}
            onProgress={handleProgress}
            onComplete={handlePhaseComplete} 
          />
        )}

        {status === 'summary' && curriculum && learningState && (
          <Summary curriculum={curriculum} results={learningState} onRestart={handleRestart} />
        )}
      </main>
    </div>
  );
};

export default App;
