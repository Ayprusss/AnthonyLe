import React from 'react';
import { Section } from './ui/Section';
import Halftone from './ui/Halftone';
import './Resume.css';

const FILE = '/Resume_Anthony_Le.pdf';

// What used to be an embedded PDF page rendered by pdf.js. A picture of
// a document is not a document: it could not be searched, it did not
// reflow on a phone, and it cost half a megabyte of JavaScript plus a
// worker fetched from a third-party CDN. A drawing of the page in the
// site's dots says "one page" at a glance; the words say what is on it;
// then the file itself.
const Resume = () => (
    <>
        <Section title="Résumé." />

        <div className="resume-body">
            <div className="resume-text">
                <p className="lead resume-lead">
                    One page: four internships, my degree and selected projects.
                </p>
                <div className="btn-row resume-actions">
                    <a
                        className="btn btn-primary"
                        href={FILE}
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        Open in tab
                    </a>
                    <a
                        className="btn btn-secondary"
                        href={FILE}
                        download="Resume_Anthony_Le.pdf"
                        rel="noopener noreferrer"
                    >
                        Download PDF
                    </a>
                </div>
            </div>
            <Halftone
                className="resume-figure"
                figure="resume"
                label="Drawing of a one-page résumé"
                spacing={6}
            />
        </div>
    </>
);

export default Resume;
