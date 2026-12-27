import { useId } from 'react';
import { Minus, Pause, Play, Plus, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { getColorway } from '../data/products';
import { cx } from '../lib/format';
import type { ColorwayId, Product, Size } from '../lib/types';

export interface ColorwayPickerProps {
  product: Product;
  value: ColorwayId;
  onChange: (colorId: ColorwayId) => void;
  tone?: 'light' | 'dark';
}

export function ColorwayPicker({
  product,
  value,
  onChange,
  tone = 'light',
}: ColorwayPickerProps) {
  const active = getColorway(product, value);
  const labelId = useId();
  return (
    <div className={cx('field-group', tone === 'dark' && 'tone-dark')}>
      <div className="field-head">
        <span className="field-label" id={labelId}>
          Colour
        </span>
        <span className="field-value" aria-live="polite">
          {active.name}
        </span>
      </div>
      <div className="swatch-row" role="group" aria-labelledby={labelId}>
        {product.colorways.map((color) => (
          <button
            key={color.id}
            type="button"
            className={cx('swatch', value === color.id && 'is-active')}
            aria-pressed={value === color.id}
            aria-label={`${color.name}${value === color.id ? ', selected' : ''}`}
            onClick={() => onChange(color.id)}
          >
            <span className="swatch-dot" style={{ background: color.hex }} />
            <span className="swatch-name">{color.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export interface SizePickerProps {
  sizes: readonly Size[];
  value: Size;
  onChange: (size: Size) => void;
  tone?: 'light' | 'dark';
}

export function SizePicker({ sizes, value, onChange, tone = 'light' }: SizePickerProps) {
  const labelId = useId();
  return (
    <div className={cx('field-group', tone === 'dark' && 'tone-dark')}>
      <div className="field-head">
        <span className="field-label" id={labelId}>
          Size
        </span>
        <span className="field-value" aria-live="polite">
          {value}
        </span>
      </div>
      <div className="size-row" role="group" aria-labelledby={labelId}>
        {sizes.map((size) => (
          <button
            key={size}
            type="button"
            className={cx('size-pill', value === size && 'is-active', size.length > 2 && 'is-wide')}
            aria-pressed={value === size}
            onClick={() => onChange(size)}
          >
            {size}
          </button>
        ))}
      </div>
    </div>
  );
}

export interface StageControlsProps {
  spinning: boolean;
  onToggleSpin: () => void;
  onZoomOut: () => void;
  onZoomIn: () => void;
  onReset: () => void;
}

/** Overlay controls for interactive plates. Every action is a real button, so the 3D viewer is keyboard-friendly. */
export function StageControls({
  spinning,
  onToggleSpin,
  onZoomOut,
  onZoomIn,
  onReset,
}: StageControlsProps) {
  return (
    <div className="stage-tools" role="group" aria-label="3D view controls">
      <button
        type="button"
        className={cx('stage-tool', spinning && 'is-active')}
        aria-pressed={spinning}
        aria-label="Auto-spin"
        onClick={onToggleSpin}
      >
        {spinning ? <Pause size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
        <span>Auto-spin</span>
      </button>
      <button type="button" className="stage-tool is-icon" aria-label="Zoom out" onClick={onZoomOut}>
        <ZoomOut size={17} aria-hidden="true" />
      </button>
      <button type="button" className="stage-tool is-icon" aria-label="Zoom in" onClick={onZoomIn}>
        <ZoomIn size={17} aria-hidden="true" />
      </button>
      <button type="button" className="stage-tool is-icon" aria-label="Reset view" onClick={onReset}>
        <RotateCcw size={16} aria-hidden="true" />
      </button>
    </div>
  );
}

export function QuantityStepper({
  qty,
  max,
  onChange,
  label,
}: {
  qty: number;
  max: number;
  onChange: (next: number) => void;
  label: string;
}) {
  return (
    <div className="stepper" role="group" aria-label={label}>
      <button
        type="button"
        className="stepper-btn"
        aria-label={`Decrease quantity for ${label}`}
        disabled={qty <= 1}
        onClick={() => onChange(qty - 1)}
      >
        <Minus size={15} aria-hidden="true" />
      </button>
      <span className="stepper-value" aria-live="polite">
        {qty}
      </span>
      <button
        type="button"
        className="stepper-btn"
        aria-label={`Increase quantity for ${label}`}
        disabled={qty >= max}
        onClick={() => onChange(qty + 1)}
      >
        <Plus size={15} aria-hidden="true" />
      </button>
    </div>
  );
}
