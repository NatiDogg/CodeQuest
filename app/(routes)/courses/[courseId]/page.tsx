import { prisma } from '@/lib/prisma'
import CourseDetailBanner from './_components/CourseDetailBanner'
import { notFound } from 'next/navigation'
import CourseChapters from './_components/CourseChapters'
import CourseStatus from './_components/CourseStatus'
import UpgradeToPro from '../../dashboard/_components/UpgradeToPro'
import CommunityHelp from './_components/CommunityHelp'
import { currentUser } from '@clerk/nextjs/server'


interface PageProps {
  params: Promise<{ courseId: string }>
}


export default async function CourseDetailsPage({ params }: PageProps) {
  const { courseId } = await params

  const user = await currentUser()
  const userEmail = user?.primaryEmailAddress?.emailAddress

 const [course, dbUser, exerciseContents] = await Promise.all([
   prisma.courses.findUnique({
     where: { courseId },
     include: { courseChapters: true, enrollments: true },
   }),
   userEmail
     ? prisma.user.findUnique({ where: { email: userEmail } })
     : Promise.resolve(null),
   prisma.exericiseContent.findMany({
     where: { courseId },
     select: { id: true, exerciseSlug: true },
   }),
 ]);

 const exerciseIdToSlug = Object.fromEntries(
   exerciseContents.map((item) => [item.id, item.exerciseSlug]),
 );
  if (!course) {
    notFound()
  }

  

  const completedExercises = dbUser?.id
    ? await prisma.completedExercise.findMany({
        where: {
          userId: dbUser.id,
           chapter: { courseId: courseId }


         
        },
      })
    : []

    console.log(completedExercises)

    //array of an object
    {/*
      chapterId: "react-1"
      completedAt: Wed Dec 23 2026 01:11:17 GMT-0800 (Pacific Standard Time) {}
       earnedXp: 20
      exerciseId: "69496499-7569-4978-9002-5b95ced7f9e1"
     id: "8cf9ca85-f639-4608-87de-42d2f38be617"
     userId: "df64301c-79e9-4023-aacf-414430ef209b"
*/}

  return (
    <div>
      <CourseDetailBanner courseDetail={course} />
      
      <div className='grid grid-cols-3 p-10 md:px-16 gap-8 md:gap-10'>
        <div className='col-span-2'>
          <CourseChapters 
            courseDetail={course} 
            completedExercises={completedExercises} 
            exerciseIdToSlug={exerciseIdToSlug}
          />
        </div>
        
        <div className='flex flex-col gap-6'>
          <CourseStatus 
            courseDetail={course} 
            completedExercises={completedExercises} 
          />
          <UpgradeToPro />
          <CommunityHelp />
        </div>
      </div>
    </div>
  )
}


