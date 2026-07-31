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
    const { score, correctCount, totalCount, timeTakenMs } = body

    // FIX L8: Clamp to non-negative integers
    const parsedScore = Math.max(0, Math.floor(Number(score) || 0))
    const parsedCorrect = Math.max(0, Math.floor(Number(correctCount) || 0))
    const parsedTotal = Math.max(0, Math.floor(Number(totalCount) || 0))
    const parsedTime = Math.max(0, Math.floor(Number(timeTakenMs) || 0))

    // FIX L7: Reject correctCount > totalCount
    if (parsedCorrect > parsedTotal) {
      return NextResponse.json({ error: 'correctCount cannot exceed totalCount' }, { status: 400 })
    }

    const today = new Date().toISOString().split('T')[0]
    const challenge = await db.dailyChallenge.findUnique({ where: { date: today } })
    if (!challenge) return NextResponse.json({ error: 'No daily challenge found for today' }, { status: 404 })

    const existingResult = await db.dailyChallengeResult.findUnique({
      where: { userId_challengeId: { userId, challengeId: challenge.id } },
    })
    if (existingResult) return NextResponse.json({ error: 'Already completed today', result: existingResult }, { status: 409 })

    const result = await db.dailyChallengeResult.create({
      data: { userId, challengeId: challenge.id, score: parsedScore, correctCount: parsedCorrect, totalCount: parsedTotal, timeTakenMs: parsedTime },
    })

    let updatedProfile = null
    let newAchievements: Array<{ id: string; key: string; name: string; icon: string; xpReward: number }> = []

    try {
      const profile = await db.userProfile.findUnique({ where: { userId } })
      if (profile) {
        const yesterday = new Date()
        yesterday.setDate(yesterday.getDate() - 1)
        const yesterdayStr = yesterday.toISOString().split('T')[0]
        const lastDailyStr = profile.lastDailyAt?.toISOString().split('T')[0]
        let newStreak = profile.dailyStreak
        if (lastDailyStr === yesterdayStr) newStreak += 1
        else if (lastDailyStr !== today) newStreak = 1
        updatedProfile = await db.userProfile.update({ where: { userId }, data: { dailyStreak: newStreak, lastDailyAt: new Date() } })
      }
    } catch (streakError) { console.error('[Daily Submit] Streak update failed:', streakError) }

    let totalXpEarned = 0
    try {
      await addXpToUser(userId, XP_REWARDS.DAILY_CHALLENGE)
      totalXpEarned += XP_REWARDS.DAILY_CHALLENGE
      if (parsedCorrect > 0) { const correctXp = parsedCorrect * XP_REWARDS.CORRECT_ANSWER; await addXpToUser(userId, correctXp); totalXpEarned += correctXp }
      if (parsedCorrect === parsedTotal && parsedTotal > 0) { await addXpToUser(userId, XP_REWARDS.GAME_WIN); totalXpEarned += XP_REWARDS.GAME_WIN }
    } catch (xpError) { console.error('[Daily Submit] XP reward failed:', xpError) }

    try {
      await updateUserGameStats(userId, { won: parsedCorrect === parsedTotal && parsedTotal > 0, correctAnswers: parsedCorrect, totalAnswers: parsedTotal, streak: parsedCorrect })
    } catch (statsError) { console.error('[Daily Submit] Game stats update failed:', statsError) }

    try {
      const unlocked = await checkAchievements(userId)
      newAchievements = unlocked.map(a => ({ id: a.id, key: a.key, name: a.name, icon: a.icon, xpReward: a.xpReward }))
    } catch (achError) { console.error('[Daily Submit] Achievement check failed:', achError) }

    const higherScores = await db.dailyChallengeResult.count({ where: { challengeId: challenge.id, score: { gt: parsedScore } } })
    const rank = higherScores + 1
    const participantCount = await db.dailyChallengeResult.count({ where: { challengeId: challenge.id } })

    return NextResponse.json({
      success: true, result: { id: result.id, score: result.score, correctCount: result.correctCount, totalCount: result.totalCount, timeTakenMs: result.timeTakenMs, completedAt: result.completedAt },
      profile: updatedProfile, achievements: newAchievements, xpEarned: totalXpEarned, rank, participantCount,
    })
  } catch (error) {
    console.error('[Daily Submit] Fatal error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
