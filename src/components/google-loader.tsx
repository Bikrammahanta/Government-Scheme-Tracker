import React from 'react';

export default function GoogleLoader() {
  return (
    <div role="status" aria-label="Loading..." className="flex items-center gap-1.5 py-1.5 px-1 inline-flex">
      <span className="google-dot google-dot-1" />
      <span className="google-dot google-dot-2" />
      <span className="google-dot google-dot-3" />
      <span className="google-dot google-dot-4" />
      <span className="sr-only">Loading...</span>
    </div>
  );
}
