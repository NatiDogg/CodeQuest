export type ExerciseTrack = 'python' | 'html' | 'css' | 'react' | 'javascript'

export interface ValidateExerciseInput {
  track: ExerciseTrack
  code: string
  regexPattern?: string
  expectedOutput?: string
  actualOutput?: string
  hasRuntimeError?: boolean
}

export interface ValidationResult {
  passed: boolean
  reason?: string
}

export function detectExerciseTrack(
  filePaths: string[],
  exerciseSlug = '',
  starterContent = ''
): ExerciseTrack {
  const combined = `${exerciseSlug} ${starterContent}`

  if (
    filePaths.some((p) => p.endsWith('.py')) ||
    /\bprint\s*\(/m.test(combined) ||
    /python/i.test(exerciseSlug)
  ) {
    return 'python'
  }
  if (filePaths.some((p) => p.endsWith('.css')) || /css/i.test(exerciseSlug)) {
    return 'css'
  }
  if (filePaths.some((p) => p.endsWith('.html')) || /html/i.test(exerciseSlug)) {
    return 'html'
  }
  if (
    filePaths.some((p) => p.endsWith('.jsx') || p.endsWith('.tsx')) ||
    /export default function/m.test(starterContent)
  ) {
    return 'react'
  }

  return 'javascript'
}

function matchesRegex(code: string, regexPattern?: string): boolean {
  if (!regexPattern?.trim()) return true

  try {
    const literalMatch = regexPattern.match(/^\/(.+)\/([gimsuy]*)$/)
    const regex = literalMatch
      ? new RegExp(literalMatch[1], literalMatch[2])
      : new RegExp(regexPattern, 'm')

    return regex.test(code)
  } catch {
    // If Gemini generated a broken regex string, don't block valid user code
    return true
  }
}

function matchesPythonOutput(actualOutput?: string, expectedOutput?: string): boolean {
  if (!expectedOutput?.trim()) return true
  if (!actualOutput) return false

  const cleanedActual = actualOutput
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .join('\n')

  if (!cleanedActual) return false

  const cleanedExpected = expectedOutput.replace(/\r\n/g, '\n').trim()
  if (cleanedActual === cleanedExpected || cleanedActual.includes(cleanedExpected)) {
    return true
  }

  const quotedText = cleanedExpected.match(/['"`]([^'"`]+)['"`]/)?.[1]
  return Boolean(quotedText && cleanedActual.includes(quotedText))
}

export function validateExerciseSolution({
  track,
  code,
  regexPattern,
  expectedOutput,
  actualOutput,
  hasRuntimeError = false,
}: ValidateExerciseInput): ValidationResult {
  if (!code.trim()) {
    return { passed: false, reason: 'Your code is empty.' }
  }

  if (hasRuntimeError) {
    return {
      passed: false,
      reason: 'Your code has an error. Fix it and run your code again.',
    }
  }

  if (track === 'python') {
    if (!actualOutput || actualOutput === 'Initializing Python runtime...') {
      return {
        passed: false,
        reason: 'Click "Run Code" first so we can check your Python output.',
      }
    }

    if (actualOutput.includes('[stderr]') || actualOutput === '(No output)') {
      return {
        passed: false,
        reason: 'Your Python code did not produce the expected output.',
      }
    }

    if (!matchesPythonOutput(actualOutput, expectedOutput)) {
      return {
        passed: false,
        reason: 'Your Python output does not match the expected result yet.',
      }
    }
  }

  if (!matchesRegex(code, regexPattern)) {
    return {
      passed: false,
      reason: 'Your code does not match the task requirements yet.',
    }
  }

  return { passed: true }
}