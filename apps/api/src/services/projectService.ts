import { prisma } from "../lib/prisma.js";
import { AppError } from "../lib/errors.js";

export async function createProject(opts: {
  anonId: string;
  title?: string;
  templateId?: string | null;
}) {
  if (opts.templateId) {
    const template = await prisma.template.findUnique({
      where: { id: opts.templateId },
    });
    if (!template) throw new AppError("NOT_FOUND", "模板不存在", 404);

    return prisma.$transaction(async (tx) => {
      const project = await tx.project.create({
        data: {
          anonId: opts.anonId,
          title: opts.title?.trim() || template.title,
          status: "ready",
        },
      });
      await tx.message.create({
        data: {
          projectId: project.id,
          role: "user",
          content: template.prompt,
        },
      });
      const artifact = await tx.artifact.create({
        data: {
          projectId: project.id,
          content: template.html,
          version: 1,
          variant: "single",
          mode: "normal",
        },
      });
      return tx.project.update({
        where: { id: project.id },
        data: { selectedArtifactId: artifact.id },
      });
    });
  }

  return prisma.project.create({
    data: {
      anonId: opts.anonId,
      title: opts.title?.trim() || "未命名项目",
      status: "idle",
    },
  });
}

export async function listProjects(anonId: string) {
  const items = await prisma.project.findMany({
    where: { anonId },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      title: true,
      status: true,
      createdAt: true,
      updatedAt: true,
    },
  });
  return { items };
}

export async function getProject(id: string, anonId: string) {
  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      messages: { orderBy: { createdAt: "asc" } },
      artifacts: { orderBy: [{ version: "desc" }, { createdAt: "desc" }], take: 40 },
    },
  });
  if (!project) throw new AppError("NOT_FOUND", "项目不存在", 404);
  if (project.anonId !== anonId) throw new AppError("FORBIDDEN", "无权访问该项目", 403);
  return project;
}

export async function renameProject(id: string, anonId: string, title: string) {
  await assertOwned(id, anonId);
  return prisma.project.update({
    where: { id },
    data: { title: title.trim().slice(0, 200) },
    select: {
      id: true,
      title: true,
      status: true,
      selectedArtifactId: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}

export async function assertOwned(id: string, anonId: string) {
  const project = await prisma.project.findUnique({ where: { id } });
  if (!project) throw new AppError("NOT_FOUND", "项目不存在", 404);
  if (project.anonId !== anonId) throw new AppError("FORBIDDEN", "无权访问该项目", 403);
  return project;
}

export async function selectVariant(id: string, anonId: string, artifactId: string) {
  await assertOwned(id, anonId);
  const art = await prisma.artifact.findUnique({ where: { id: artifactId } });
  if (!art || art.projectId !== id) {
    throw new AppError("NOT_FOUND", "产物不存在", 404);
  }
  if (art.variant !== "A" && art.variant !== "B") {
    throw new AppError("BAD_REQUEST", "只能选择 Race 方案 A/B", 400);
  }
  await prisma.project.update({
    where: { id },
    data: { selectedArtifactId: artifactId },
  });
  return { selectedArtifactId: artifactId };
}

/** 回滚到任意历史产物版本 */
export async function restoreArtifact(id: string, anonId: string, artifactId: string) {
  await assertOwned(id, anonId);
  const art = await prisma.artifact.findUnique({ where: { id: artifactId } });
  if (!art || art.projectId !== id) {
    throw new AppError("NOT_FOUND", "产物不存在", 404);
  }
  await prisma.project.update({
    where: { id },
    data: { selectedArtifactId: artifactId, status: "ready" },
  });
  return {
    selectedArtifactId: artifactId,
    artifact: {
      id: art.id,
      version: art.version,
      variant: art.variant,
      content: art.content,
      createdAt: art.createdAt,
    },
  };
}
