import { useMemo, useState } from 'react';

const CATEGORY_LABELS = {
  all: 'All',
  core: 'Core JS',
  frontend: 'Frontend',
  backend: 'Backend & Node',
  data: 'Data',
  tooling: 'Tooling',
};

export function SkillsMatrix({ skills = [] }) {
  const [selectedCategory, setSelectedCategory] = useState('all');

  const categories = useMemo(() => {
    const found = Array.from(new Set(skills.map((s) => s.category).filter(Boolean)));
    return ['all', ...found];
  }, [skills]);

  const filteredSkills = useMemo(() => {
    if (selectedCategory === 'all') return skills;
    return skills.filter((skill) => skill.category === selectedCategory);
  }, [skills, selectedCategory]);

  return (
    <section id="skills" className="section" aria-labelledby="skills-heading">
      <div className="container">
        <div className="section-header">
          <div>
            <p className="section-kicker">// 02. CAPABILITIES</p>
            <h2 id="skills-heading" className="section-title">
              JavaScript Stack &amp; Tooling
            </h2>
            <p className="section-subtitle">
              Filter by engineering layer—from React client architecture to Node.js services and persistence.
            </p>
          </div>
        </div>

        <div className="filter-row" role="group" aria-label="Filter skills by category">
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              className="filter-pill"
              aria-pressed={selectedCategory === category}
              onClick={() => setSelectedCategory(category)}
            >
              <span>{CATEGORY_LABELS[category] || category}</span>
              <span className="mono" style={{ opacity: 0.75 }}>
                {category === 'all'
                  ? skills.length
                  : skills.filter((s) => s.category === category).length}
              </span>
            </button>
          ))}
        </div>

        <div className="skills-grid">
          {filteredSkills.map((skill) => (
            <article key={skill.name} className="surface-card">
              <div className="skill-card__top">
                <h3 className="skill-name">{skill.name}</h3>
                <span className="skill-level">{skill.level}</span>
              </div>
              <p className="skill-summary">{skill.summary}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
