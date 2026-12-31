import React from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'whatsapp' | 'ghost';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-brand-brown text-brand-canvas border border-brand-brown hover:bg-brand-brown-hover hover:border-brand-gold',
  secondary:
    'bg-transparent text-brand-brown border border-brand-brown hover:bg-brand-surface',
  whatsapp:
    'bg-brand-surface text-brand-brown border border-brand-gold-accessible hover:bg-brand-blush/60',
  ghost:
    'bg-transparent text-brand-brown hover:bg-brand-surface/70 border border-transparent',
};

export function Button({
  variant = 'primary',
  fullWidth = false,
  className = '',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[2px] px-5 py-2.5 text-sm font-medium transition-all duration-300 ease-luxury disabled:cursor-not-allowed disabled:opacity-45 ${VARIANT_CLASSES[variant]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
