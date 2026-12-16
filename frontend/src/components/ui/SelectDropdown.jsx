import React, { useId, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

const optionText = (node) => {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(optionText).join('');
  if (React.isValidElement(node)) return optionText(node.props.children);
  return '';
};

/** Native-select-compatible dropdown with a consistently branded option menu. */
export const SelectDropdown = ({ value, onChange, className = 'form-select', style, children, ...props }) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const listId = useId();
  const options = React.Children.toArray(children)
    .filter((child) => React.isValidElement(child) && child.type === 'option')
    .map((child) => ({
      value: child.props.value ?? optionText(child.props.children),
      label: optionText(child.props.children),
      disabled: child.props.disabled,
      key: child.key
    }));
  const selected = options.find((option) => String(option.value) === String(value)) || options[0];

  const choose = (option) => {
    if (option.disabled) return;
    onChange?.({ target: { value: String(option.value) } });
    setOpen(false);
  };

  return (
    <div
      ref={rootRef}
      style={{ position: 'relative', width: style?.width ?? '100%', minWidth: style?.minWidth ?? 0, flex: style?.flex }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          setOpen(false);
          event.stopPropagation();
        }
      }}
    >
      <button
        {...props}
        type="button"
        className={className}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((current) => !current)}
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', textAlign: 'left', ...style }}
      >
        <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{selected?.label || ''}</span>
        <ChevronDown size={16} aria-hidden="true" style={{ flexShrink: 0, transform: open ? 'rotate(180deg)' : undefined, transition: 'transform var(--transition-fast)' }} />
      </button>
      {open && (
        <div id={listId} role="listbox" aria-label={props['aria-label'] || 'Select an option'} style={{ position: 'absolute', top: 'calc(100% + 4px)', left: 0, right: 0, maxHeight: 'min(240px, 35vh)', overflowY: 'auto', overscrollBehavior: 'contain', zIndex: 20, border: '1px solid var(--border-beige)', borderRadius: 'var(--radius-sm)', background: 'var(--white)', boxShadow: 'var(--shadow-sm)' }}>
          {options.map((option) => {
            const isSelected = String(option.value) === String(value);
            return (
              <button
                key={option.key ?? String(option.value)}
                type="button"
                role="option"
                aria-selected={isSelected}
                disabled={option.disabled}
                className="expense-category-option"
                onClick={() => choose(option)}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', width: '100%', padding: '0.5rem 0.75rem', textAlign: 'left', lineHeight: 1.4 }}
              >
                <span style={{ minWidth: 0, overflowWrap: 'anywhere' }}>{option.label}</span>
                {isSelected && <Check size={16} aria-hidden="true" style={{ flexShrink: 0 }} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
