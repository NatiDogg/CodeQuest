'use client'
import { Prisma, CompletedExercise } from "@/prisma/generated/prisma/client";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { useContext } from "react";
import { UserContext } from "@/context/userContext";
import Link from "next/link";

type courseWithChapters = Prisma.CoursesGetPayload<{
  include: { courseChapters: true; enrollments: true };
}>;

const CourseChapters = ({
  courseDetail,
  completedExercises,
  exerciseIdToSlug,
}: {
  courseDetail: courseWithChapters | undefined;
  completedExercises: CompletedExercise[];
  exerciseIdToSlug: Record<string, string>;
}) => {
  if (!courseDetail) return null;

  const { courseChapters, enrollments } = courseDetail;
  const { userDetail } = useContext(UserContext);
  const userId = userDetail?.id;

  // Check enrollment status
  const isEnrolled = Boolean(
    userId && enrollments.some((enrolled) => enrolled.userId === userId)
  );

  if (!courseChapters || courseChapters.length === 0) {
    return (
      <div className="p-8 text-center border border-dashed rounded-2xl bg-zinc-900 text-slate-200 my-4">
        <p className="font-medium font-game">No chapters available yet</p>
        <p className="text-sm font-game text-slate-200 mt-1">
          Check back later for course content updates.
        </p>
      </div>
    );
  }

  // Map `${chapterId}:${slug}` -> actual earnedXp saved in CompletedExercise
  const completedXpMap = new Map<string, number>();
  for (const ce of completedExercises) {
    const slug = exerciseIdToSlug[ce.exerciseId];
    if (!slug) continue;

    const key = `${ce.chapterId}:${slug}`;
    const existing = completedXpMap.get(key) ?? 0;
    completedXpMap.set(key, Math.max(existing, ce.earnedXp ?? 0));
  }

  return (
    <div className="space-y-2 border-4 rounded-2xl p-5">
      {courseChapters.map((chapter, index) => {
        const exercises = Array.isArray(chapter?.exercises)
          ? chapter.exercises
          : [];
        let previousCompleted = true; // Exercise 1 is unlocked by default when enrolled

        return (
          <Accordion key={chapter.id} className="w-full">
            <AccordionItem value={chapter.id}>
              <AccordionTrigger className="p-3 hover:bg-zinc-800 font-game text-xl">
                <div>
                  <h2 className="h-10 w-10 bg-zinc-900 rounded-full grid place-content-center">
                    {index + 1}
                  </h2>
                </div>
                {chapter.name}
              </AccordionTrigger>
              <AccordionContent>
                <div className="flex flex-col gap-3 p-5 bg-zinc-900">
                  {exercises.length > 0 &&
                    exercises.map((exercise: any, exIndex) => {
                      const slug = exercise?.slug;
                      const key = slug ? `${chapter.chapterId}:${slug}` : null;
                      const earnedXp = key ? completedXpMap.get(key) : undefined;
                      const isCompleted = earnedXp !== undefined;
                      const isUnlocked =
                        isEnrolled && (exIndex === 0 || previousCompleted);
                      previousCompleted = isCompleted;

                      return (
                        <div
                          key={slug ?? exIndex}
                          className={`flex flex-row justify-between items-center rounded-xl px-4 py-3 transition-colors ${
                            isCompleted
                              ? "bg-emerald-500/5 border border-emerald-500/20"
                              : "hover:bg-zinc-800/60"
                          }`}
                        >
                          <div className="flex flex-row gap-4 items-center">
                            <span
                              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-game ${
                                isCompleted
                                  ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
                                  : isUnlocked
                                  ? "bg-zinc-800 text-zinc-200 border border-zinc-700"
                                  : "bg-zinc-800/50 text-zinc-500 border border-zinc-800"
                              }`}
                            >
                              {isCompleted ? "✓" : exIndex + 1}
                            </span>
                            <div>
                              <h2
                                className={`text-lg font-game leading-tight ${
                                  isCompleted
                                    ? "text-emerald-300"
                                    : !isUnlocked
                                    ? "text-zinc-500"
                                    : "text-white"
                                }`}
                              >
                                Exercise {exIndex + 1}
                              </h2>
                              <p
                                className={`text-sm ${
                                  isCompleted
                                    ? "text-zinc-300"
                                    : !isUnlocked
                                    ? "text-zinc-500"
                                    : "text-zinc-400"
                                }`}
                              >
                                {exercise?.name || "Deleted Name"}
                              </p>
                            </div>
                          </div>

                          <div>
                            {isCompleted ? (
                              <Link
                                href={`/courses/${courseDetail.courseId}/${exercise.slug}`}
                              >
                                <span className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-1.5 font-game text-sm text-emerald-400 transition-colors hover:bg-emerald-500/25 cursor-pointer">
                                  <span className="text-emerald-300">✓</span>
                                  Completed
                                  {earnedXp ? (
                                    <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-xs text-emerald-300">
                                      +{earnedXp} XP
                                    </span>
                                  ) : exercise?.xp ? (
                                    <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-xs text-emerald-300">
                                      +{exercise.xp} XP
                                    </span>
                                  ) : null}
                                </span>
                              </Link>
                            ) : isUnlocked ? (
                              <Link
                                href={`/courses/${courseDetail.courseId}/${exercise.slug}`}
                              >
                                <Button variant="pixel">
                                  {exercise?.xp || "???"} XP
                                </Button>
                              </Link>
                            ) : (
                              <Tooltip>
                                <TooltipTrigger
                                  render={
                                    <Button
                                      className="cursor-pointer"
                                      variant="pixelDisabled"
                                    />
                                  }
                                >
                                  {exercise?.xp || "???"} XP
                                </TooltipTrigger>
                                <TooltipContent className="bg-zinc-800">
                                  <p className="font-game text-white text-[17px]">
                                    {!isEnrolled
                                      ? "Please Enroll First"
                                      : "Complete previous exercise in this chapter to unlock"}
                                  </p>
                                </TooltipContent>
                              </Tooltip>
                            )}
                          </div>
                        </div>
                      );
                    })}
                </div>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        );
      })}
    </div>
  );
};

export default CourseChapters;