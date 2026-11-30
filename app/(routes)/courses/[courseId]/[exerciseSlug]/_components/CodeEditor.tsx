'use client'

import React from 'react'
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
  exerciseData: GeneratedExerciseData
}

const CodeEditorChildren = () => {

    const {sandpack} = useSandpack()
  return (
    <div className="shrink-0 flex items-center justify-end gap-4 font-game px-4 py-3 bg-zinc-950 border-t border-zinc-800">
      <Button variant={'pixel'} className={'cursor-pointer text-xl'} size={'lg'} onClick={()=> sandpack.runSandpack()}>
        Run Code
      </Button>
      <Button variant={'pixel'} size={'lg'} className={'bg-[#a3e534] text-zinc-950 cursor-pointer text-xl'}>
        Mark Completed
      </Button>
    </div>
  )
}

const CodeEditor = ({ exerciseData }: CodeEditorProps) => {
  const filePaths = Object.keys(exerciseData.starterCode || {})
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
            {/* Code Editor Pane */}
            <Panel defaultSize="55%" minSize="25%">
              <div className="flex flex-col h-full">
                <div className="flex-1 min-h-0">
                  <SandpackCodeEditor
                    showLineNumbers
                    showTabs
                    style={{ height: '100%' }}
                  />
                </div>
                <CodeEditorChildren />
              </div>
            </Panel>

            {/* Draggable Resize Handle */}
            <Separator className="w-1.5 bg-zinc-900 hover:bg-sky-500/60 active:bg-sky-500 transition-colors cursor-col-resize" />

            {/* Live Preview Pane */}
            <Panel defaultSize="45%" minSize="20%">
              <SandpackPreview style={{ height: '100%' }} />
            </Panel>
          </Group>
        </SandpackLayout>
      </SandpackProvider>
    </div>
  )
}

export default CodeEditor


