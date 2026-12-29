// src/components/global/TableComponent.jsx
import React from 'react';
import { Loader2, Inbox } from 'lucide-react';
import { LoaderGooeyBlobs } from '../ui/loaders-gooey-blobs';

/**
 * Global Reusable TableComponent
 * Supports both:
 * 1. Declarative Mode: <TableComponent columns={...} data={...} loading={...} />
 * 2. Compositional Mode: <TableComponent minWidth="700px"><thead>...</thead><tbody>...</tbody></TableComponent>
 * Variants:
 * - 'atelier' (Warm ivory palette for vendor console)
 * - 'admin' (Executive clean slate palette for admin console)
 * - 'default' (Neutral responsive table)
 */
export const TableComponent = ({
  columns = [],
  data = [],
  loading = false,
  emptyMessage = 'No records found',
  emptyIcon: EmptyIcon = Inbox,
  keyExtractor = (item, idx) => item?.id || item?._id || idx,
  variant = 'default', // 'default' | 'atelier' | 'admin'
  minWidth = '650px',
  className = '',
  containerClassName = '',
  hoverable = true,
  children,
  ...props
}) => {
  // Variant theme configs
  const variantStyles = {
    atelier: {
      wrapper: 'bg-[#F2ECE2] rounded-xl border border-[#DDD5C6] shadow-2xs overflow-hidden',
      thead: 'bg-[#E8E0D2] border-b border-[#DDD5C6] text-[10px] uppercase tracking-wider font-bold text-stone-600',
      tbodyDivider: 'divide-y divide-[#DDD5C6]',
      trHover: 'hover:bg-[#E8E0D2]/50 transition-colors',
      text: 'text-stone-900',
    },
    admin: {
      wrapper: 'bg-white rounded-xl border border-stone-200 shadow-2xs overflow-hidden',
      thead: 'bg-[#FAF9F7] border-b border-stone-200/90 text-[10px] uppercase tracking-wider font-bold text-slate-500',
      tbodyDivider: 'divide-y divide-stone-100',
      trHover: 'hover:bg-stone-50/70 transition-colors',
      text: 'text-slate-900',
    },
    default: {
      wrapper: 'bg-white rounded-xl border border-stone-200/90 shadow-2xs overflow-hidden',
      thead: 'bg-stone-50 border-b border-stone-200 text-[10px] uppercase tracking-wider font-bold text-slate-600',
      tbodyDivider: 'divide-y divide-stone-100',
      trHover: 'hover:bg-stone-50/60 transition-colors',
      text: 'text-slate-900',
    },
  };

  const style = variantStyles[variant] || variantStyles.default;

  // Compositional mode: if children are passed directly
  if (children) {
    return (
      <div className={`${style.wrapper} ${containerClassName}`}>
        <div className="overflow-x-auto">
          <table
            className={`w-full text-left text-xs font-sans ${className}`}
            style={{ minWidth }}
            {...props}
          >
            {children}
          </table>
        </div>
      </div>
    );
  }

  // Declarative mode: with columns & data
  return (
    <div className={`${style.wrapper} ${containerClassName}`}>
      <div className="overflow-x-auto">
        <table
          className={`w-full text-left text-xs font-sans ${className}`}
          style={{ minWidth }}
          {...props}
        >
          {/* Table Header */}
          <thead className={style.thead}>
            <tr>
              {columns.map((col, idx) => (
                <th
                  key={col.key || col.accessor || idx}
                  className={`py-3 px-4 font-bold ${col.align === 'right'
                      ? 'text-right'
                      : col.align === 'center'
                        ? 'text-center'
                        : 'text-left'
                    } ${col.headerClassName || ''}`}
                >
                  {col.header || col.title || ''}
                </th>
              ))}
            </tr>
          </thead>

          {/* Table Body */}
          <tbody className={style.tbodyDivider}>
            {loading ? (
              <tr>
                <td colSpan={columns.length} className="py-12 text-center">
                  <div className="flex flex-col items-center justify-center gap-3">
                    <LoaderGooeyBlobs size={16} color="#5B4FF5" />
                    <span className="text-xs font-semibold text-stone-500">
                      Loading data...
                    </span>
                  </div>
                </td>
              </tr>
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="py-12 text-center">
                  <div className="flex flex-col items-center justify-center gap-2 text-stone-400">
                    <EmptyIcon className="w-8 h-8 opacity-60" />
                    <span className="text-xs font-medium text-stone-500">
                      {emptyMessage}
                    </span>
                  </div>
                </td>
              </tr>
            ) : (
              data.map((row, rowIdx) => (
                <tr
                  key={keyExtractor(row, rowIdx)}
                  className={hoverable ? style.trHover : ''}
                >
                  {columns.map((col, colIdx) => {
                    const value = col.accessor ? row[col.accessor] : undefined;
                    return (
                      <td
                        key={col.key || col.accessor || colIdx}
                        className={`py-3 px-4 ${col.align === 'right'
                            ? 'text-right'
                            : col.align === 'center'
                              ? 'text-center'
                              : 'text-left'
                          } ${col.cellClassName || ''}`}
                      >
                        {col.render
                          ? col.render(value, row, rowIdx)
                          : value !== undefined
                            ? String(value)
                            : null}
                      </td>
                    );
                  })}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default TableComponent;

