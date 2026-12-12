import { prisma } from "../lib/prisma.js";

export async function listTemplates() {
  const items = await prisma.template.findMany({
    orderBy: { sortOrder: "asc" },
    select: {
      id: true,
      slug: true,
      title: true,
      description: true,
      sortOrder: true,
    },
  });
  return { items };
}
