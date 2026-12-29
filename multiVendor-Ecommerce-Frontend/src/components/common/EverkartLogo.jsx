import React from 'react';

export const EverkartLogo = ({
  variant = 'dark',
  className = '',
}) => {
  const isLight = variant === 'light';
  const src = isLight ? '/images/everkart-logo-white.png' : '/images/everkart-logo.png';

  return (
    <img
      src={src}
      alt="Everkart"
      draggable={false}
      className={`h-[44px] w-auto object-contain select-none block ${className}`}
    />
  );
};

export default EverkartLogo;
