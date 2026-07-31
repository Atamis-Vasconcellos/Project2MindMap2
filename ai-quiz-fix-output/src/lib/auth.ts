import type { NextAuthOptions } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import { PrismaAdapter } from '@next-auth/prisma-adapter'
import { db } from '@/lib/db'
import bcrypt from 'bcryptjs'

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(db),
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
        name: { label: 'Name', type: 'text' },
      },
      async authorize(credentials) {
        if (!credentials?.email) return null

        const user = await db.user.findUnique({
          where: { email: credentials.email },
          include: { profile: true, accounts: true },
        })

        if (!user) {
          if (!credentials.name) return null
          if (!credentials.password) return null

          const hashedPassword = await bcrypt.hash(credentials.password, 12)

          const newUser = await db.user.create({
            data: {
              email: credentials.email,
              name: credentials.name,
              profile: { create: { displayName: credentials.name } },
              accounts: {
                create: {
                  type: 'credentials',
                  provider: 'credentials',
                  providerAccountId: credentials.email,
                  passwordHash: hashedPassword,
                },
              },
            },
            include: { profile: true },
          })

          return { id: newUser.id, email: newUser.email, name: newUser.name }
        }

        // FIX S2: VERIFY PASSWORD before returning user
        const credentialsAccount = user.accounts?.find(a => a.provider === 'credentials')
        if (credentialsAccount) {
          if (!credentials.password) return null
          if (!credentialsAccount.passwordHash) return null
          const isValid = await bcrypt.compare(credentials.password, credentialsAccount.passwordHash)
          if (!isValid) return null
        }

        return { id: user.id, email: user.email, name: user.name, image: user.image }
      },
    }),
  ],
  session: { strategy: 'jwt' },
  callbacks: {
    async jwt({ token, user }) {
      if (user) { token.id = user.id; token.name = user.name }
      return token
    },
    async session({ session, token }) {
      if (session.user) session.user.id = token.id as string
      return session
    },
  },
  pages: { signIn: '/auth/signin', error: '/auth/error' },
  secret: process.env.NEXTAUTH_SECRET || 'dev-secret-change-in-production',
}
