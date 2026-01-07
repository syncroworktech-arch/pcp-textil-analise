import { useState } from 'react';

export interface DragItem {
  id: string;
  index: number;
}

export const useDragDrop = () => {
  const [draggedItem, setDraggedItem] = useState<DragItem | null>(null);

  const handleDragStart = (id: string, index: number) => {
    setDraggedItem({ id, index });
  };

  const handleDragEnd = () => {
    setDraggedItem(null);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (targetIndex: number, onReorder: (fromIndex: number, toIndex: number) => void) => {
    if (draggedItem && draggedItem.index !== targetIndex) {
      onReorder(draggedItem.index, targetIndex);
      setDraggedItem(null);
    }
  };

  return {
    draggedItem,
    handleDragStart,
    handleDragEnd,
    handleDragOver,
    handleDrop,
  };
};
