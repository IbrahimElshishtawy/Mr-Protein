import React from 'react';

interface EmptyStateProps {
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[2px] border border-brand-border bg-brand-surface/50 px-6 py-14 text-center">
      <h3 className="text-lg font-semibold text-brand-brown">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-brand-taupe">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
