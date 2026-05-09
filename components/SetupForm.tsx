import React, { useState, useRef } from 'react';
import { AppConfig, Difficulty } from '../types';
import { Upload, Clock, Calculator, Settings2 } from 'lucide-react';

interface SetupFormProps {
  onStart: (config: AppConfig) => void;
}

const SetupForm: React.FC<SetupFormProps> = ({ onStart }) => {
  const [topicPrompt, setTopicPrompt] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [difficulty, setDifficulty] = useState<Difficulty>(Difficulty.Intermediate);
  const [isAutoMode, setIsAutoMode] = useState(true);
  const [timeframeMinutes, setTimeframeMinutes] = useState(20);
  const [conceptCount, setConceptCount] = useState(3);
  const [questionsPerConcept, setQuestionsPerConcept] = useState(4);
  const [allowCalculator, setAllowCalculator] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  
  // File data storage
  const fileDataRef = useRef<string | null>(null);
  const fileMimeRef = useRef<string | null>(null);
  const fileObjRef = useRef<File | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 4 * 1024 * 1024) {
      alert("File is too large. Please select a file under 4MB.");
      return;
    }

    setFileName(file.name);
    fileObjRef.current = file;
    fileMimeRef.current = file.type;

    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      // Remove data URL prefix
      const base64Content = base64String.split(',')[1];
      fileDataRef.current = base64Content;
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!apiKey.trim()) {
      alert("Please enter your Gemini API key.");
      return;
    }
    if (!topicPrompt && !fileName) {
      alert("Please enter a topic or upload a file.");
      return;
    }

    onStart({
      apiKey: apiKey.trim(),
      topicPrompt,
      difficulty,
      isAutoMode,
      timeframeMinutes,
      conceptCount,
      questionsPerConcept,
      allowCalculator,
      file: fileObjRef.current,
      fileData: fileDataRef.current,
      fileMimeType: fileMimeRef.current,
    });
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      
      <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-slate-100">
        <div className="bg-indigo-600 p-6 text-white">
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Settings2 className="w-6 h-6" />
            Setup Learning Session
          </h1>
          <p className="text-indigo-100 mt-1">Configure your personalized AI curriculum.</p>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-8">
          
          {/* Input Section */}
          <div className="space-y-4">
            <label className="block text-sm font-medium text-slate-700">Gemini API Key</label>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="AIza..."
              autoComplete="off"
              className="w-full p-4 bg-white text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition shadow-sm"
            />
            <p className="text-xs text-slate-500">Used only in this browser session to call Gemini.</p>

            <label className="block text-sm font-medium text-slate-700">Topic or Learning Goal</label>
            <textarea
              value={topicPrompt}
              onChange={(e) => setTopicPrompt(e.target.value)}
              placeholder="E.g., Linear Algebra, Photosynthesis, Spanish Conjugations..."
              className="w-full p-4 bg-white text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition shadow-sm"
              rows={3}
            />

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-white text-slate-500">OR UPLOAD MATERIAL</span>
              </div>
            </div>

            <div className="flex items-center justify-center w-full">
              <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-slate-300 border-dashed rounded-lg cursor-pointer bg-slate-50 hover:bg-slate-100 transition group">
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  <Upload className="w-8 h-8 mb-3 text-slate-400 group-hover:text-indigo-500 transition" />
                  <p className="mb-2 text-sm text-slate-500">
                    <span className="font-semibold text-slate-700">Click to upload</span> PDF or Image
                  </p>
                  <p className="text-xs text-slate-500">{fileName ? `Selected: ${fileName}` : "Support PDF, PNG, JPG"}</p>
                </div>
                <input type="file" className="hidden" accept=".pdf,image/*" onChange={handleFileChange} />
              </label>
            </div>
          </div>

          {/* Settings Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Difficulty */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Difficulty Level</label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as Difficulty)}
                className="w-full p-2.5 bg-white text-slate-900 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm"
              >
                {Object.values(Difficulty).map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>

            {/* Calculator */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Tools</label>
              <button
                type="button"
                onClick={() => setAllowCalculator(!allowCalculator)}
                className={`w-full flex items-center justify-center gap-2 p-2.5 rounded-lg border transition shadow-sm ${allowCalculator ? 'bg-emerald-50 border-emerald-500 text-emerald-700' : 'bg-white border-slate-300 text-slate-600'}`}
              >
                <Calculator className="w-4 h-4" />
                {allowCalculator ? "Calculator Allowed" : "No Calculator"}
              </button>
            </div>
          </div>

          {/* Mode Selection */}
          <div className="bg-slate-50 p-4 rounded-xl space-y-4 border border-slate-200">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-slate-700">Curriculum Structure</span>
              <div className="flex bg-white rounded-lg p-1 border border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsAutoMode(true)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition ${isAutoMode ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  Auto (Time)
                </button>
                <button
                  type="button"
                  onClick={() => setIsAutoMode(false)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition ${!isAutoMode ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  Manual
                </button>
              </div>
            </div>

            {isAutoMode ? (
              <div className="space-y-3">
                <div className="flex justify-between text-sm text-slate-600">
                  <span className="flex items-center gap-1"><Clock className="w-4 h-4" /> Session Duration</span>
                  <span className="font-semibold text-slate-900">{timeframeMinutes} min</span>
                </div>
                <input
                  type="range"
                  min="5"
                  max="60"
                  step="5"
                  value={timeframeMinutes}
                  onChange={(e) => setTimeframeMinutes(Number(e.target.value))}
                  className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                />
                <p className="text-xs text-slate-400">AI will optimize question count for this timeframe.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">Concept Count</label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={conceptCount}
                    onChange={(e) => setConceptCount(Number(e.target.value))}
                    className="w-full p-2 bg-white text-slate-900 border border-slate-300 rounded-lg focus:ring-indigo-500 outline-none text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">Qs per Concept</label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={questionsPerConcept}
                    onChange={(e) => setQuestionsPerConcept(Number(e.target.value))}
                    className="w-full p-2 bg-white text-slate-900 border border-slate-300 rounded-lg focus:ring-indigo-500 outline-none text-sm"
                  />
                </div>
              </div>
            )}
          </div>

          <button
            type="submit"
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-4 rounded-xl shadow-lg hover:shadow-xl transform transition hover:-translate-y-0.5 active:translate-y-0"
          >
            Generate Curriculum
          </button>
        </form>
      </div>
    </div>
  );
};

export default SetupForm;
