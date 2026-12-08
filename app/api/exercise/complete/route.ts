import { prisma } from "@/lib/prisma";
import { currentUser } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req:NextRequest){

     const {chapterId,exerciseId,earnedXp} = await req.json()

     const userInfo = await currentUser()
     const user = await prisma.user.findUnique({
        where:{email: userInfo?.primaryEmailAddress?.emailAddress}
     })

     if(!user){
         return NextResponse.json({success: false, message: 'user not found'}, {status: 400})
     }

     const result = await prisma.completedExercise.create({
         data:{
             userId: user?.id,
             exerciseId: exerciseId,
             chapterId: chapterId,
             earnedXp: earnedXp
         }
     })

     return NextResponse.json({success:true, message: "Exercise completed successfully", data: result},{status: 201})
}