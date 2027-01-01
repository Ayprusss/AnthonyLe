import React from 'react';
import { Section } from './ui/Section';
import Halftone from './ui/Halftone';
import './Projects.css';

// Each project is one sentence on what it does, at most five tools, and
// where to see it. Each also has a figure (ui/figures.js): on a desktop
// the ambient panel draws the project you are reading, large, beside
// the column; everywhere else the same drawing sits in the record.
export const projects = [
    {
        id: 'gladius',
        title: 'Gladius',
        description:
            'A multi-agent AI pipeline: three Claude Code agents plan, implement and review a Jira ticket, handing off in validated JSON.',
        tech: ['Python', 'Claude Code', 'Pydantic', 'MCP'],
        github: 'https://github.com/Ayprusss/Gladius',
        note: 'Drawing of a ticket passing a planner, an implementer and a reviewer',
    },
    {
        id: 'crux',
        title: 'Crux',
        description:
            'A community map of climbing spots, seeded from OpenStreetMap, where climbers add crags and moderators approve them.',
        tech: ['Next.js', 'TypeScript', 'MapLibre GL', 'PostGIS', 'Supabase'],
        github: 'https://github.com/Ayprusss/crux',
        note: 'Drawing of a contour map with clustered climbing spots and a pin',
    },
    {
        id: 'dejavu',
        title: 'dejavu',
        description:
            'A full webstore mocking "Vuja De": checkout through Stripe, and deploys that roll themselves back on a failed smoke test.',
        tech: ['Vite.js', 'Express', 'Supabase', 'Stripe'],
        github: 'https://github.com/Ayprusss/dejavu',
        live: 'https://dejavu-seven.vercel.app/',
        note: 'Drawing of a storefront with a grid of six products',
    },
    {
        id: 'nine-vicious',
        title: 'Nine Vicious Detector',
        description:
            'Spots two of rapper Nine Vicious’s hand signs on a live webcam with a custom-trained YOLO model, then opens the matching music video.',
        tech: ['Python', 'Ultralytics YOLOv8n', 'OpenCV', 'MediaPipe', 'Roboflow'],
        github: 'https://github.com/Ayprusss/9-vicious-detector',
        note: 'Drawing of a webcam frame with a hand sign inside a detection box',
    },
    {
        id: 'ppp',
        title: 'PPP Tailoring Courier',
        description:
            'A UI-focused storefront for a tailoring courier service, built for SEG 3125, with a chatbot and a responsive layout.',
        tech: ['React', 'JavaScript', 'CSS'],
        github: 'https://github.com/Ayprusss/PPPTAILORINGCOURIER',
        live: 'https://ppptailoringcourier.vercel.app/',
        note: 'Drawing of a garment, a chat bubble and a parcel',
    },
];

// Links are labelled by where they go rather than by an icon, because
// "Source" and "Live site" are two different promises and a pair of
// unlabelled glyphs makes the reader guess which is which.
const ProjectLinks = ({ project }) => (
    <div className="link-row proj-links">
        {project.github && (
            <a href={project.github} target="_blank" rel="noopener noreferrer">
                Source<span className="sr-only"> for {project.title}</span>
            </a>
        )}
        {project.live && (
            <a href={project.live} target="_blank" rel="noopener noreferrer">
                Live site<span className="sr-only"> for {project.title}</span>
            </a>
        )}
    </div>
);

// The first project is given room and the rest follow. Five equal
// panels tell a reader that five things matter equally, which is never
// true; ranking them is the most useful thing this section can do.
const Projects = () => (
    <>
        <Section title="Projects." lead="Things I built outside of work." />

        <div className="records projects" data-figures data-list>
            {projects.map((project, i) => (
                <article
                    className={`record project${i === 0 ? ' lead-record' : ''}`}
                    key={project.id}
                    data-figure={project.id}
                    data-title={project.title}
                    data-note={project.note}
                >
                    <Halftone
                        className="proj-figure"
                        figure={project.id}
                        label={project.note}
                    />
                    <div className="proj-text">
                        <h3 className="rec-title">{project.title}</h3>
                        <p className="rec-body">{project.description}</p>
                        <p className="inline-list proj-tech">
                            {project.tech.map((t) => <span key={t}>{t}</span>)}
                        </p>
                        <ProjectLinks project={project} />
                    </div>
                </article>
            ))}
        </div>
    </>
);

export default Projects;
