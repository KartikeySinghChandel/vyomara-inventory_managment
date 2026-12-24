import React, { useEffect, useRef } from 'react';
import JsBarcode from 'jsbarcode';

interface BarcodeSvgProps {
  value: string;
  height?: number;
  width?: number;
  fontSize?: number;
  displayValue?: boolean;
  className?: string;
}

export const BarcodeSvg: React.FC<BarcodeSvgProps> = ({
  value,
  height = 46,
  width = 1.6,
  fontSize = 11,
  displayValue = true,
  className = '',
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (!svgRef.current || !value.trim()) return;
    try {
      JsBarcode(svgRef.current, value.trim(), {
        format: 'CODE128',
        lineColor: '#1C1D1F',
        background: '#FFFFFF',
        width,
        height,
        fontSize,
        font: 'JetBrains Mono, monospace',
        displayValue,
        margin: 4,
      });
    } catch {
      // Invalid barcode characters ignored gracefully
    }
  }, [value, height, width, fontSize, displayValue]);

  return <svg ref={svgRef} className={className} />;
};
