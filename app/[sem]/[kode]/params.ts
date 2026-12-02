import { allCourses, getCourse } from "@/lib/content";

export type P = { params: Promise<{ sem: string; kode: string }> };
export const courseParams = () => allCourses().map((c) => ({ sem: c.sem, kode: c.slug }));
export const load = async (p: P["params"]) => {
  const { sem, kode } = await p;
  return getCourse(sem, kode);
};
