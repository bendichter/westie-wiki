import { and, eq, notExists } from "drizzle-orm";
import { db } from "@/db";
import { dancers, danceDancers, videoDancers } from "@/db/schema";

// Include credits on hidden moves, which do not appear on the profile.
export function unlinkedDancer(id: number) {
  return and(
    eq(dancers.id, id),
    notExists(db.select().from(danceDancers).where(eq(danceDancers.dancerId, id))),
    notExists(db.select().from(videoDancers).where(eq(videoDancers.dancerId, id)))
  );
}

export function canRemoveDancer(id: number) {
  return !!db.select({ id: dancers.id }).from(dancers).where(unlinkedDancer(id)).get();
}
