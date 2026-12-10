import { describe, expect, it } from "vitest";
import { PROJECT_CATEGORIES } from "./related-projects";

describe("project catalog", () => {
  it("uses unique slugs and https URLs on bookchaowalit.com", () => {
    const projects = PROJECT_CATEGORIES.flatMap((category) => category.projects);
    // 43 before the 2026-12-10 archive; the 18 paused sites are gone, so 25 remain.
    expect(projects.length).toBe(25);
    expect(new Set(projects.map((project) => project.slug)).size).toBe(projects.length);
    for (const project of projects) expect(project.url).toMatch(/^https:\/\/([a-z0-9-]+\.)?bookchaowalit\.com(\/[a-z0-9-]+)?$/);
  });

  it("gives every project a one-line description that ends with a full stop", () => {
    const projects = PROJECT_CATEGORIES.flatMap((category) => category.projects);
    for (const project of projects) expect(project.description).toMatch(/^[^\n]{10,140}\.$/);
  });

  it("keeps no empty category, so every brief has a category to score", () => {
    for (const category of PROJECT_CATEGORIES) expect(category.projects.length).toBeGreaterThan(0);
  });

  it("no longer points at retired *.vercel.app hosts", () => {
    expect(JSON.stringify(PROJECT_CATEGORIES)).not.toContain("vercel.app");
  });
});
