import React from 'react';

export const ProductColorFiltersSvg: React.FC = () => (
  <svg
    width="0"
    height="0"
    aria-hidden="true"
    className="absolute pointer-events-none opacity-0"
  >
    <defs>
      {/* Matte Black: turns sky-blue pixels (B > R) dark charcoal while keeping neutral white pixels bright white */}
      <filter id="ms-recolor-black" colorInterpolationFilters="sRGB">
        <feColorMatrix
          type="matrix"
          values="
            1.65  0.35 -1.00  0  0
            1.65  0.35 -1.00  0  0
            1.65  0.35 -1.00  0  0
            0     0     0     1  0
          "
        />
      </filter>

      {/* Crimson Red: shifts sky-blue object into rich crimson red while preserving neutral white background */}
      <filter id="ms-recolor-red" colorInterpolationFilters="sRGB">
        <feColorMatrix
          type="matrix"
          values="
            0.12  0.14  0.78  0  0
            1.55  0.25 -0.82  0  0
            1.45  0.22 -0.68  0  0
            0     0     0     1  0
          "
        />
      </filter>

      {/* Pearl White: neutralizes blue saturation into bright clean off-white */}
      <filter id="ms-recolor-white" colorInterpolationFilters="sRGB">
        <feColorMatrix
          type="matrix"
          values="
            0.34  0.34  0.32  0  0.03
            0.33  0.36  0.31  0  0.03
            0.32  0.34  0.34  0  0.03
            0     0     0     1  0
          "
        />
      </filter>

      {/* Mint Green: shifts sky-blue into fresh emerald/mint while leaving neutral white untouched */}
      <filter id="ms-recolor-mint" colorInterpolationFilters="sRGB">
        <feColorMatrix
          type="matrix"
          values="
            1.28  0.18 -0.46  0  0
            0.14  0.56  0.34  0  0
            0.55  0.12  0.36  0  0
            0     0     0     1  0
          "
        />
      </filter>
    </defs>
  </svg>
);
