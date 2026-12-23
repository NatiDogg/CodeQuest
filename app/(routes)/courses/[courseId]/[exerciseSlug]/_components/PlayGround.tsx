'use client'

import { Group, Panel, Separator } from 'react-resizable-panels'
import { ExericiseContent } from '@/prisma/generated/prisma/client'
import Link from 'next/link'
import Image from 'next/image'
import { Button } from '@/components/ui/button'
import ContentSection from './ContentSection'
import CodeEditor from './CodeEditor'

export interface GeneratedExerciseData {
  exerciseSlug: string
  content: string
  task: string
  hint: string
  starterCode: Record<string, string>
  regex: string
  output: string
  hintXp: number
}

interface PageProps {
  content: ExericiseContent | null
}

const PlayGround = ({ content }: PageProps) => {
  const exerciseId = content?.id ?? ''
  const chapterId = content?.chapterId ?? ''
  const exerciseData = content?.content as GeneratedExerciseData | undefined

  console.log('PlayGround IDs:', {
    exerciseId,
    chapterId,
    courseId: (content as { courseId?: string } | null)?.courseId,
  })

  if (!exerciseData) {
    return (
      <div className="p-6 font-game flex flex-col justify-center items-center min-h-screen gap-5 text-slate-400">
        <p>Failed to load exercise content. Please come back later</p>
        <Button size="lg">
          <Link
            href="/courses"
            className="px-5 py-2.5 rounded-lg font-medium text-sm transition-colors font-game"
          >
            Return to Course
          </Link>
        </Button>
      </div>
    )
  }

  if (!exerciseId || !chapterId) {
    return (
      <div className="p-6 font-game flex flex-col justify-center items-center min-h-screen gap-5 text-slate-400">
        <p>Missing exercise or chapter reference for this playground.</p>
        <Button size="lg">
          <Link
            href="/courses"
            className="px-5 py-2.5 rounded-lg font-medium text-sm transition-colors font-game"
          >
            Return to Course
          </Link>
        </Button>
      </div>
    )
  }

  const completionXp = Math.max(20, (exerciseData.hintXp ?? 5) * 3)

  return (
    <div className="h-[calc(100vh-4rem)] w-full flex flex-col border-t-4 border-zinc-900 bg-black">
      <div className="flex-1 min-h-0">
        <Group orientation="horizontal" className="h-full w-full">
          <Panel defaultSize="45%" minSize="30%">
            <ContentSection exerciseData={exerciseData} />
          </Panel>

          {/* Draggable Resize Handle */}
          <Separator className="w-1.5 bg-zinc-900 hover:bg-sky-500/60 active:bg-sky-500 transition-colors cursor-col-resize" />

          {/* Right Pane: Sandpack / Python Code Editor & Preview */}
          <Panel defaultSize="55%" minSize="35%">
            <CodeEditor
              exerciseData={exerciseData}
              exerciseId={exerciseId}
              chapterId={chapterId}
            />
          </Panel>
        </Group>
      </div>

      {/* Bottom Exercise Navigation Bar */}
      <div className="shrink-0 h-14 w-full bg-zinc-950/95 border-t border-zinc-800 px-5 flex items-center justify-between font-game">
        <Button
          variant="pixel"
          size="lg"
          className="text-xl cursor-pointer"
        >
          Previous
        </Button>

        <div className="flex items-center gap-2.5 px-4 py-1.5 rounded-md ">
          <Image
            src="/star.png"
            alt="XP Star"
            width={22}
            height={22}
            className="shrink-0"
          />
          <h2 className="text-lg sm:text-xl text-zinc-200 tracking-wide">
            You can earn <span className="text-[#a3e534] text-2xl">{completionXp} XP</span>
          </h2>
        </div>

        <Button
          variant="pixel"
          size="lg"
          className="text-xl cursor-pointer"
        >
          Next
        </Button>
      </div>
    </div>
  )
}

export default PlayGround