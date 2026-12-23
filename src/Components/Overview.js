import React from 'react';
import './Overview.css';

// The opening screen.
//
// The name is the only thing on the site set in capitals and the only
// thing allowed to be loud, which is what makes it read as a nameplate
// rather than as a label. Everything under it is quiet on purpose.
//
// What follows the name differs by session, because the toggle changing
// what he tells you about himself is the entire reason there are two
// sessions. Same shape, same rhythm, different answer. The lead says
// what he does; the facts underneath each add something the lead does
// not, so nothing on the first screen is said twice.

const PROFILES = [
    { label: 'GitHub',   href: 'https://github.com/Ayprusss' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/anthonykhle/' },
];

const COPY = {
    professional: {
        blurb: 'Software developer. I build full-stack web apps and the data tooling behind them.',
        resume: true,
        facts: [
            { label: 'Now',        value: 'Data analyst intern, Canada Revenue Agency' },
            { label: 'Studying',   value: 'Computer science, University of Ottawa, final year' },
            { label: 'Working in', value: 'Python, TypeScript, C#, React' },
            { label: 'Open to',    value: 'New-grad roles and summer 2027 internships' },
        ],
    },
    personal: {
        blurb: 'Off the clock I climb, lift, play too many games and listen to a lot of underground rap.',
        resume: false,
        facts: [
            { label: 'Climbing',  value: 'V5, working on a first V6' },
            { label: 'On repeat', value: 'Underground rap' },
            { label: 'Playing',   value: 'Elden Ring, Valorant, League of Legends' },
            { label: 'Based in',  value: 'Ottawa, Canada' },
        ],
    },
};

const Overview = ({ theme }) => {
    const { blurb, resume, facts } = COPY[theme] || COPY.professional;

    return (
        <div className="overview">
            <h1 className="overview-name arrive">
                <span>Anthony</span>
                <span>Le</span>
            </h1>

            <p className="lead overview-blurb arrive">{blurb}</p>

            <div className="overview-actions arrive">
                <div className="btn-row">
                    <a className="btn btn-primary" href="#contact">Contact</a>
                    {resume && (
                        <a
                            className="btn btn-secondary"
                            href="/Resume_Anthony_Le.pdf"
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            Résumé (PDF)
                        </a>
                    )}
                </div>
                <ul className="link-row overview-profiles">
                    {PROFILES.map(({ label, href }) => (
                        <li key={label}>
                            <a href={href} target="_blank" rel="noopener noreferrer">{label}</a>
                        </li>
                    ))}
                </ul>
            </div>

            <dl className="pairs overview-facts arrive">
                {facts.map(({ label, value }) => (
                    <div key={label}>
                        <dt className="pair-label">{label}</dt>
                        <dd className="pair-value">{value}</dd>
                    </div>
                ))}
            </dl>
        </div>
    );
};

export default Overview;
