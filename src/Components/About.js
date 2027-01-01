import React, { useState } from 'react';
import { Section } from './ui/Section';
import './About.css';

const paragraphs = [
    'I’m in my final year of computer science at the University of Ottawa.',
    'Next I want to move from Ottawa to Toronto, so I’m looking for summer 2027 internships and full-time roles there.',
];

const facts = [
    { label: 'Based in',      value: 'Ottawa, Canada' },
    { label: 'Heading to',    value: 'Toronto' },
    { label: 'Off the clock', value: 'Climbing, hiking, the gym, fashion, gaming, music' },
];

const About = () => {
    // The portrait is a real file in public/, but if it ever goes
    // missing the figure removes itself rather than leaving a broken
    // frame and a caption describing nothing.
    const [hasPortrait, setHasPortrait] = useState(true);

    return (
        <>
            <Section title="About." />

            <div className="about-detail">
                {hasPortrait && (
                    <figure className="about-portrait">
                        <img
                            src="/about-portrait-800.jpg"
                            width="800"
                            height="1067"
                            loading="lazy"
                            decoding="async"
                            alt="Anthony Le in a lift, in a black hood and scarf, holding up his phone to the mirror"
                            onError={() => setHasPortrait(false)}
                        />
                    </figure>
                )}

                <div className="about-text">
                    <div className="prose about-prose">
                        {paragraphs.map((text) => <p key={text.slice(0, 24)}>{text}</p>)}
                    </div>

                    <dl className="pairs about-facts">
                        {facts.map(({ label, value }) => (
                            <div key={label}>
                                <dt className="pair-label">{label}</dt>
                                <dd className="pair-value">{value}</dd>
                            </div>
                        ))}
                    </dl>
                </div>
            </div>
        </>
    );
};

export default About;
