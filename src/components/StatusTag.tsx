import { Tag } from 'tdesign-react';
import type { ImportStatus } from '../api/types';
import { STATUS_META } from '../lib/status';

export default function StatusTag({ status }: { status: ImportStatus }) {
  const meta = STATUS_META[status];
  return (
    <Tag theme={meta.theme} variant="light" size="small">
      {meta.label}
    </Tag>
  );
}
