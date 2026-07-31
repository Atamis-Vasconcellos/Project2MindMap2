import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ code: string }> }
) {
  try {
    // FIX S4: Verify the caller is authenticated
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { code } = await params
    const body = await request.json()
    const { players } = body as {
      players: Array<{ id: string; name: string; avatar: string; score: number; streak: number; isHost: boolean }>
    }

    const game = await db.game.findUnique({
      where: { code: code.toUpperCase() },
      include: { players: true },
    })

    if (!game) {
      return NextResponse.json({ error: 'Game not found' }, { status: 404 })
    }

    // FIX S4: Verify the caller is the host
    const hostPlayer = game.players.find((p) => p.isHost)
    if (!hostPlayer || hostPlayer.name !== session.user?.name) {
      return NextResponse.json({ error: 'Only the host can finish the game' }, { status: 403 })
    }

    await db.game.update({ where: { id: game.id }, data: { status: 'FINISHED' } })

    // Update player scores with FIX L8: clamp to non-negative
    if (players && Array.isArray(players)) {
      for (const p of players) {
        const existingPlayer = game.players.find((ep) => ep.id === p.id)
        if (existingPlayer) {
          const clampedScore = Math.max(0, Math.floor(Number(p.score) || 0))
          const clampedStreak = Math.max(0, Math.floor(Number(p.streak) || 0))
          await db.gamePlayer.update({
            where: { id: p.id },
            data: { score: clampedScore, streak: clampedStreak },
          })
        }
      }
    }

    // FIX L2: perfectScores = players with score >= questionCount * 100
    const perfectThreshold = game.questionCount * 100
    const perfectScores = players?.filter((p: { score: number }) => {
      return Math.max(0, Math.floor(Number(p.score) || 0)) >= perfectThreshold
    }).length ?? 0

    // FIX L3: averageResponseTimeMs = 0 (no response time data)
    await db.gameStats.upsert({
      where: { gameId: game.id },
      create: { totalQuestions: game.questionCount, averageResponseTimeMs: 0, perfectScores, gameId: game.id },
      update: { totalQuestions: game.questionCount, averageResponseTimeMs: 0, perfectScores },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('[Game Finish] Error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
