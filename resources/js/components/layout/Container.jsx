import React from 'react';

export default function Container({ children, className = '' }) {
    return <div className={`mx-auto max-w-[1520px] px-4 md:px-6 lg:px-10 ${className}`}>{children}</div>;
}
