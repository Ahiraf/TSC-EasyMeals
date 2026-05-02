import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Loader2, Trash2 } from 'lucide-react';

type DeleteOldActionProps = {
  loading?: boolean;
  onConfirm: () => Promise<void> | void;
  buttonLabel?: string;
  confirmLabel?: string;
  className?: string;

  // Gmail-style checkbox selection props (optional)
  // When provided, the component enters "selection mode" where
  // checkboxes appear beside items and the user picks which to delete.
  selectedIds?: string[];
  totalCount?: number;
  onSelectAll?: () => void;
  onDeselectAll?: () => void;
  onConfirmSelected?: () => Promise<void> | void;
  isSelectionMode?: boolean;
  onEnterSelectionMode?: () => void;
  onExitSelectionMode?: () => void;
};

const DeleteOldAction = ({
  loading = false,
  onConfirm,
  buttonLabel = 'Delete',
  confirmLabel = 'Delete',
  className,
  selectedIds,
  totalCount,
  onSelectAll,
  onDeselectAll,
  onConfirmSelected,
  isSelectionMode,
  onEnterSelectionMode,
  onExitSelectionMode,
}: DeleteOldActionProps) => {
  // Fallback internal state for when no external selection state is provided
  const [internalOpen, setInternalOpen] = useState(false);
  const [internalSelection, setInternalSelection] = useState<'none' | 'all'>('none');

  // If Gmail-style selection props are provided, use them
  const hasSelectionMode = isSelectionMode !== undefined && onEnterSelectionMode && onExitSelectionMode;

  if (hasSelectionMode) {
    if (!isSelectionMode) {
      // Normal state: show "Delete" button that enters selection mode
      return (
        <Button
          variant="outline"
          size="sm"
          className={className}
          disabled={loading}
          onClick={onEnterSelectionMode}
        >
          {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Trash2 className="w-4 h-4 mr-2" />}
          {buttonLabel}
        </Button>
      );
    }

    // Selection mode: show select-all/none dropdown + Delete + Cancel
    const selectedCount = selectedIds?.length ?? 0;
    const allSelected = totalCount !== undefined && selectedCount === totalCount && totalCount > 0;

    return (
      <div className="flex items-center gap-2">
        <span className="text-xs text-muted-foreground">
          {selectedCount} selected
        </span>
        <select
          value={allSelected ? 'all' : 'none'}
          onChange={(e) => {
            if (e.target.value === 'all') onSelectAll?.();
            else onDeselectAll?.();
          }}
          className="h-9 rounded-md border border-input bg-background px-2 text-xs"
        >
          <option value="none">Select</option>
          <option value="all">All</option>
          <option value="none">None</option>
        </select>
        <Button
          size="sm"
          className="h-9 text-xs"
          disabled={loading || selectedCount === 0}
          onClick={async () => {
            if (onConfirmSelected) {
              await onConfirmSelected();
            }
          }}
        >
          {loading ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : null}
          {confirmLabel}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-9 text-xs"
          disabled={loading}
          onClick={() => {
            onDeselectAll?.();
            onExitSelectionMode();
          }}
        >
          Cancel
        </Button>
      </div>
    );
  }

  // Legacy fallback: old behaviour (clean up old records with select all)
  if (!internalOpen) {
    return (
      <Button
        variant="outline"
        size="sm"
        className={className}
        disabled={loading}
        onClick={() => setInternalOpen(true)}
      >
        {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Trash2 className="w-4 h-4 mr-2" />}
        {buttonLabel}
      </Button>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <select
        value={internalSelection}
        onChange={(e) => setInternalSelection(e.target.value as 'none' | 'all')}
        className="h-9 rounded-md border border-input bg-background px-2 text-xs"
      >
        <option value="none">Select</option>
        <option value="all">All</option>
        <option value="none">None</option>
      </select>
      <Button
        size="sm"
        className="h-9 text-xs"
        disabled={loading || internalSelection !== 'all'}
        onClick={async () => {
          await onConfirm();
          setInternalSelection('none');
          setInternalOpen(false);
        }}
      >
        {loading ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : null}
        {confirmLabel}
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="h-9 text-xs"
        disabled={loading}
        onClick={() => {
          setInternalSelection('none');
          setInternalOpen(false);
        }}
      >
        Cancel
      </Button>
    </div>
  );
};

export default DeleteOldAction;
