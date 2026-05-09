import { GoogleGenAI, Type, Schema } from "@google/genai";
import { AppConfig, Curriculum, Concept, Question } from "../types";

// --- Schemas ---

const conceptSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    id: { type: Type.STRING },
    title: { type: Type.STRING },
    instruction: { type: Type.STRING },
    summary: { type: Type.STRING },
  },
  required: ["id", "title", "instruction", "summary"],
};

const questionSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    id: { type: Type.STRING },
    conceptId: { type: Type.STRING },
    type: { type: Type.STRING, enum: ["multiple_choice", "short_answer"] },
    text: { type: Type.STRING },
    options: { type: Type.ARRAY, items: { type: Type.STRING } },
    correctOptionIndex: { type: Type.INTEGER },
    correctAnswerText: { type: Type.STRING, description: "The ideal short answer for grading reference." },
    explanation: { type: Type.STRING },
  },
  required: ["id", "conceptId", "type", "text", "explanation"],
};

const learningCurriculumSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    concepts: { type: Type.ARRAY, items: conceptSchema },
    questions: { type: Type.ARRAY, items: questionSchema },
  },
  required: ["title", "concepts", "questions"],
};

const studyCurriculumSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    questions: { 
      type: Type.ARRAY, 
      items: questionSchema,
      description: "Must contain at least 3 questions." 
    },
  },
  required: ["questions"],
};

const gradingSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    correct: { type: Type.BOOLEAN },
    feedback: { type: Type.STRING },
  },
  required: ["correct", "feedback"],
};

// --- Generators ---

const getClient = (apiKey: string) => {
  if (!apiKey.trim()) throw new Error("API Key is missing.");
  return new GoogleGenAI({ apiKey });
};

export const generateLearningCurriculum = async (config: AppConfig): Promise<Curriculum> => {
  const ai = getClient(config.apiKey);
  
  let systemPrompt = `You are an expert tutor creating a "Learning Phase" curriculum.
  Goal: Introduce concepts sequentially.
  Config: Difficulty: ${config.difficulty}, Calculator: ${config.allowCalculator ? "Yes" : "No"}.
  If the difficulty is easy, use mostly multiple chocie. 
  If the difficulty is intermediate, use a mix of multiple choice and short answer. 
  If the difficulty is advanced or expert, use primarily short answer. 
  
  Instructions:
  1. Identify ${config.isAutoMode ? "key concepts suitable for the time limit" : config.conceptCount + " concepts"}.
  2. For EACH concept, generate ${config.isAutoMode ? "2-3" : config.questionsPerConcept} questions to teach the mechanics.
  3. Questions MUST be grouped by concept (e.g., Q1-Q3 for Concept A, Q4-Q6 for Concept B).
  `;

  const userMessage = config.topicPrompt 
    ? `Topic: ${config.topicPrompt}` 
    : "Generate a curriculum from the file.";

  const contents: any[] = [{ text: userMessage }];
  if (config.fileData && config.fileMimeType) {
    contents.push({ inlineData: { mimeType: config.fileMimeType, data: config.fileData } });
  }

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: [{ parts: contents }],
    config: {
      systemInstruction: systemPrompt,
      responseMimeType: "application/json",
      responseSchema: learningCurriculumSchema,
      temperature: 0.3,
    }
  });

  const data = JSON.parse(response.text!) as Curriculum;
  data.phase = 'learning';
  return data;
};

export interface ConceptPerformance {
  accuracy: number; // 0 to 1
  avgTime: number; // seconds
}

export const generateStudyCurriculum = async (
  config: AppConfig, 
  concepts: Concept[], 
  conceptPerf: Record<string, ConceptPerformance>
): Promise<Curriculum> => {
  const ai = getClient(config.apiKey);

  // Explicitly list IDs in the prompt to ensure mapping
  const perfSummary = concepts.map(c => {
    const perf = conceptPerf[c.id] || { accuracy: 0, avgTime: 0 };
    return `- Concept ID: "${c.id}"
      Title: "${c.title}"
      Performance: Accuracy ${Math.round(perf.accuracy * 100)}%, Avg Time ${Math.round(perf.avgTime)}s`;
  }).join("\n");

  let systemPrompt = `You are creating a "Study Phase" (Phase 2) for the user.
  Config: Difficulty: ${config.difficulty}, Calculator: ${config.allowCalculator ? "Yes" : "No"}.
  
  EXISTING CONCEPTS & PERFORMANCE:
  ${perfSummary}

  ANALYSIS & GENERATION LOGIC:
  1. **Low Accuracy (< 95%)**: The user is struggling. Generate fundamental drills to fix mistakes.
  2. **100% Accuracy, Slow Time**: The user gets it right but is slow. Generate drills to improve speed/fluency.
  3. **100% Accuracy, Fast Time**: The user has mastered this. Generate fewer questions, but make them ADVANCED CHALLENGES (Synthesis/Application).
  
  Make these questions more difficult than before.

  INSTRUCTIONS:
  1. Generate a large batch of questions based on the logic above.
  2. Mix Question Types: Use 'multiple_choice' and 'short_answer' types. Use mainly 'short_answer' to improve user engagement and learning. 
  3. The order should be interleaved (mixed topics), not sequential.
  4. CRITICAL: For each question, you MUST use the exact "Concept ID" listed above in the "conceptId" field. Do not invent new IDs.
  5. You MUST return a JSON object with a non-empty "questions" array, even if performance was perfect.
  `;

  const contents: any[] = [{ text: `Generate study questions for topic: ${config.topicPrompt}` }];
  if (config.fileData && config.fileMimeType) {
    contents.push({ inlineData: { mimeType: config.fileMimeType, data: config.fileData } });
  }

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: [{ parts: contents }],
    config: {
      systemInstruction: systemPrompt,
      responseMimeType: "application/json",
      responseSchema: studyCurriculumSchema,
      temperature: 0.4,
    }
  });

  const text = response.text;
  if (!text) throw new Error("AI returned empty response for study phase.");
  
  const data = JSON.parse(text);
  if (!data.questions || data.questions.length === 0) {
    throw new Error("AI generated no questions for study phase.");
  }

  return {
    title: "Adaptive Study Session",
    phase: 'study',
    concepts: concepts, // Reuse existing concepts
    questions: data.questions
  };
};

export const gradeWrittenAnswer = async (
  apiKey: string,
  userAnswer: string, 
  question: Question
): Promise<{ correct: boolean; feedback: string }> => {
  const ai = getClient(apiKey);

  const prompt = `
  Question: ${question.text}
  Correct Answer / Key: ${question.correctAnswerText || question.explanation}
  User Answer: "${userAnswer}"
  
  Task: Grade the user's answer. 
  - Ignore minor typos, capitalization, or formatting differences.
  - If the user answer captures the core correctness, mark it true.
  - Provide short, encouraging feedback explaining why it is right or wrong.
  `;

  const response = await ai.models.generateContent({
    model: "gemini-flash-lite-latest", 
    contents: [{ parts: [{ text: prompt }] }],
    config: {
      responseMimeType: "application/json",
      responseSchema: gradingSchema,
    }
  });

  return JSON.parse(response.text!);
};
