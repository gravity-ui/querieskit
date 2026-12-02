import React from 'react';

/** Transpose glyph from the Result toolbar design. */
export function TransposeIcon(props: React.SVGProps<SVGSVGElement>) {
    return (
        <svg
            {...props}
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
        >
            <g stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <rect x="1.5" y="2.5" width="4" height="12" rx="1" />
                <rect x="8.5" y="1.5" width="5" height="4" rx="1" />
                <path d="M13.5 8v2a2 2 0 0 1-2 2h-3m2-2-2 2 2 2" />
            </g>
        </svg>
    );
}
