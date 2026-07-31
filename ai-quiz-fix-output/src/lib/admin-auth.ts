import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

export async function requireAdmin() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) {
    return { authorized: false as const, status: 401 as const, error: 'Unauthorized' }
  }
  const adminEmails = (process.env.ADMIN_EMAILS || '').split(',').map((e) => e.trim().toLowerCase()).filter(Boolean)
  if (session.user.email && adminEmails.includes(session.user.email.toLowerCase())) {
    return { authorized: true as const, status: 200 as const }
  }
  const profile = await db.userProfile.findUnique({ where: { userId: session.user.id } })
  if (profile?.subscriptionTier === 'corporate') {
    return { authorized: true as const, status: 200 as const }
  }
  return { authorized: false as const, status: 403 as const, error: 'Forbidden' }
}
