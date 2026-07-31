import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { updateUserGameStats, addXpToUser, checkAchievements, XP_REWARDS } from '@/lib/profile-utils'

export async function POST(request: NextRequest) {
  try {
    // FIX S5: Get userId from session
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const userId = session.user.id

    const body = await request.json()
    const { score, correctCount, totalCount, streak, category, difficulty } = body

    // FIX L8: Clamp to non-negative integers
    const parsedScore = Math.max(0, Math.floor(Number(score) || 0))
    const parsedCorrect = Math.max(0, Math.floor(Number(correctCount) || 0))
    const parsedTotal = Math.max(0, Math.floor(Number(totalCount) || 0))
    const parsedStreak = Math.max(0, Math.floor(Number(streak) || 0))

    // FIX L7: Reject correctCount > totalCount
    if (parsedCorrect > parsedTotal) {
      return NextResponse.json({ error: 'correctCount cannot exceed totalCount' }, { status: 400 })
    }

    let updatedProfile = null
    let newAchievements: Array<{ id: string; key: string; name: string; icon: string; xpReward: number }> = []

    try {
      await addXpToUser(userId, XP_REWARDS.GAME_COMPLETE)
      if (parsedCorrect > 0) await addXpToUser(userId, parsedCorrect * XP_REWARDS.CORRECT_ANSWER)
      if (parsedStreak >= 5) await addXpToUser(userId, XP_REWARDS.STREAK_5)

      const isPerfect = parsedCorrect === parsedTotal && parsedTotal > 0
      updatedProfile = await updateUserGameStats(userId, {
        won: isPerfect, correctAnswers: parsedCorrect, totalAnswers: parsedTotal, streak: parsedStreak,
      })

      const unlocked = await checkAchievements(userId)
      newAchievements = unlocked.map(a => ({ id: a.id, key: a.key, name: a.name, icon: a.icon, xpReward: a.xpReward }))
    } catch (profileError) {
      console.error('[Solo Finish] Profile update failed:', profileError)
    }

    try {
      const game = await db.game.create({
        data: {
          code: `SOLO-${Date.now().toString(36).toUpperCase()}`, type: 'solo', status: 'FINISHED',
          category: category || 'general', difficulty: difficulty || 'MIXED', language: 'pt-BR',
          maxPlayers: 1, questionCount: parsedTotal, timePerQuestion: 20, currentQuestionIndex: parsedTotal,
        },
      })
      await db.gamePlayer.create({
        data: { name: 'Registered Player', score: parsedScore, streak: parsedStreak, isHost: true, isConnected: false, gameId: game.id, userId },
      })
    } catch (dbError) {
      console.error('[Solo Finish] Game record creation failed:', dbError)
    }

    return NextResponse.json({
      success: true, profile: updatedProfile, achievements: newAchievements,
      xpEarned: XP_REWARDS.GAME_COMPLETE + parsedCorrect * XP_REWARDS.CORRECT_ANSWER + (parsedStreak >= 5 ? XP_REWARDS.STREAK_5 : 0),
    })
  } catch (error) {
    console.error('[Solo Finish] Fatal error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
