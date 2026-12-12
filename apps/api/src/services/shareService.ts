import { prisma } from "../lib/prisma.js";
import { AppError } from "../lib/errors.js";
import { assertOwned } from "./projectService.js";

export async function createShare(projectId: string, anonId: string) {
  const project = await assertOwned(projectId, anonId);
  if (!project.selectedArtifactId) {
    throw new AppError("BAD_REQUEST", "当前没有可分享的预览产物", 400);
  }
  const share = await prisma.share.create({
    data: {
      projectId,
      artifactId: project.selectedArtifactId,
    },
  });
  return {
    id: share.id,
    urlPath: `/share/${share.id}`,
  };
}

export async function getShare(shareId: string) {
  const share = await prisma.share.findUnique({
    where: { id: shareId },
    include: {
      project: { select: { title: true } },
      artifact: { select: { id: true, content: true } },
    },
  });
  if (!share) throw new AppError("NOT_FOUND", "分享不存在", 404);
  return {
    id: share.id,
    title: share.project.title,
    artifact: share.artifact,
    createdAt: share.createdAt,
  };
}
