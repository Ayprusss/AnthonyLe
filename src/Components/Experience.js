import { Section } from './ui/Section';
import ExperienceChart from './ExperienceChart';

// start / end are [year, month]; an end of null means the role is
// current. The period text is what the list shows.
const experiences = [
    {
        role: 'Data Analyst Intern',
        company: 'Canada Revenue Agency',
        short: 'CRA',
        start: [2026, 6],
        end: null,
        period: 'June 2026 – Present',
        description: 'Scripted 235 internal workbooks that map onto government databases for data extraction.',
    },
    {
        role: 'Software Developer Intern',
        company: 'Magnet Forensics',
        short: 'Magnet Forensics',
        start: [2025, 9],
        end: [2026, 4],
        period: 'September 2025 – April 2026',
        description: 'Developed and maintained features in Magnet AXIOM, the company’s digital forensics software.',
    },
    {
        role: 'Software Developer Intern',
        company: 'University of Ottawa',
        short: 'uOttawa',
        start: [2025, 1],
        end: [2025, 4],
        period: 'January 2025 – April 2025',
        description: 'Built and maintained the university’s co-op portal and the tools students use around it.',
    },
    {
        role: 'Software Engineering Intern',
        company: 'Canada Revenue Agency',
        short: 'CRA',
        start: [2023, 9],
        end: [2024, 8],
        period: 'September 2023 – August 2024',
        description: 'Developed, tested and maintained UI infrastructure for government products and services.',
    },
];

// Reverse-chronological, on the shared timeline: the dates take the left
// column, so the order can be scanned straight down that edge, and the
// company lines up on the second one — that is the word anyone scanning
// a résumé is actually looking for. The chart above the list shows the
// same four roles against time. The Canada Revenue Agency appears twice
// because those are two separate internships, years apart.
const Experience = () => (
    <>
        <Section title="Experience." />

        <ExperienceChart
            roles={experiences.map((e) => ({ ...e, periodText: e.period }))}
        />

        <div className="records timeline" data-list>
            {experiences.map((exp) => (
                <article className="record" key={`${exp.company}-${exp.period}`}>
                    <p className="micro rec-period">{exp.period}</p>
                    <div className="rec-main">
                        <h3 className="rec-title">{exp.company}</h3>
                        <p className="rec-sub">{exp.role}</p>
                        {exp.description && (
                            <p className="rec-body">{exp.description}</p>
                        )}
                    </div>
                </article>
            ))}
        </div>
    </>
);

export default Experience;
