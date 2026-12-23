import { prisma } from '@/lib/prisma'
import { currentUser } from '@clerk/nextjs/server'
import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  try {
    const userInfo = await currentUser()
    const email = userInfo?.primaryEmailAddress?.emailAddress

    if (!userInfo || !email) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized' },
        { status: 401 }
      )
    }

    const body = await req.json()
    const chapterId =
      typeof body?.chapterId === 'string' ? body.chapterId.trim() : ''
    const exerciseId =
      typeof body?.exerciseId === 'string' ? body.exerciseId.trim() : ''
    const earnedXp =
      typeof body?.earnedXp === 'number' && Number.isFinite(body.earnedXp)
        ? Math.max(0, Math.floor(body.earnedXp))
        : NaN

    if (!chapterId || !exerciseId || Number.isNaN(earnedXp)) {
      return NextResponse.json(
        { success: false, message: 'Invalid completion payload' },
        { status: 400 }
      )
    }

    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, points: true },
    })

    if (!user) {
      return NextResponse.json(
        { success: false, message: 'User not found' },
        { status: 404 }
      )
    }

    const existing = await prisma.completedExercise.findUnique({
      where: {
        userId_chapterId_exerciseId: {
          userId: user.id,
          chapterId,
          exerciseId,
        },
      },
    })

    if (existing) {
      return NextResponse.json({
        success: true,
        alreadyCompleted: true,
        message: 'Exercise already completed',
        data: existing,
        totalPoints: user.points,
      })
    }

    const { created, updatedUser } = await prisma.$transaction(async (tx) => {
      const createdRow = await tx.completedExercise.create({
        data: {
          userId: user.id,
          chapterId,
          exerciseId,
          earnedXp,
        },
      })

      const updatedUserRow = await tx.user.update({
        where: { id: user.id },
        data: {
          points: { increment: earnedXp },
        },
        select: { points: true },
      })

      return { created: createdRow, updatedUser: updatedUserRow }
    })

    return NextResponse.json(
      {
        success: true,
        alreadyCompleted: false,
        message: 'Exercise completed successfully',
        data: created,
        totalPoints: updatedUser.points,
      },
      { status: 201 }
    )
  } catch (error: unknown) {
    const prismaError = error as {
      code?: string
      meta?: unknown
      message?: string
    }

    console.error('Failed to complete exercise:', {
      code: prismaError?.code,
      meta: prismaError?.meta,
      message: prismaError?.message,
    })

    if (prismaError?.code === 'P2002') {
      return NextResponse.json({
        success: true,
        alreadyCompleted: true,
        message: 'Exercise already completed',
      })
    }

    return NextResponse.json(
      { success: false, message: 'Failed to save exercise completion' },
      { status: 500 }
    )
  }
}


