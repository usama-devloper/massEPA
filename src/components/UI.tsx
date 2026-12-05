/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown, ChevronUp } from 'lucide-react';

interface SectionProps {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
  showHeader?: boolean;
}

export const CollapsibleSection: React.FC<SectionProps> = ({ 
  title, 
  children, 
  defaultOpen = true,
  showHeader = true 
}) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className={`mb-4 ${showHeader ? 'border border-gray-200' : ''}`}>
      {showHeader && (
        <div 
          className="section-header"
          onClick={() => setIsOpen(!isOpen)}
          aria-expanded={isOpen}
        >
          <span>{title}</span>
          {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </div>
      )}
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeInOut" }}
            className="overflow-hidden bg-white"
          >
            <div className="p-4 space-y-3">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export const FieldGroup: React.FC<{
  label: string;
  children: React.ReactNode;
  labelClassName?: string;
  className?: string;
  flagValue?: 'critical' | 'moderate' | 'confirmed' | null;
  onFlagChange?: (val: 'critical' | 'moderate' | 'confirmed' | null) => void;
}> = ({ label, children, labelClassName, className, flagValue, onFlagChange }) => {
  // Label styles
  let labelBadgeClass = `text-[11px] font-bold text-gray-500 uppercase tracking-wider block`;
  if (flagValue === 'critical') {
    labelBadgeClass = "px-1.5 py-0.5 bg-red-50 text-red-700 font-bold border border-red-200 rounded-sm text-[10px] uppercase tracking-wider block text-center";
  } else if (flagValue === 'moderate') {
    labelBadgeClass = "px-1.5 py-0.5 bg-amber-50 text-amber-700 font-bold border border-amber-200 rounded-sm text-[10px] uppercase tracking-wider block text-center";
  } else if (flagValue === 'confirmed') {
    labelBadgeClass = "px-1.5 py-0.5 bg-green-50 text-green-700 font-bold border border-green-200 rounded-sm text-[10px] uppercase tracking-wider block text-center";
  } else {
    labelBadgeClass = `input-label ${labelClassName || ''}`;
  }

  return (
    <div className={`grid grid-cols-[144px_1fr] items-center gap-3 w-full min-w-0 ${className || ''}`}>
      <div className="flex flex-col gap-0.5 w-full min-w-0 pr-1">
        <label className={labelBadgeClass} title={label}>
          {label}
        </label>
        {onFlagChange && (
          <div style={{
            display: 'flex',
            width: '84px',
            height: '11px',
            backgroundColor: '#f1f5f9',
            border: '1px solid #cbd5e1',
            borderRadius: '3px',
            overflow: 'hidden',
            marginTop: '4px'
          }}>
            <button
              type="button"
              title="Critical (Red)"
              onClick={() => onFlagChange(flagValue === 'critical' ? null : 'critical')}
              style={{
                flex: 1,
                height: '100%',
                border: 'none',
                borderRight: '1px solid #ffffff',
                padding: 0,
                margin: 0,
                outline: 'none',
                cursor: 'pointer',
                backgroundColor: flagValue === 'critical' ? '#e53935' : '#ffdee0',
                transition: 'background-color 150ms ease'
              }}
            />
            <button
              type="button"
              title="Moderate (Orange)"
              onClick={() => onFlagChange(flagValue === 'moderate' ? null : 'moderate')}
              style={{
                flex: 1,
                height: '100%',
                border: 'none',
                borderRight: '1px solid #ffffff',
                padding: 0,
                margin: 0,
                outline: 'none',
                cursor: 'pointer',
                backgroundColor: flagValue === 'moderate' ? '#ffa726' : '#fff5d1',
                transition: 'background-color 150ms ease'
              }}
            />
            <button
              type="button"
              title="Confirmed (Green)"
              onClick={() => onFlagChange(flagValue === 'confirmed' ? null : 'confirmed')}
              style={{
                flex: 1,
                height: '100%',
                border: 'none',
                padding: 0,
                margin: 0,
                outline: 'none',
                cursor: 'pointer',
                backgroundColor: flagValue === 'confirmed' ? '#2e7d32' : '#dbf5dd',
                transition: 'background-color 150ms ease'
              }}
            />
          </div>
        )}
      </div>
      <div className="flex items-center min-w-0 flex-1">
        {children}
      </div>
    </div>
  );
};

export const VerticalFieldGroup: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div className="flex flex-col gap-1 w-full min-w-0">
    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-tight" title={label}>{label}</label>
    <div className="flex items-center min-w-0 w-full">
      {children}
    </div>
  </div>
);
