'use client'

import React, { useEffect, useRef, useState } from 'react'
import {
  SandpackProvider,
  SandpackLayout,
  SandpackCodeEditor,
  SandpackPreview,
  useSandpack,
} from '@codesandbox/sandpack-react'
import { Group, Panel, Separator } from 'react-resizable-panels'
import { GeneratedExerciseData } from './PlayGround'
import { Button } from '@/components/ui/button'

interface CodeEditorProps {
  exerciseData: GeneratedExerciseData;
  exerciseId: string;
  chapterId: string;
 
}

declare global {
  interface Window {
    loadPyodide?: (config?: { indexURL?: string }) => Promise<any>
  }
}

const CodeEditorChildren = ({onCompleteExercise}: {onCompleteExercise: ()=> void}) => {
  const { sandpack } = useSandpack()

  return (
    <div className="shrink-0 flex items-center justify-end gap-4 font-game px-4 py-3 bg-zinc-950 border-t border-zinc-800">
      <Button
        variant="pixel"
        className="cursor-pointer text-xl"
        size="lg"
        onClick={() => sandpack.runSandpack?.()}
      >
        Run Code
      </Button>
      <Button
        variant="pixel"
        size="lg"
        className="bg-[#a3e534] text-zinc-950 cursor-pointer text-xl"
        onClick={onCompleteExercise}
      >
        Mark Completed
      </Button>
    </div>
  )
}

const PythonWorkspace = ({
  exerciseData,
  initialCode,
  onCompleteExercise
}: {
  exerciseData: GeneratedExerciseData
  initialCode: string
  onCompleteExercise?: () => void
}) => {
  const [code, setCode] = useState(initialCode)
  const [output, setOutput] = useState('')
  const [isRunning, setIsRunning] = useState(false)
  const pyodideRef = useRef<any>(null)

  useEffect(() => {
    setCode(initialCode)
    setOutput('')
  }, [exerciseData.exerciseSlug, initialCode])

  const ensurePyodide = async () => {
    if (pyodideRef.current) return pyodideRef.current

    if (!window.loadPyodide) {
      await new Promise<void>((resolve, reject) => {
        const script = document.createElement('script')
        script.src = 'https://cdn.jsdelivr.net/pyodide/v0.27.0/full/pyodide.js'
        script.async = true
        script.onload = () => resolve()
        script.onerror = () => reject(new Error('Failed to load Python runtime'))
        document.head.appendChild(script)
      })
    }

    const pyodide = await window.loadPyodide!({
      indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.27.0/full/',
    })
    pyodideRef.current = pyodide
    return pyodide
  }

  const handleRunPython = async () => {
    setIsRunning(true)
    setOutput('Initializing Python runtime...')
    try {
      const pyodide = await ensurePyodide()
      const logs: string[] = []

      pyodide.setStdout({
        batched: (msg: string) => logs.push(msg),
      })
      pyodide.setStderr({
        batched: (msg: string) => logs.push(`[stderr] ${msg}`),
      })

      await pyodide.runPythonAsync(code)
      setOutput(logs.join('\n') || '(No output)')
    } catch (err: any) {
      setOutput(err?.message || String(err))
    } finally {
      setIsRunning(false)
    }
  }

  return (
    <div className="h-full w-full bg-zinc-950 flex flex-col">
      <div className="flex-1 min-h-0">
        <Group orientation="horizontal" className="h-full w-full">
          <Panel defaultSize="55%" minSize="25%">
            <div className="flex flex-col h-full">
              <div className="px-3 py-2 text-xs font-mono text-zinc-400 bg-zinc-900/70 border-b border-zinc-800">
                /main.py
              </div>
              <textarea
                value={code}
                onChange={(e) => setCode(e.target.value)}
                spellCheck={false}
                className="flex-1 min-h-0 w-full resize-none bg-zinc-950 p-4 font-mono text-sm text-zinc-100 focus:outline-none"
              />
            </div>
          </Panel>

          <Separator className="w-1.5 bg-zinc-900 hover:bg-sky-500/60 active:bg-sky-500 transition-colors cursor-col-resize" />

          <Panel defaultSize="45%" minSize="20%">
            <div className="flex flex-col h-full bg-zinc-950">
              <div className="px-3 py-2 text-xs font-mono text-zinc-400 bg-zinc-900/70 border-b border-zinc-800">
                Python Console Output
              </div>
              <pre className="flex-1 min-h-0 w-full overflow-auto p-4 font-mono text-sm text-emerald-300">
                {output || 'Click "Run Code" to execute your Python script.'}
              </pre>
            </div>
          </Panel>
        </Group>
      </div>

      <div className="shrink-0 flex items-center justify-end gap-4 font-game px-4 py-3 bg-zinc-950 border-t border-zinc-800">
        <Button
          variant="pixel"
          className="cursor-pointer text-xl"
          size="lg"
          disabled={isRunning}
          onClick={handleRunPython}
        >
          {isRunning ? 'Running...' : 'Run Code'}
        </Button>
        <Button
          variant="pixel"
          size="lg"
          className="bg-[#a3e534] text-zinc-950 cursor-pointer text-xl"
          onClick={onCompleteExercise}
        >
          Mark Completed
        </Button>
      </div>
    </div>
  )
}

const CodeEditor = ({ exerciseData,chapterId,exerciseId }: CodeEditorProps) => {

   const onCompleteExercise = ()=>{
           console.log(chapterId)
           console.log(exerciseId)
           console.log('exercise Completed')
      } 
  const starterEntries = Object.entries(exerciseData.starterCode || {})
  const filePaths = starterEntries.map(([path]) =>
    path.startsWith('/') ? path : `/${path}`
  )

  const combinedText = `${exerciseData.exerciseSlug || ''} ${starterEntries
    .map(([, content]) => content)
    .join('\n')}`

  const isPython =
    filePaths.some((p) => p.endsWith('.py')) ||
    /\bprint\s*\(/m.test(combinedText) ||
    /python/i.test(exerciseData.exerciseSlug || '')

  if (isPython) {
    const pyFile = filePaths.find((p) => p.endsWith('.py'))
    const pyStarterCode = pyFile
      ? (exerciseData.starterCode as Record<string, string>)[pyFile] ??
        Object.values(exerciseData.starterCode || {})[0] ??
        ''
      : Object.values(exerciseData.starterCode || {})[0] ?? ''

    return (
      <PythonWorkspace
        exerciseData={exerciseData}
        initialCode={pyStarterCode}
        onCompleteExercise={onCompleteExercise}
       
      />
    )
  }

  const isStaticWeb = filePaths.includes('/index.html')

  const entryFile = isStaticWeb
    ? '/index.html'
    : filePaths.includes('/App.jsx')
      ? '/App.jsx'
      : filePaths[0] || '/App.js'

  const sandpackFiles = isStaticWeb
    ? exerciseData.starterCode
    : {
        ...exerciseData.starterCode,
        '/index.js': `import React from "react";
import { createRoot } from "react-dom/client";
import App from ".${entryFile}";

const root = createRoot(document.getElementById("root"));
root.render(<App />);`,
      }


     

  return (
    <div className="h-full w-full bg-zinc-950">
      <SandpackProvider
        key={exerciseData.exerciseSlug}
        theme="dark"
        template={isStaticWeb ? 'static' : 'react'}
        files={sandpackFiles}
     
        options={{
          activeFile: entryFile,
          visibleFiles: filePaths.length > 0 ? filePaths : [entryFile],
          autoReload: false,
          autorun: false
        }}
        style={{ height: '100%' }}
      >
        <SandpackLayout className="h-full! w-full! rounded-none! border-0! bg-zinc-950!">
          <Group orientation="horizontal" className="h-full w-full">
            <Panel defaultSize="55%" minSize="25%">
              <div className="flex flex-col h-full">
                <div className="flex-1 min-h-0">
                  <SandpackCodeEditor
                    showLineNumbers
                    showTabs
                    style={{ height: '100%' }}
                  />
                </div>
                <CodeEditorChildren onCompleteExercise={onCompleteExercise}  />
              </div>
            </Panel>

            <Separator className="w-1.5 bg-zinc-900 hover:bg-sky-500/60 active:bg-sky-500 transition-colors cursor-col-resize" />

            <Panel defaultSize="45%" minSize="20%">
              <SandpackPreview showOpenNewtab showNavigator showOpenInCodeSandbox={false} style={{ height: '100%' }} />
            </Panel>
          </Group>
        </SandpackLayout>
      </SandpackProvider>

    
    </div>
  )
}

export default CodeEditor

