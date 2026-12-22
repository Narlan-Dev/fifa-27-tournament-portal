import { ReactNode } from 'react';

interface SectionHeaderProps {
  number: string;
  eyebrow: ReactNode;
  title: ReactNode;
  description: ReactNode;
  actions?: ReactNode;
}

export default function SectionHeader({ number, eyebrow, title, description, actions }: SectionHeaderProps) {
  return (
    <div className="section-head">
      <div className="section-index" aria-hidden="true">
        {number}
      </div>
      <div className="section-title">
        <p className="section-eyebrow">{eyebrow}</p>
        <h2>{title}</h2>
        <p className="section-desc">{description}</p>
      </div>
      {actions && <div className="section-actions">{actions}</div>}
    </div>
  );
}
