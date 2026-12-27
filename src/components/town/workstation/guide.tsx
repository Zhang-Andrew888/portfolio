import type { Project } from '../../../content/schemas';
import { PROJECT_SOURCE_LABEL, PROJECT_STACK_LABEL } from '../../../data/site';
import { SKILL_ICON_PATHS } from '../../../data/skill-icons';
import type { RoomGuide } from '../room/RoomOverlay';
import type { Board, Stand } from './benches';

function ProjectCard({ project }: { project: Project }) {
  return (
    <>
      <p className="room-kicker">{project.contextBadge}</p>
      <h2>{project.name}</h2>
      <p>{project.description}</p>
      <ul className="room-stack" aria-label={PROJECT_STACK_LABEL}>
        {project.techStack.map((tech) => (
          <li key={tech}>{tech}</li>
        ))}
      </ul>
      {project.sourceUrl && (
        <a
          className="room-link"
          href={project.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${PROJECT_SOURCE_LABEL} code for ${project.name}`}
        >
          {PROJECT_SOURCE_LABEL}
        </a>
      )}
    </>
  );
}

function SkillsCard({ board }: { board: Board }) {
  return (
    <>
      <h2>{board.group}</h2>
      <ul className="room-skills">
        {board.tags.map(({ skill }) => (
          <li key={skill.name}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={SKILL_ICON_PATHS[skill.icon]} />
            </svg>
            {skill.name}
          </li>
        ))}
      </ul>
    </>
  );
}

export function workstationGuide(stands: Stand[], boards: Board[]): RoomGuide {
  return {
    hint: 'Drag to look around. Click a project or a skill board.',
    items: [
      ...stands.map(({ project: { id, name } }) => ({ id, name, label: name })),
      ...boards.map(({ id, group }) => ({ id, name: `Skills: ${group}`, label: group })),
    ],
    card(item) {
      const stand = stands.find(({ project }) => project.id === item);
      if (stand) return <ProjectCard project={stand.project} />;
      const board = boards.find(({ id }) => id === item);
      return board && <SkillsCard board={board} />;
    },
  };
}
