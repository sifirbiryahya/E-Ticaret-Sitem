import "server-only";
import { ADMIN_PAGE_SIZE } from "@/lib/admin/constants";
import type { ContactInput } from "@/lib/validators/contact";
import { getDb } from "./db";

/** İletişim formu mesajları. Yazma herkese açık (doğrulama + oran sınırı çağıranda); okuma yalnız yönetici. */

export async function createContactMessage(input: Pick<ContactInput, "name" | "email" | "subject" | "message">) {
  await getDb().contactMessage.create({
    data: { name: input.name, email: input.email, subject: input.subject ?? null, message: input.message },
    select: { id: true },
  });
}

/** Çağıran `requireAdmin()` yapmış olmalı. */
export async function listAdminMessages(query: { page: number; unreadOnly: boolean }) {
  const where = query.unreadOnly ? { readAt: null } : {};
  const db = getDb();
  const [total, unread, rows] = await Promise.all([
    db.contactMessage.count({ where }),
    db.contactMessage.count({ where: { readAt: null } }),
    db.contactMessage.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (query.page - 1) * ADMIN_PAGE_SIZE,
      take: ADMIN_PAGE_SIZE,
      select: { id: true, name: true, email: true, subject: true, message: true, createdAt: true, readAt: true },
    }),
  ]);
  return { total, unread, rows };
}

export async function setMessageRead(id: string, read: boolean) {
  await getDb().contactMessage.updateMany({ where: { id }, data: { readAt: read ? new Date() : null } });
}
