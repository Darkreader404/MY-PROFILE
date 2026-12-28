import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const DEFAULT_PROFILE_PATH = path.resolve(__dirname, '../data/profile.json');

/**
 * Creates a file-backed profile data store that automatically reloads when
 * profile.json changes on disk.
 *
 * @param {string} [filePath] - Path to the profile JSON file.
 */
export function createProfileStore(filePath = DEFAULT_PROFILE_PATH) {
  let cachedMtimeMs = -1;
  let cachedData = null;

  async function loadProfile() {
    const stat = await fs.stat(filePath);
    if (cachedData && stat.mtimeMs === cachedMtimeMs) {
      return cachedData;
    }

    const raw = await fs.readFile(filePath, 'utf8');
    const parsed = JSON.parse(raw);

    if (!parsed || typeof parsed !== 'object' || !parsed.identity) {
      throw new Error('Invalid profile.json structure: missing "identity" object.');
    }

    cachedData = {
      identity: parsed.identity,
      highlights: Array.isArray(parsed.highlights)
        ? parsed.highlights
            .filter((item) =>
              item &&
              typeof item.id === 'string' && item.id.trim() &&
              typeof item.label === 'string' && item.label.trim() &&
              ((typeof item.value === 'string' && item.value.trim()) ||
                Number.isFinite(item.value))
            )
            .map((item) => ({
              ...item,
              detail: typeof item.detail === 'string' ? item.detail : '',
            }))
        : [],
      skills: Array.isArray(parsed.skills)
        ? parsed.skills
            .filter((skill) =>
              skill &&
              typeof skill.name === 'string' && skill.name.trim() &&
              typeof skill.category === 'string' && skill.category.trim()
            )
            .map((skill) => ({
              ...skill,
              level: typeof skill.level === 'string' ? skill.level : '',
              summary: typeof skill.summary === 'string' ? skill.summary : '',
            }))
        : [],
      projects: Array.isArray(parsed.projects)
        ? parsed.projects
            .filter((project) =>
              project &&
              typeof project.slug === 'string' && project.slug.trim() &&
              typeof project.title === 'string' && project.title.trim()
            )
            .map((project) => ({
              ...project,
              stack: Array.isArray(project.stack)
                ? project.stack.filter((item) => typeof item === 'string').map((item) => item.trim()).filter(Boolean)
                : [],
              architecture: Array.isArray(project.architecture)
                ? project.architecture.filter((note) => typeof note === 'string' && note.trim())
                : [],
              metrics: Array.isArray(project.metrics)
                ? project.metrics.filter((metric) =>
                    metric &&
                    typeof metric.label === 'string' && metric.label.trim() &&
                    ((typeof metric.value === 'string' && metric.value.trim()) ||
                      Number.isFinite(metric.value))
                  )
                : [],
            }))
        : [],
      experience: Array.isArray(parsed.experience)
        ? parsed.experience
            .filter((entry) =>
              entry &&
              typeof entry.commit === 'string' && entry.commit.trim() &&
              typeof entry.role === 'string' && entry.role.trim()
            )
            .map((entry) => ({
              ...entry,
              ref: typeof entry.ref === 'string' ? entry.ref : '',
              organization: typeof entry.organization === 'string' ? entry.organization : '',
              period: typeof entry.period === 'string' ? entry.period : '',
              summary: typeof entry.summary === 'string' ? entry.summary : '',
              highlights: Array.isArray(entry.highlights)
                ? entry.highlights.filter((item) => typeof item === 'string' && item.trim())
                : [],
              stack: Array.isArray(entry.stack)
                ? entry.stack.filter((item) => typeof item === 'string' && item.trim())
                : [],
            }))
        : [],
      updatedAt: stat.mtime.toISOString(),
    };
    cachedMtimeMs = stat.mtimeMs;
    return cachedData;
  }

  async function getBundle() {
    return loadProfile();
  }

  async function getProfileSummary() {
    const data = await loadProfile();
    return {
      identity: data.identity,
      highlights: data.highlights,
      counts: {
        projects: data.projects.length,
        featuredProjects: data.projects.filter((project) => project.featured).length,
        skills: data.skills.length,
        experience: data.experience.length,
      },
      updatedAt: data.updatedAt,
    };
  }

  async function getProjects({ tag, featured, q } = {}) {
    const data = await loadProfile();
    const normalizedTag = tag ? String(tag).trim().toLowerCase() : '';
    const normalizedQuery = q ? String(q).trim().toLowerCase() : '';
    const filterFeatured =
      featured === 'true' || featured === true
        ? true
        : featured === 'false' || featured === false
          ? false
          : null;

    const allTags = Array.from(
      new Set(
        data.projects.flatMap((project) => project.stack)
      )
    );

    const items = data.projects.filter((project) => {
      if (filterFeatured !== null && Boolean(project.featured) !== filterFeatured) {
        return false;
      }

      if (normalizedTag && normalizedTag !== 'all') {
        const stackMatch = project.stack.some(
          (item) => item.toLowerCase() === normalizedTag
        );
        const categoryMatch =
          String(project.category || '').toLowerCase() === normalizedTag;
        if (!stackMatch && !categoryMatch) {
          return false;
        }
      }

      if (normalizedQuery) {
        const haystack = [
          project.title,
          project.tagline,
          project.summary,
          project.category,
          ...project.stack,
        ]
          .join(' ')
          .toLowerCase();

        if (!haystack.includes(normalizedQuery)) {
          return false;
        }
      }

      return true;
    });

    return {
      items,
      total: data.projects.length,
      filtered: items.length,
      availableTags: allTags,
    };
  }

  async function getProjectBySlug(slug) {
    const data = await loadProfile();
    const target = String(slug || '').trim().toLowerCase();
    return (
      data.projects.find((project) => String(project.slug).toLowerCase() === target) ||
      null
    );
  }

  async function getSkills({ category } = {}) {
    const data = await loadProfile();
    const normalizedCategory = category ? String(category).trim().toLowerCase() : '';
    const categories = Array.from(
      new Set(data.skills.map((skill) => skill.category).filter(Boolean))
    );

    const items =
      normalizedCategory && normalizedCategory !== 'all'
        ? data.skills.filter(
            (skill) => String(skill.category || '').toLowerCase() === normalizedCategory
          )
        : data.skills;

    return {
      items,
      categories,
      total: data.skills.length,
    };
  }

  async function getExperience() {
    const data = await loadProfile();
    return {
      items: data.experience,
      total: data.experience.length,
    };
  }

  return {
    getBundle,
    getProfileSummary,
    getProjects,
    getProjectBySlug,
    getSkills,
    getExperience,
  };
}
