import { PrismaClient } from "@prisma/client";
import Credentials from "next-auth/providers/credentials";
import { compare } from "bcrypt";
import type { NextAuthOptions } from "next-auth";

const prisma = new PrismaClient();

export const authOptions: NextAuthOptions = {
  providers: [
    Credentials({
      name: "Credentials",
      credentials: {
        username: { label: "Kullanıcı", type: "text" },
        password: { label: "Şifre", type: "password" },
      },
      async authorize(creds) {
        if (!creds?.username || !creds?.password) return null;

        const user = await prisma.user.findUnique({
          where: { username: creds.username },
          include: { role: true },
        });

        if (!user) return null;

        const ok = await compare(creds.password, user.passwordHash);
        if (!ok) return null;

        if (user.active === false) {
          throw new Error("USER_INACTIVE");
        }

        return {
          id: user.id,               // 🔥 MUTLAKA BURADA OLMALI
          fullName: user.fullName,
          username: user.username,
          role: user.role?.name,
          active: user.active,
        } as any;
      },
    }),
  ],

  session: { strategy: "jwt" },
  pages: { signIn: "/login" },

  callbacks: {
  async jwt({ token, user }) {
    if (user) {
      // User ilk login anında gelir, sub zaten user.id olur
      (token as any).role = (user as any).role;
      (token as any).active = (user as any).active;
      // İstersen buraya da yaz ama şart değil:
      (token as any).idFromDb = (user as any).id;
    }
    return token;
  },

  async session({ session, token }) {
    if (session.user) {
      // 🔴 KRİTİK FARK BURADA
      // id'yi token.sub'dan alıyoruz (NextAuth default user id)
      (session.user as any).id =
        (token as any).idFromDb || (token as any).id || (token as any).sub;

      (session.user as any).role = (token as any).role;
      (session.user as any).active = (token as any).active;
    }
    return session;
  },
},

};
