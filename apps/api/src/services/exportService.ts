import { prisma } from "../lib/prisma.js";
import { AppError } from "../lib/errors.js";
import { assertOwned } from "./projectService.js";

export async function exportHtml(projectId: string, anonId: string) {
  const project = await assertOwned(projectId, anonId);
  if (!project.selectedArtifactId) {
    throw new AppError("BAD_REQUEST", "没有可导出的产物", 400);
  }
  const artifact = await prisma.artifact.findUnique({
    where: { id: project.selectedArtifactId },
  });
  if (!artifact) throw new AppError("NOT_FOUND", "产物不存在", 404);
  return {
    filename: `biubiu-${projectId}-v${artifact.version}.html`,
    content: artifact.content,
  };
}
