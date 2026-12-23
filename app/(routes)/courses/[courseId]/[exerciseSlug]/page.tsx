import { notFound } from 'next/navigation';
import PlayGround from './_components/PlayGround';
import { prisma } from '@/lib/prisma';
import { GoogleGenAI } from '@google/genai';

interface PageProps {
  params: Promise<{ courseId: string; exerciseSlug: string }>;
}

async function generateWithFallback(ai: GoogleGenAI, prompt: string) {
  const models = ['gemini-3.8-flash', 'gemini-3.8-flash-lite', 'gemini-3.5-flash'];

  for (const model of models) {
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        console.log(`[AI] Trying ${model} (attempt ${attempt})...`);
        return await ai.models.generateContent({
          model,
          contents: prompt,
          config: { responseMimeType: 'application/json' },
        });
      } catch (err: any) {
        const status = err?.status || err?.error?.code;
        if (status === 404) break;

        const isTransient = status === 503 || status === 429;
        if (!isTransient || (model === models[models.length - 1] && attempt === 3)) {
          throw err;
        }
        await new Promise((res) => setTimeout(res, 1500 * attempt));
      }
    }
  }

  throw new Error('All Gemini fallback models failed.');
}

function normalizeStarterCode(
  rawStarterCode: unknown,
  courseLabel: string
): Record<string, string> {
  if (!rawStarterCode || typeof rawStarterCode !== 'object') {
    return /html/i.test(courseLabel)
      ? {
          '/index.html':
            '<!DOCTYPE html>\n<html>\n  <body style="background:#09090b;color:#e2e8f0;padding:16px;">\n    \n  </body>\n</html>',
        }
      : {
          '/App.jsx':
            'export default function App() {\n  return (\n    <div className="p-4">\n      \n    </div>\n  );\n}',
        };
  }

  const isHtmlCourse = /html/i.test(courseLabel);
  const normalized: Record<string, string> = {};

  for (const [key, value] of Object.entries(rawStarterCode as Record<string, unknown>)) {
    if (typeof value !== 'string') continue;
    const cleanKey = key.startsWith('/') ? key : `/${key}`;

    if (isHtmlCourse && cleanKey === '/App.jsx' && !value.includes('export default')) {
      normalized['/index.html'] = value;
    } else {
      normalized[cleanKey] = value;
    }
  }

  return normalized;
}

const ExercisePlayGround = async ({ params }: PageProps) => {
  const { courseId, exerciseSlug } = await params;

  const course = await prisma.courses.findUnique({
    where: { courseId },
    include: { courseChapters: true },
  });

  if (!course) return notFound();

  let targetChapter = null;
  let targetExercise = null;

  for (const chapter of course.courseChapters) {
    const exercises = Array.isArray(chapter.exercises) ? chapter.exercises : [];
    const found = exercises.find((exercise: any) => exercise.slug === exerciseSlug);

    if (found) {
      targetChapter = chapter;
      targetExercise = found;
      break;
    }
  }

  if (!targetExercise || !targetChapter) return notFound();

  let exerciseContent = await prisma.exericiseContent.findUnique({
    where: { exerciseSlug },
  });

  if (!exerciseContent) {
    const ai = new GoogleGenAI({ apiKey: process.env.GOOGLE_GEMINI_API_KEY });
    const chapterExercises = Array.isArray(targetChapter.exercises)
      ? targetChapter.exercises
      : [];
    const courseRecord = course as Record<string, unknown>;
    const courseContext =
      typeof courseRecord.title === 'string' && courseRecord.title.trim()
        ? courseRecord.title
        : typeof courseRecord.name === 'string' && courseRecord.name.trim()
          ? courseRecord.name
          : courseId;

    const prompt = `
      You are an expert technical curriculum designer and gamified learning engine.
      Course: "${courseContext}"
      Chapter: "${targetChapter.name}"

      Generate detailed content for the following array of exercises belonging to this chapter:
      ${JSON.stringify(chapterExercises, null, 2)}

      File & Template Rules:
      - Match "starterCode" file keys and syntax to the course and exercise type:
        * For HTML or static web exercises, use "/index.html" with clean HTML styled for a dark #09090b background with #e2e8f0 text.
        * For React or JSX exercises, use "/App.jsx" exporting a default component.
        * For vanilla JS or CSS exercises, use clear paths like "/index.js", "/styles.css", or "/index.html".
      - Keep "content", "task", and "hint" formatted as HTML inside <body style="color: #e2e8f0; ..."> tags with no background fill, wrapping code terms in <code> tags and links in #38bdf8.

      Return the result strictly as a valid JSON array of objects matching this exact schema for each exercise:
      [
        {
          "exerciseSlug": "exact slug provided",
          "content": "<body style=\"color: #e2e8f0; line-height: 1.6;\"><p>Detailed game-like explanation, minimum 12 lines, valid HTML tags, inline CSS, dark theme, no background, wrapping code terms in <code> tags, links using #38bdf8.</p></body>",
          "task": "<body style=\"color: #e2e8f0;\"><p>Clear task description in HTML body tags.</p></body>",
          "hint": "<body style=\"color: #e2e8f0;\"><p>Helpful hint in HTML body tags.</p></body>",
          "starterCode": {
            "/index.html": "Properly indented default starter code matching the course and exercise."
          },
          "regex": "A valid regex string to validate user code",
          "output": "Expected output description",
          "hintXp": 45
        }
      ]
      Strict Rules: Return ONLY raw JSON array. No markdown backticks.
    `;

    try {
      const response = await generateWithFallback(ai, prompt);
      const cleanJson = (response.text || '[]')
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/```\s*$/, '')
        .trim();

      const generatedList = JSON.parse(cleanJson);

      for (const generatedItem of generatedList) {
        const normalizedItem = {
          ...generatedItem,
          starterCode: normalizeStarterCode(
            generatedItem.starterCode,
            `${courseContext} ${targetChapter.name}`
          ),
        };

        const savedRecord = await prisma.exericiseContent.upsert({
          where: {
            exerciseSlug: normalizedItem.exerciseSlug,
          },
          update: {
            chapterId: targetChapter.chapterId,
            content: normalizedItem,
          },
          create: {
            courseId: courseId,
            chapterId: targetChapter.chapterId,
            exerciseSlug: normalizedItem.exerciseSlug,
            content: normalizedItem,
          },
        });

        if (normalizedItem.exerciseSlug === exerciseSlug) {
          exerciseContent = savedRecord;
        }
      }
    } catch (error) {
      console.error('Failed to generate and cache chapter exercises:', error);
    }
  }

  return <PlayGround content={exerciseContent} />;
};

export default ExercisePlayGround;


