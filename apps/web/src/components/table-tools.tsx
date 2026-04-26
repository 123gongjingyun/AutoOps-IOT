import { useEffect, useMemo, useState, type ReactNode } from "react";

export const ColumnSettingsPopover = ({
  options,
  visibleKeys,
  defaultKeys,
  onToggle,
  onSelectAll,
  onReset,
}: {
  options: Array<{ key: string; label: string }>;
  visibleKeys: string[];
  defaultKeys: string[];
  onToggle: (key: string, checked: boolean) => void;
  onSelectAll: () => void;
  onReset: () => void;
}) => (
  <details className="table-column-settings">
    <summary className="ghost-button">
      列设置
      <span className="badge badge-muted">{visibleKeys.length}/{options.length}</span>
    </summary>
    <div className="table-column-settings-menu">
      <div className="table-column-settings-actions">
        <button className="ghost-button" type="button" onClick={onSelectAll}>显示全部</button>
        <button
          className="ghost-button"
          type="button"
          onClick={onReset}
          disabled={defaultKeys.every((key) => visibleKeys.includes(key)) && visibleKeys.length === defaultKeys.length}
        >
          恢复默认
        </button>
      </div>
      <div className="table-column-settings-options">
        {options.map((item) => (
          <label className="cmdb-column-toggle" key={item.key}>
            <input
              checked={visibleKeys.includes(item.key)}
              onChange={(event) => onToggle(item.key, event.target.checked)}
              type="checkbox"
            />
            <span>{item.label}</span>
          </label>
        ))}
      </div>
    </div>
  </details>
);

const TablePageSizeSelector = ({
  value,
  onChange,
  sizes = [10, 20, 50],
}: {
  value: number;
  onChange: (size: number) => void;
  sizes?: number[];
}) => (
  <div className="knowledge-page-size-options">
    {sizes.map((size) => (
      <button
        className={`ghost-button${value === size ? " incident-link-button-active" : ""}`}
        key={size}
        type="button"
        onClick={() => onChange(size)}
      >
        {size} 条
      </button>
    ))}
  </div>
);

export const TableToolbar = ({
  columnSettings,
  pageSizeValue,
  onPageSizeChange,
  summary,
  className = "",
}: {
  columnSettings?: ReactNode;
  pageSizeValue: number;
  onPageSizeChange: (size: number) => void;
  summary: ReactNode;
  className?: string;
}) => (
  <div className={`cmdb-table-toolbar${className ? ` ${className}` : ""}`}>
    {columnSettings ? <div className="cmdb-table-toolbar-section">{columnSettings}</div> : null}
    <div className="cmdb-table-toolbar-section">
      <span className="field-label">每页显示</span>
      <TablePageSizeSelector value={pageSizeValue} onChange={onPageSizeChange} />
    </div>
    <span className="cmdb-table-toolbar-summary">{summary}</span>
  </div>
);

export const TablePagination = ({
  summary,
  onPrevious,
  onNext,
  previousDisabled,
  nextDisabled,
}: {
  summary: ReactNode;
  onPrevious: () => void;
  onNext: () => void;
  previousDisabled: boolean;
  nextDisabled: boolean;
}) => (
  <div className="knowledge-pagination-bar">
    <span className="field-help">{summary}</span>
    <div className="inline-actions">
      <button className="ghost-button" type="button" onClick={onPrevious} disabled={previousDisabled}>
        上一页
      </button>
      <button className="ghost-button" type="button" onClick={onNext} disabled={nextDisabled}>
        下一页
      </button>
    </div>
  </div>
);

export const TableShell = ({
  className = "",
  children,
}: {
  className?: string;
  children: ReactNode;
}) => (
  <div className={`table-shell${className ? ` ${className}` : ""}`}>
    {children}
  </div>
);

export const useTablePagination = <T,>({
  items,
  initialPageSize = 10,
  resetDeps = [],
}: {
  items: T[];
  initialPageSize?: number;
  resetDeps?: readonly unknown[];
}) => {
  const [pageSize, setPageSize] = useState(initialPageSize);
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const pagedItems = useMemo(
    () => items.slice((page - 1) * pageSize, page * pageSize),
    [items, page, pageSize],
  );
  const pageStart = items.length === 0 ? 0 : (page - 1) * pageSize + 1;
  const pageEnd = items.length === 0 ? 0 : Math.min(page * pageSize, items.length);

  useEffect(() => {
    setPage(1);
  }, [pageSize, ...resetDeps]);

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  return {
    page,
    setPage,
    pageSize,
    setPageSize,
    totalPages,
    pagedItems,
    pageStart,
    pageEnd,
  };
};
