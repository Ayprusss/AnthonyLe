import React from 'react';
import { Section } from './ui/Section';
import Halftone from './ui/Halftone';
import './Hobbies.css';

// All six are on the page, each with its drawing.
//
// These used to live in a carousel, which meant five of the six were
// hidden behind an arrow at any moment — a lot of interaction spent
// concealing six short paragraphs from someone who came here to read
// them. Climbing leads because it is the one he actually does most.
const hobbies = [
    {
        figure: 'climbing',
        name: 'Rock Climbing',
        blurb: 'V6/V7 climber',
        meta: { label: 'Discipline', value: 'Bouldering' },
        note: 'Drawing of a climbing wall with one route picked out',
    },
    {
        figure: 'music',
        name: 'Music',
        blurb: 'I go deep on the genres I love and try to stay curious about the ones I don’t.',
        meta: { label: 'On repeat', value: 'Underground rap' },
        href: 'https://open.spotify.com/user/22qrv4t4f3u3nxmxtgiybk6ui?si=6f49106d14154a20',
        linkLabel: 'Open playlist',
        note: 'Drawing of a record under its tonearm',
    },
    {
        figure: 'gaming',
        name: 'Gaming',
        blurb: 'Far too long on my first Elden Ring playthrough, and far too many hours in League of Legends and Valorant.',
        meta: { label: 'Genre', value: 'Competitive and RPG' },
        href: 'https://steamcommunity.com/id/Ayprusss/',
        linkLabel: 'View library',
        note: 'Drawing of a game controller',
    },
    {
        figure: 'fashion',
        name: 'Fashion',
        blurb: 'Pulled in during the Hypebeast years. My style has moved on since, and some outfits along the way were questionable.',
        meta: { label: 'Leaning', value: 'Archive, Japanese and Korean designers' },
        href: 'https://www.grailed.com/Ayprusss',
        linkLabel: 'View listings',
        note: 'Drawing of a coat on a hanger',
    },
    {
        figure: 'exercising',
        name: 'Exercising',
        blurb: 'I climb more than I lift these days, which I maintain is the same thing.',
        meta: { label: 'Focus', value: 'Upper/lower split' },
        note: 'Drawing of a dumbbell',
    },
    {
        figure: 'hiking',
        name: 'Hiking',
        blurb: 'It has been a while. I want to get a lot of trips in before my back gives out.',
        meta: null,
        note: 'Drawing of two mountains and a trail',
    },
];

const Detail = ({ meta }) =>
    meta ? (
        <p className="hobby-meta">
            <span className="pair-label">{meta.label}</span>
            <span className="pair-value">{meta.value}</span>
        </p>
    ) : null;

// A drawing in the side column, the words beside it: the same two
// columns as the timelines, so the personal page keeps the professional
// one's left edges.
const Hobbies = () => (
    <>
        <Section title="Hobbies." lead="What I get up to away from a keyboard." />

        <div className="records hobbies" data-list>
            {hobbies.map((hobby, i) => (
                <article
                    className={`record hobby${i === 0 ? ' lead-record' : ''}`}
                    key={hobby.name}
                >
                    <Halftone
                        className="hobby-figure"
                        figure={hobby.figure}
                        label={hobby.note}
                        spacing={i === 0 ? 7 : 6}
                    />
                    <div className="hobby-text">
                        <h3 className="rec-title">{hobby.name}</h3>
                        <p className="rec-body">{hobby.blurb}</p>
                        <Detail meta={hobby.meta} />
                        {hobby.href && (
                            <p className="link-row hobby-link">
                                <a href={hobby.href} target="_blank" rel="noopener noreferrer">
                                    {hobby.linkLabel}
                                </a>
                            </p>
                        )}
                    </div>
                </article>
            ))}
        </div>
    </>
);

export default Hobbies;
